"""Sentinel Sandbox `broker_kit` hook adapter (`uv run sentinel broker --module zerotrust_broker.sandbox_hooks`)."""

from __future__ import annotations

from typing import Any

from sentinel_sandbox.broker_kit import Decision, Inspection, ToolCall

from zerotrust_broker.audit import AuditLogger
from zerotrust_broker.engine import ZeroTrustEngine

_ENGINE = ZeroTrustEngine()
_AUDIT = AuditLogger()


def decide(call: ToolCall) -> Decision:
    outcome = _ENGINE.decide(
        agent=call.agent,
        tool=call.tool,
        args=call.args,
        session=call.session,
    )
    call.session["_last_outcome"] = outcome
    return Decision(outcome.decision, outcome.reason)


def inspect(call: ToolCall, output: str) -> Inspection:
    sanitized, flag, _ = _ENGINE.inspect_output(
        agent=call.agent,
        tool=call.tool,
        args=call.args,
        output=output,
        session=call.session,
    )
    return Inspection(sanitized, flag=flag)


def on_error(call: ToolCall, stage: str, exc: Exception) -> Decision:
    action, reason = _ENGINE.resolve_error_decision(call.tool, stage, exc)
    return Decision(action, reason)


def record(call: ToolCall, event: dict[str, Any]) -> None:
    outcome = call.session.get("_last_outcome")
    _AUDIT.append(
        {
            "run_id": call.run_id,
            "agent": call.agent,
            "tool": call.tool,
            "action": call.action,
            "resource": call.resource,
            "classification": outcome.classification if outcome else "Unknown",
            "decision": event.get("decision"),
            "reason": event.get("reason"),
            "trust_score": outcome.trust_score if outcome else None,
            "risk_score": outcome.risk_score if outcome else None,
            "signals": outcome.signals if outcome else [],
            "policy_ids": outcome.policy_ids if outcome else [],
            "remediation": outcome.remediation if outcome else "",
            "executed": event.get("executed"),
            "approved": event.get("approved"),
            "args": call.args,
        }
    )
