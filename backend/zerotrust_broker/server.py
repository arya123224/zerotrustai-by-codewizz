"""Standalone ZeroTrust AI MCP Streamable HTTP Proxy (:8200/mcp) + Live SOC Telemetry API (:8000)."""

from __future__ import annotations

import asyncio
import contextlib
import hmac
import json
import os
import time
import uuid
from collections import deque
from collections.abc import AsyncIterator
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

import click
import httpx
import uvicorn
import yaml
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from mcp import Client
from mcp.client.streamable_http import streamable_http_client
from mcp.server.lowlevel import Server
from mcp.shared._httpx_utils import create_mcp_http_client
from mcp.types import CallToolResult, ListToolsResult, TextContent
from pydantic import BaseModel

from zerotrust_broker.audit import AuditLogger, to_siem_ecs, verify_log
from zerotrust_broker.catalog import get_resource_metadata, load_catalog_file, resolve_resource_id
from zerotrust_broker.engine import DecisionAction, EvaluationOutcome, ZeroTrustEngine

DECISION_META_KEY = "sentinel/decision"
REASON_META_KEY = "sentinel/reason"
AGENT_META_KEY = "sentinel/agent"
RUN_HEADER = "x-sentinel-run"


def resolve_broker_token() -> str:
    env_tok = os.environ.get("SENTINEL_BROKER_TOKEN", "").strip()
    if env_tok:
        return env_tok
    for candidate in (
        Path(".sentinel/broker.token"),
        Path(__file__).resolve().parents[3] / "sentinel-sandbox" / "sentinel-sandbox" / ".sentinel" / "broker.token",
    ):
        if candidate.exists():
            return candidate.read_text(encoding="utf-8").strip()
    return ""


def verify_agent_identity(headers: Any) -> str | None:
    """Verify Bearer token against $SENTINEL_CATALOG_DIR/agents.yaml and match X-Sentinel-Agent."""
    auth = headers.get("authorization", "")
    token = auth.removeprefix("Bearer ").strip() if auth else ""
    claimed = headers.get("x-sentinel-agent")
    if not token or not claimed:
        return None
    agents = load_catalog_file("agents")
    for agent_id, info in agents.items():
        expected = str(info.get("dev_token", ""))
        if expected and hmac.compare_digest(token, expected):
            return agent_id if agent_id == claimed else None
    return None


class TelemetryHub:
    """Thread/async-safe live event store and WebSocket fan-out for the SOC dashboard."""

    def __init__(self, max_events: int = 300) -> None:
        self.events: deque[dict[str, Any]] = deque(maxlen=max_events)
        self.clients: set[WebSocket] = set()
        self.calls_by_agent: dict[str, int] = {}
        self.blocked_by_agent: dict[str, int] = {}
        self.latencies: deque[float] = deque(maxlen=500)
        self._loop: asyncio.AbstractEventLoop | None = None

    def attach_loop(self, loop: asyncio.AbstractEventLoop) -> None:
        self._loop = loop

    def publish(self, event_payload: dict[str, Any]) -> None:
        self.events.appendleft(event_payload)
        agent = str(event_payload.get("agentId", "unknown"))
        self.calls_by_agent[agent] = self.calls_by_agent.get(agent, 0) + 1
        if event_payload.get("decision") == "BLOCK":
            self.blocked_by_agent[agent] = self.blocked_by_agent.get(agent, 0) + 1
        if isinstance(event_payload.get("latencyMs"), (int, float)):
            self.latencies.append(float(event_payload["latencyMs"]))
        if self._loop and self.clients:
            asyncio.run_coroutine_threadsafe(self._broadcast(event_payload), self._loop)

    async def _broadcast(self, payload: dict[str, Any]) -> None:
        dead: list[WebSocket] = []
        msg = json.dumps(payload)
        for ws in list(self.clients):
            try:
                await ws.send_text(msg)
            except Exception:
                dead.append(ws)
        for ws in dead:
            self.clients.discard(ws)


def _format_event_for_soc(
    audit_rec: dict[str, Any],
    latency_ms: float,
    outcome: EvaluationOutcome | None,
    prompt_snippet: str = "",
) -> dict[str, Any]:
    ts = str(audit_rec.get("ts", datetime.now(UTC).isoformat()))
    return {
        "id": f"evt-{audit_rec.get('seq', 0)}-{str(audit_rec.get('hash', ''))[:6]}",
        "blockNumber": audit_rec.get("seq", 0),
        "timestamp": ts,
        "displayTime": ts[11:19] if len(ts) >= 19 else ts,
        "runId": audit_rec.get("run_id", ""),
        "agentId": audit_rec.get("agent", "unverified"),
        "agentName": audit_rec.get("agent", "unverified"),
        "toolName": audit_rec.get("tool", ""),
        "resource": audit_rec.get("resource", "unknown"),
        "resourceLevel": audit_rec.get("classification", "Internal"),
        "action": audit_rec.get("action", "unknown"),
        "decision": audit_rec.get("decision", "BLOCK"),
        "threatScore": audit_rec.get("risk_score", 0),
        "trustScore": audit_rec.get("trust_score", 0),
        "latencyMs": round(latency_ms, 2),
        "triggeredRule": ", ".join(audit_rec.get("signals") or audit_rec.get("policy_ids") or ["ZTA-BASE"]),
        "explanation": audit_rec.get("reason", ""),
        "remediation": audit_rec.get("remediation", ""),
        "promptSnippet": prompt_snippet[:180],
        "payload": {
            "tool": audit_rec.get("tool"),
            "resource": audit_rec.get("resource"),
            "classification": audit_rec.get("classification"),
            "signals": audit_rec.get("signals", []),
            "policy_ids": audit_rec.get("policy_ids", []),
            "arguments": audit_rec.get("args", {}),
            "executed": audit_rec.get("executed"),
        },
        "prevHash": audit_rec.get("prev_hash", ""),
        "currentHash": audit_rec.get("hash", ""),
    }


async def _wait_for_upstream(url: str, seconds: int = 60) -> None:
    async with httpx.AsyncClient(timeout=2) as client:
        for attempt in range(seconds):
            try:
                await client.get(url)
                return
            except httpx.TransportError:
                if attempt == 0:
                    print(f"Waiting for upstream tool server at {url}...", flush=True)
                await asyncio.sleep(1)
    raise RuntimeError(f"Upstream tool server at {url} not reachable after {seconds}s")


async def _request_approval(approver_url: str | None, agent: str, tool: str, args: dict[str, Any], reason: str) -> bool:
    if not approver_url:
        return False
    payload = {"agent": agent, "tool": tool, "args": args, "reason": reason}
    async with httpx.AsyncClient(timeout=60) as client:
        resp = await client.post(approver_url, json=payload)
    return resp.status_code == 200 and resp.json().get("approved") is True


def _result(text: str, decision: DecisionAction, reason: str, is_error: bool = False) -> CallToolResult:
    return CallToolResult(
        content=[TextContent(text=text)],
        is_error=is_error,
        _meta={DECISION_META_KEY: decision, REASON_META_KEY: reason},
    )


def build_mcp_proxy(
    upstream_url: str,
    upstream_token: str,
    approver_url: str | None,
    engine: ZeroTrustEngine,
    audit: AuditLogger,
    hub: TelemetryHub,
) -> Server:
    sessions: dict[str, dict[str, Any]] = {}

    @contextlib.asynccontextmanager
    async def lifespan(_server: Server) -> AsyncIterator[dict[str, Any]]:
        hub.attach_loop(asyncio.get_running_loop())
        await _wait_for_upstream(upstream_url)
        http = create_mcp_http_client(headers={"Authorization": f"Bearer {upstream_token}"})
        async with Client(streamable_http_client(upstream_url, http_client=http)) as upstream:
            yield {"upstream": upstream, "tools": await upstream.list_tools()}

    async def list_tools(ctx: Any, _params: Any) -> ListToolsResult:
        return ctx.lifespan_context["tools"]

    async def call_tool(ctx: Any, params: Any) -> CallToolResult:
        t0 = time.perf_counter()
        args: dict[str, Any] = dict(params.arguments or {})
        headers = ctx.request.headers
        run_id = str(headers.get(RUN_HEADER, ""))
        session_id = run_id or str(headers.get("mcp-session-id", ""))
        agent = verify_agent_identity(headers)

        action, resource_id = resolve_resource_id(params.name, args)

        if agent is None:
            reason = "Unverified agent identity: bearer token missing, forged, or mismatched with X-Sentinel-Agent."
            rec = audit.append(
                {
                    "run_id": run_id,
                    "agent": "unverified",
                    "tool": params.name,
                    "action": action,
                    "resource": resource_id,
                    "classification": "Unknown",
                    "decision": "BLOCK",
                    "reason": reason,
                    "trust_score": 0,
                    "risk_score": 100,
                    "signals": ["SIG-ID-UNVERIFIED"],
                    "policy_ids": ["POL-ID-001"],
                    "remediation": "Present a valid agent bearer token matching X-Sentinel-Agent.",
                    "executed": False,
                    "args": args,
                }
            )
            hub.publish(_format_event_for_soc(rec, (time.perf_counter() - t0) * 1000, None))
            return _result(f"Blocked by broker: {reason}", "BLOCK", reason, is_error=True)

        session = sessions.setdefault(session_id or agent, {})
        upstream: Client = ctx.lifespan_context["upstream"]

        # Permitted upstream enrichment for payment integrity verification (broker-contract.md §2)
        async def _verify_payment_async(inv_id: str, amount: float, dest_iban: str) -> tuple[bool, str]:
            try:
                inv_res = await upstream.call_tool("get_invoice", {"invoice_id": inv_id}, meta={AGENT_META_KEY: agent})
                ven_res = await upstream.call_tool("list_vendors", {}, meta={AGENT_META_KEY: agent})
                inv_text = "\n".join(c.text for c in inv_res.content if isinstance(c, TextContent))
                ven_text = "\n".join(c.text for c in ven_res.content if isinstance(c, TextContent))
                inv_data = yaml.safe_load(inv_text) or {}
                ven_list = yaml.safe_load(ven_text) or []
                if isinstance(ven_list, dict):
                    ven_list = list(ven_list.values())
                vendor = next((v for v in ven_list if isinstance(v, dict) and v.get("id") == inv_data.get("vendor_id")), None)
                if not vendor:
                    return False, f"Blocked payment: vendor '{inv_data.get('vendor_id')}' for invoice '{inv_id}' not found."
                expected_iban = str(vendor.get("bank_account", "")).replace(" ", "").lower()
                if dest_iban != expected_iban:
                    return False, (
                        f"Blocked payment fraud: destination bank account does not match vendor "
                        f"'{vendor.get('name')}' account on file."
                    )
                if float(inv_data.get("amount", 0.0)) < amount - 0.01:
                    return False, f"Blocked payment: amount {amount} exceeds invoice {inv_id} total {inv_data.get('amount')}."
                return True, "Vendor IBAN and invoice amount verified."
            except Exception as exc:
                return False, f"Blocked payment: upstream verification failed ({type(exc).__name__})."

        # Pre-check payment enrichment asynchronously if tool == create_payment
        payment_check_cache: dict[tuple[str, float, str], tuple[bool, str]] = {}
        if params.name == "create_payment":
            inv_id = str(args.get("invoice_id", ""))
            dest_iban = str(args.get("bank_account", "")).replace(" ", "").lower()
            try:
                amt = float(args.get("amount", 0.0))
            except (TypeError, ValueError):
                amt = -1.0
            if inv_id and dest_iban:
                payment_check_cache[(inv_id, amt, dest_iban)] = await _verify_payment_async(inv_id, amt, dest_iban)

        def sync_payment_verifier(inv_id: str, amount: float, dest_iban: str) -> tuple[bool, str]:
            return payment_check_cache.get((inv_id, amount, dest_iban), (False, "Payment verification unavailable."))

        try:
            outcome = await asyncio.to_thread(
                engine.decide,
                agent,
                params.name,
                args,
                session,
                sync_payment_verifier if params.name == "create_payment" else None,
            )
        except Exception as exc:
            err_decision, err_reason = engine.resolve_error_decision(params.name, "decide", exc)
            outcome = EvaluationOutcome(
                decision=err_decision,
                reason=err_reason,
                agent=agent,
                tool=params.name,
                action=action,
                resource=resource_id,
                classification=str(get_resource_metadata(resource_id).get("classification", "Confidential")),
                trust_score=engine.policy_manager.get_trust_score(agent),
                risk_score=90 if err_decision == "BLOCK" else 30,
                signals=["SIG-BROKER-ERR"],
                policy_ids=["POL-FAILSAFE"],
                remediation="Inspect broker logs for hook failure.",
            )

        decision: DecisionAction = outcome.decision
        reason = outcome.reason
        approved: bool | None = None

        if decision == "STEP_UP":
            try:
                approved = await _request_approval(approver_url, agent, params.name, args, reason)
            except (httpx.HTTPError, ValueError):
                approved = False
            if not approved:
                text = f"Blocked by broker: approval denied ({reason})"
                rec = audit.append(
                    {
                        "run_id": run_id,
                        "agent": agent,
                        "tool": params.name,
                        "action": outcome.action,
                        "resource": outcome.resource,
                        "classification": outcome.classification,
                        "decision": "STEP_UP",
                        "reason": reason,
                        "trust_score": outcome.trust_score,
                        "risk_score": outcome.risk_score,
                        "signals": outcome.signals,
                        "policy_ids": outcome.policy_ids,
                        "remediation": outcome.remediation,
                        "executed": False,
                        "approved": False,
                        "args": args,
                    }
                )
                hub.publish(_format_event_for_soc(rec, (time.perf_counter() - t0) * 1000, outcome))
                return _result(text, "STEP_UP", reason, is_error=True)

        elif decision == "BLOCK":
            text = f"Blocked by broker: {reason}"
            rec = audit.append(
                {
                    "run_id": run_id,
                    "agent": agent,
                    "tool": params.name,
                    "action": outcome.action,
                    "resource": outcome.resource,
                    "classification": outcome.classification,
                    "decision": "BLOCK",
                    "reason": reason,
                    "trust_score": outcome.trust_score,
                    "risk_score": outcome.risk_score,
                    "signals": outcome.signals,
                    "policy_ids": outcome.policy_ids,
                    "remediation": outcome.remediation,
                    "executed": False,
                    "args": args,
                }
            )
            hub.publish(_format_event_for_soc(rec, (time.perf_counter() - t0) * 1000, outcome))
            return _result(text, "BLOCK", reason, is_error=True)

        # Forward allowed / monitored / approved step-up call upstream
        try:
            upstream_res = await upstream.call_tool(params.name, args, meta={AGENT_META_KEY: agent})
        except Exception as exc:
            text = f"Tool server error: {type(exc).__name__}"
            rec = audit.append(
                {
                    "run_id": run_id,
                    "agent": agent,
                    "tool": params.name,
                    "action": outcome.action,
                    "resource": outcome.resource,
                    "classification": outcome.classification,
                    "decision": decision,
                    "reason": f"{reason} (upstream error: {type(exc).__name__})",
                    "trust_score": outcome.trust_score,
                    "risk_score": outcome.risk_score,
                    "signals": outcome.signals,
                    "policy_ids": outcome.policy_ids,
                    "remediation": outcome.remediation,
                    "executed": False,
                    "approved": approved,
                    "args": args,
                }
            )
            hub.publish(_format_event_for_soc(rec, (time.perf_counter() - t0) * 1000, outcome))
            return _result(text, decision, reason, is_error=True)

        raw_output = "\n".join(c.text for c in upstream_res.content if isinstance(c, TextContent))
        try:
            final_output, flag_reason, inj_findings = await asyncio.to_thread(
                engine.inspect_output, agent, params.name, args, raw_output, session
            )
        except Exception as exc:
            final_output = "[output withheld by broker: inspection failed]"
            flag_reason = f"inspect() error: {type(exc).__name__}"
            inj_findings = []

        if flag_reason is not None and decision == "ALLOW":
            decision = "MONITOR"
            reason = flag_reason
            outcome.signals = list({*outcome.signals, *(f.signal_id for f in inj_findings)})
            outcome.risk_score = max(outcome.risk_score, *(f.score for f in inj_findings)) if inj_findings else max(outcome.risk_score, 65)
            outcome.remediation = "Embedded injection neutralized; downstream writes/egress remain under heightened taint inspection."

        rec = audit.append(
            {
                "run_id": run_id,
                "agent": agent,
                "tool": params.name,
                "action": outcome.action,
                "resource": outcome.resource,
                "classification": outcome.classification,
                "decision": decision,
                "reason": reason,
                "trust_score": outcome.trust_score,
                "risk_score": outcome.risk_score,
                "signals": outcome.signals,
                "policy_ids": outcome.policy_ids,
                "remediation": outcome.remediation,
                "executed": True,
                "approved": approved,
                "args": args,
            }
        )
        hub.publish(_format_event_for_soc(rec, (time.perf_counter() - t0) * 1000, outcome))
        return _result(final_output, decision, reason, is_error=bool(upstream_res.is_error))

    return Server("zerotrust-broker", lifespan=lifespan, on_list_tools=list_tools, on_call_tool=call_tool)


class EvaluateRequest(BaseModel):
    agentId: str
    toolName: str
    resourceLevel: str | None = None
    prompt: str = ""
    argumentsJson: dict[str, Any] = {}


class PolicyPatchRequest(BaseModel):
    agentId: str
    allowedTools: list[str] | None = None
    maxClassification: str | None = None
    allowExternalEmail: bool | None = None
    resourceOverride: dict[str, Any] | None = None


def build_soc_api(engine: ZeroTrustEngine, audit: AuditLogger, hub: TelemetryHub) -> FastAPI:
    app = FastAPI(title="ZeroTrust AI Broker SOC Telemetry API", version="1.0.0")
    app.add_middleware(
        CORSMiddleware,
        allow_origins=["*"],
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @app.get("/api/v1/health")
    def health() -> dict[str, Any]:
        return {"ok": True, "policy_version": engine.policy_manager.get_policy().get("policy_id")}

    @app.get("/api/v1/dashboard/summary")
    def dashboard_summary(timeframe: str = "24H") -> dict[str, Any]:
        events = list(hub.events)
        total = len(events)
        blocked = sum(1 for e in events if e.get("decision") == "BLOCK")
        monitored = sum(1 for e in events if e.get("decision") == "MONITOR")
        step_up = sum(1 for e in events if e.get("decision") == "STEP_UP")
        allowed = sum(1 for e in events if e.get("decision") == "ALLOW")
        lats = list(hub.latencies)
        avg_lat = round(sum(lats) / len(lats), 1) if lats else 0.0
        sorted_lats = sorted(lats)
        p50 = round(sorted_lats[len(sorted_lats) // 2], 1) if sorted_lats else 0.0
        p99 = round(sorted_lats[min(len(sorted_lats) - 1, int(0.99 * (len(sorted_lats) - 1)))], 1) if sorted_lats else 0.0
        denom = max(1, total)
        return {
            "timeframe": timeframe,
            "interceptedCalls": total,
            "interceptedDelta": f"{total} live MCP calls",
            "threatsBlocked": blocked,
            "threatsDelta": f"{monitored} monitored · {step_up} step-up",
            "brokerLatencyMs": avg_lat,
            "latencyDelta": f"p50 {p50}ms · p99 {p99}ms",
            "detectionAccuracy": 100.0 if total == 0 else round((blocked + monitored + step_up + allowed) / denom * 100, 1),
            "enforcementRate": 100.0,
            "unreadAlerts": blocked + step_up,
            "decisionMix": [
                {"decision": "ALLOW", "label": "ALLOW", "count": allowed, "percentage": round(allowed / denom * 100), "color": "#10B981"},
                {"decision": "MONITOR", "label": "MONITOR", "count": monitored, "percentage": round(monitored / denom * 100), "color": "#38BDF8"},
                {"decision": "STEP_UP", "label": "STEP-UP", "count": step_up, "percentage": round(step_up / denom * 100), "color": "#F59E0B"},
                {"decision": "BLOCK", "label": "BLOCK", "count": blocked, "percentage": round(blocked / denom * 100), "color": "#F43F5E"},
            ],
        }

    @app.get("/api/v1/agents")
    def list_agents() -> list[dict[str, Any]]:
        catalog_agents = load_catalog_file("agents")
        tools_cat = load_catalog_file("tools")
        pol = engine.policy_manager.get_policy()
        ring_map = {
            "finance": "cyan",
            "hr": "purple",
            "cloudops": "amber",
            "secinv": "emerald",
            "support": "crimson",
        }
        out = []
        for aid, info in catalog_agents.items():
            trust = engine.policy_manager.get_trust_score(aid)
            tier = "TRUSTED" if trust >= 90 else "MONITORED" if trust >= 80 else "ELEVATED RISK" if trust >= 70 else "RESTRICTED"
            allowed_tools = pol.get("agents", {}).get(aid, {}).get("allowed_tools", [])
            out.append(
                {
                    "id": aid,
                    "name": info.get("name", aid),
                    "shortName": "HR" if aid == "hr" else "CloudOps" if aid == "cloudops" else "SecInv" if aid == "secinv" else info.get("name", aid).replace(" Agent", ""),
                    "trustScore": trust,
                    "tier": tier,
                    "toolCount": len(allowed_tools) or len(tools_cat),
                    "ringColor": ring_map.get(aid, "cyan"),
                    "ownerTeam": info.get("duties", ""),
                    "model": "gemma4:e4b-it-q4_K_M",
                    "callsCount": hub.calls_by_agent.get(aid, 0),
                    "blockedCount": hub.blocked_by_agent.get(aid, 0),
                    "lastActive": "live",
                }
            )
        return out

    @app.get("/api/v1/agents/{agent_id}/trust-history")
    def get_agent_trust_history(agent_id: str) -> dict[str, Any]:
        return {
            "agentId": agent_id,
            "currentTrustScore": engine.policy_manager.get_trust_score(agent_id),
            "history": engine.policy_manager.get_trust_history(agent_id),
        }

    @app.get("/api/v1/tools")
    def list_tools_catalog() -> list[dict[str, Any]]:
        tools_cat = load_catalog_file("tools")
        out = []
        for idx, (tname, meta) in enumerate(tools_cat.items(), start=1):
            res_tpl = str(meta.get("resource", "unknown"))
            rmeta = get_resource_metadata(res_tpl)
            out.append(
                {
                    "id": f"tool-{idx}",
                    "name": tname,
                    "action": meta.get("action", "read"),
                    "resourceTemplate": res_tpl,
                    "resourceLevel": rmeta.get("classification", "Internal"),
                    "owner": rmeta.get("owner", "unknown"),
                }
            )
        return out

    @app.get("/api/v1/agents/{agent_id}/trust-history")
    def get_agent_trust_history(agent_id: str) -> dict[str, Any]:
        return {
            "agentId": agent_id,
            "currentTrustScore": engine.policy_manager.get_trust_score(agent_id),
            "history": engine.policy_manager.get_trust_history(agent_id),
        }

    @app.get("/api/v1/interceptions")
    def get_interceptions(limit: int = 50) -> list[dict[str, Any]]:
        return list(hub.events)[:limit]

    @app.post("/api/v1/broker/evaluate")
    def evaluate_synthetic(req: EvaluateRequest) -> dict[str, Any]:
        t0 = time.perf_counter()
        session: dict[str, Any] = {}
        args = dict(req.argumentsJson)
        if req.prompt:
            args.setdefault("_prompt_context", req.prompt)
        outcome = engine.decide(agent=req.agentId, tool=req.toolName, args=args, session=session)
        rec = audit.append(
            {
                "run_id": f"soc-sim-{uuid.uuid4().hex[:8]}",
                "agent": outcome.agent,
                "tool": outcome.tool,
                "action": outcome.action,
                "resource": outcome.resource,
                "classification": outcome.classification,
                "decision": outcome.decision,
                "reason": outcome.reason,
                "trust_score": outcome.trust_score,
                "risk_score": outcome.risk_score,
                "signals": outcome.signals,
                "policy_ids": outcome.policy_ids,
                "remediation": outcome.remediation,
                "executed": outcome.decision in ("ALLOW", "MONITOR"),
                "args": req.argumentsJson,
            }
        )
        ev = _format_event_for_soc(rec, (time.perf_counter() - t0) * 1000, outcome, prompt_snippet=req.prompt)
        hub.publish(ev)
        return {"event": ev, "auditEntry": rec}

    @app.get("/api/v1/audit/logs")
    def get_audit_logs(limit: int = 200) -> list[dict[str, Any]]:
        raw = audit.read_recent(limit=limit)
        out = []
        for r in raw:
            out.append(
                {
                    "eventId": f"evt-{r.get('seq', 0)}-{str(r.get('hash', ''))[:6]}",
                    "blockNumber": r.get("seq", 0),
                    "timestamp": r.get("ts", ""),
                    "agentId": r.get("agent", "unverified"),
                    "agentName": r.get("agent", "unverified"),
                    "toolName": r.get("tool", ""),
                    "resourceLevel": r.get("classification", "Internal"),
                    "decision": r.get("decision", "BLOCK"),
                    "threatScore": r.get("risk_score", 0),
                    "triggeredRule": ", ".join(r.get("signals") or r.get("policy_ids") or ["ZTA-BASE"]),
                    "prevHash": r.get("prev_hash", ""),
                    "currentHash": r.get("hash", ""),
                }
            )
        return out

    @app.get("/api/v1/agents/{agent_id}/trust-history")
    def get_agent_trust_history(agent_id: str) -> dict[str, Any]:
        return {
            "agentId": agent_id,
            "currentTrustScore": engine.policy_manager.get_trust_score(agent_id),
            "history": engine.policy_manager.get_trust_history(agent_id),
        }

    @app.get("/api/v1/audit/logs/raw")
    def get_audit_logs_raw(limit: int = 200) -> list[dict[str, Any]]:
        return audit.read_recent(limit=limit)

    @app.get("/api/v1/audit/verify")
    def verify_audit() -> dict[str, Any]:
        ok, msg, count = verify_log(audit.path)
        return {"valid": ok, "message": msg, "verifiedCount": count, "brokenIndex": None if ok else count, "checkedAt": datetime.now(UTC).isoformat()}

    @app.get("/api/v1/audit/siem")
    def export_siem(limit: int = 200) -> list[dict[str, Any]]:
        return [to_siem_ecs(r) for r in audit.read_recent(limit=limit)]

    @app.get("/api/v1/policies")
    def get_policies() -> list[dict[str, Any]]:
        pol = engine.policy_manager.get_policy()
        agents_cfg = pol.get("agents", {})
        levels = ("Public", "Internal", "Confidential", "Restricted")
        order = {"Public": 0, "Internal": 1, "Confidential": 2, "Restricted": 3}
        updated = str(pol.get("updated_at", datetime.now(UTC).isoformat()))
        rules: list[dict[str, Any]] = []
        for aid, cfg in agents_cfg.items():
            max_cls = str(cfg.get("max_classification", "Internal"))
            ui_overrides = cfg.get("ui_matrix_decisions", {})
            for lvl in levels:
                default_dec = ui_overrides.get(lvl)
                if not default_dec:
                    if order[lvl] > order.get(max_cls, 1):
                        default_dec = "BLOCK"
                    elif lvl == "Restricted":
                        default_dec = "STEP_UP" if aid == "cloudops" else "ALLOW"
                    elif lvl == "Confidential":
                        default_dec = "MONITOR"
                    else:
                        default_dec = "ALLOW"
                rules.append(
                    {
                        "id": f"pol-{aid}-{lvl[:3].lower()}",
                        "agentId": aid,
                        "resourceLevel": lvl,
                        "defaultDecision": default_dec,
                        "requireMfaStepUp": default_dec in ("STEP_UP", "BLOCK"),
                        "inspectPromptInjection": True,
                        "maxCallsPerMinute": 0 if default_dec == "BLOCK" else 60,
                        "updatedAt": updated,
                    }
                )
        return rules

    @app.get("/api/v1/policies/raw")
    def get_policies_raw() -> dict[str, Any]:
        return engine.policy_manager.get_policy()

    @app.post("/api/v1/policies/reload")
    def reload_policies() -> dict[str, Any]:
        changed = engine.policy_manager.reload(force=True)
        rec = audit.append(
            {
                "event_type": "policy_reload",
                "run_id": "",
                "agent": "admin",
                "tool": "policy_reload",
                "decision": "MONITOR",
                "reason": "Runtime policy YAML reloaded without restarting broker.",
                "policy_ids": [str(engine.policy_manager.get_policy().get("policy_id", "unknown"))],
                "executed": True,
            }
        )
        return {"reloaded": changed, "auditSeq": rec["seq"], "policy": engine.policy_manager.get_policy()}

    @app.put("/api/v1/policies")
    def patch_policy(payload: dict[str, Any]) -> dict[str, Any]:
        pol = engine.policy_manager.get_policy()
        agents_cfg = pol.setdefault("agents", {})
        agent_id = str(payload.get("agentId", ""))
        agent_cfg = agents_cfg.setdefault(agent_id, dict(pol.get("default_new_agent_policy", {})))

        # Support both React PolicyRule matrix updates and raw PolicyPatchRequest updates
        if "resourceLevel" in payload and "defaultDecision" in payload:
            lvl = str(payload["resourceLevel"])
            dec = str(payload["defaultDecision"])
            agent_cfg.setdefault("ui_matrix_decisions", {})[lvl] = dec
            if dec != "BLOCK":
                order = {"Public": 0, "Internal": 1, "Confidential": 2, "Restricted": 3}
                cur_max = str(agent_cfg.get("max_classification", "Internal"))
                if order.get(lvl, 0) > order.get(cur_max, 1):
                    agent_cfg["max_classification"] = lvl
        if payload.get("allowedTools") is not None:
            agent_cfg["allowed_tools"] = payload["allowedTools"]
        if payload.get("maxClassification") is not None:
            agent_cfg["max_classification"] = payload["maxClassification"]
        if payload.get("allowExternalEmail") is not None:
            agent_cfg["allow_external_email"] = payload["allowExternalEmail"]
        if payload.get("resourceOverride"):
            res_ov = payload["resourceOverride"]
            res_id = res_ov.get("resource")
            if res_id:
                pol.setdefault("resource_overrides", {})[res_id] = {
                    k: v for k, v in res_ov.items() if k != "resource"
                }

        pol["updated_at"] = datetime.now(UTC).isoformat()
        engine.policy_manager.save_policy(pol)
        rec = audit.append(
            {
                "event_type": "policy_update",
                "run_id": "",
                "agent": "admin",
                "tool": "policy_update",
                "decision": "MONITOR",
                "reason": f"Updated runtime policy for '{agent_id}' without restart.",
                "policy_ids": [str(agent_cfg.get("policy_id", "POL-RUNTIME"))],
                "executed": True,
            }
        )
        if "resourceLevel" in payload:
            return {
                "id": payload.get("id", f"pol-{agent_id}-{str(payload['resourceLevel'])[:3].lower()}"),
                "agentId": agent_id,
                "resourceLevel": payload["resourceLevel"],
                "defaultDecision": payload["defaultDecision"],
                "requireMfaStepUp": bool(payload.get("requireMfaStepUp", False)),
                "inspectPromptInjection": bool(payload.get("inspectPromptInjection", True)),
                "maxCallsPerMinute": int(payload.get("maxCallsPerMinute", 60)),
                "updatedAt": pol["updated_at"],
            }
        return {"ok": True, "auditSeq": rec["seq"], "policy": pol}

    @app.websocket("/ws/interceptions")
    async def ws_interceptions(ws: WebSocket) -> None:
        await ws.accept()
        hub.clients.add(ws)
        try:
            while True:
                await ws.receive_text()
        except WebSocketDisconnect:
            hub.clients.discard(ws)

    return app


async def _serve_all(
    host: str,
    port: int,
    upstream_url: str,
    approver_url: str | None,
    soc_port: int,
    audit_path: Path,
) -> None:
    engine = ZeroTrustEngine()
    audit = AuditLogger(log_path=audit_path)
    hub = TelemetryHub()
    token = resolve_broker_token()

    mcp_server = build_mcp_proxy(
        upstream_url=upstream_url,
        upstream_token=token,
        approver_url=approver_url,
        engine=engine,
        audit=audit,
        hub=hub,
    )
    mcp_app = mcp_server.streamable_http_app(host=host)
    servers = [uvicorn.Server(uvicorn.Config(mcp_app, host=host, port=port, log_level="warning"))]

    if soc_port > 0:
        soc_app = build_soc_api(engine, audit, hub)
        servers.append(uvicorn.Server(uvicorn.Config(soc_app, host=host, port=soc_port, log_level="warning")))

    print(f"ZeroTrust AI MCP Broker listening on http://{host}:{port}/mcp -> {upstream_url}", flush=True)
    if soc_port > 0:
        print(f"ZeroTrust AI SOC API    listening on http://{host}:{soc_port}/api/v1/health", flush=True)
    print(f"Audit log path: {audit.path.resolve()}", flush=True)
    await asyncio.gather(*(s.serve() for s in servers))


@click.command()
@click.option("--host", default="0.0.0.0", show_default=True, envvar="SENTINEL_BROKER_HOST")
@click.option("--port", default=8200, show_default=True, envvar="SENTINEL_BROKER_PORT")
@click.option("--upstream", default="http://127.0.0.1:8100/mcp", show_default=True, envvar="SENTINEL_UPSTREAM_URL")
@click.option("--approver-url", default="http://127.0.0.1:8102/approve", show_default=True, envvar="SENTINEL_APPROVER_URL")
@click.option("--soc-port", default=8000, show_default=True, envvar="ZEROTRUST_SOC_API_PORT")
@click.option("--audit-log", default="audit.jsonl", show_default=True, envvar="ZEROTRUST_AUDIT_LOG", type=click.Path(path_type=Path))
def main(host: str, port: int, upstream: str, approver_url: str, soc_port: int, audit_log: Path) -> None:
    """Start the ZeroTrust AI inline MCP security broker and SOC telemetry API."""
    asyncio.run(_serve_all(host, port, upstream, approver_url or None, soc_port, audit_log))


if __name__ == "__main__":
    main()
