"""Standalone ZeroTrust AI MCP Streamable HTTP Proxy (:8200/mcp) + Live SOC Telemetry API (:8000)."""

from __future__ import annotations

import asyncio
import contextlib
import hmac
import os
import time
from collections.abc import AsyncIterator
from pathlib import Path
from typing import Any

import click
import httpx
import uvicorn
import yaml
from mcp import Client
from mcp.client.streamable_http import streamable_http_client
from mcp.server.lowlevel import Server
from mcp.shared._httpx_utils import create_mcp_http_client
from mcp.types import CallToolResult, ListToolsResult, TextContent

from zerotrust_broker.audit import AuditLogger
from zerotrust_broker.catalog import get_resource_metadata, load_catalog_file, resolve_resource_id
from zerotrust_broker.engine import DecisionAction, EvaluationOutcome, ZeroTrustEngine
from zerotrust_broker.soc_api import (
    TelemetryHub,
    _format_audit_entry_for_soc,
    _format_event_for_soc,
    build_soc_api,
)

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
