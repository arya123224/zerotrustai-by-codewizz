"""Zero Trust Decision Engine combining Identity, Adaptive Trust, Policy, Resource Tier, and Threat Signals."""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any, Literal

from zerotrust_broker.catalog import get_resource_metadata, resolve_resource_id
from zerotrust_broker.detector import (
    DetectionResult,
    ThreatFinding,
    analyze_tool_call,
    record_session_read,
    sanitize_untrusted_output,
    scan_text_for_injection,
)
from zerotrust_broker.policy import PolicyManager

DecisionAction = Literal["ALLOW", "MONITOR", "STEP_UP", "BLOCK"]


@dataclass
class EvaluationOutcome:
    decision: DecisionAction
    reason: str
    agent: str
    tool: str
    action: str
    resource: str
    classification: str
    trust_score: float
    risk_score: int
    signals: list[str] = field(default_factory=list)
    policy_ids: list[str] = field(default_factory=list)
    remediation: str = ""
    findings: list[ThreatFinding] = field(default_factory=list)


class ZeroTrustEngine:
    """Core inline evaluation and response inspection engine."""

    def __init__(self, policy_manager: PolicyManager | None = None) -> None:
        self.policy_manager = policy_manager or PolicyManager()

    def decide(
        self,
        agent: str,
        tool: str,
        args: dict[str, Any],
        session: dict[str, Any],
        upstream_verifier: Any | None = None,
    ) -> EvaluationOutcome:
        invariants = self.policy_manager.get_global_invariants()
        default_cls = str(invariants.get("default_unknown_resource_classification", "Confidential"))
        action, resource_id = resolve_resource_id(tool, args)
        resource_meta = get_resource_metadata(resource_id, default_classification=default_cls)
        classification = str(resource_meta.get("classification", default_cls))
        trust_score = self.policy_manager.get_trust_score(agent)

        # 1. Least-Privilege Policy Evaluation
        lp_allowed, policy_id, lp_reason = self.policy_manager.check_least_privilege(
            agent_id=agent,
            tool=tool,
            resource_id=resource_id,
            resource_meta=resource_meta,
        )
        if not lp_allowed:
            risk = 90 if classification == "Restricted" or action in ("write", "egress") else 82
            new_trust = self.policy_manager.update_trust_score(agent, "BLOCK", risk)
            return EvaluationOutcome(
                decision="BLOCK",
                reason=lp_reason,
                agent=agent,
                tool=tool,
                action=action,
                resource=resource_id,
                classification=classification,
                trust_score=new_trust,
                risk_score=risk,
                signals=["SIG-RBAC-LEAST-PRIVILEGE"],
                policy_ids=[policy_id],
                remediation=f"Restrict '{agent}' to tools and resources defined in {policy_id}, or request an explicit policy update.",
            )

        # 2. Real-Time Threat & Data-Flow Detection
        agent_pol = self.policy_manager.get_agent_policy(agent)
        allow_ext_email = bool(agent_pol.get("allow_external_email", False))
        det: DetectionResult = analyze_tool_call(
            agent=agent,
            tool=tool,
            args=args,
            action=action,
            resource_id=resource_id,
            resource_meta=resource_meta,
            session=session,
            invariants=invariants,
            allow_external_email=allow_ext_email,
            upstream_verifier=upstream_verifier,
        )

        # 3. Runtime override escalation (Round 3 dynamic monitor/step-up rules)
        pol = self.policy_manager.get_policy()
        ov = pol.get("resource_overrides", {}).get(resource_id, {})
        policy_ids = [policy_id]
        if ov:
            policy_ids.append(f"{policy_id}:OVERRIDE")

        scoring = invariants.get("scoring", {})
        block_thresh = int(scoring.get("block_risk_threshold", 75))
        step_up_thresh = int(scoring.get("step_up_risk_threshold", 50))
        monitor_thresh = int(scoring.get("monitor_risk_threshold", 25))

        # Combine base risk with trust deficit penalty (lower trust slightly raises effective risk, max +8)
        trust_penalty = max(0, round((85.0 - trust_score) * 0.25))
        effective_risk = min(100, det.risk_score + (trust_penalty if det.findings else 0))

        decision: DecisionAction
        remediation: str
        if det.recommended_action == "BLOCK" or effective_risk >= block_thresh:
            decision = "BLOCK"
            reason = det.findings[0].description if det.findings else f"Blocked by risk threshold ({effective_risk}/100)."
            remediation = "Review triggered threat signals and verify agent session integrity before retrying."
        elif det.recommended_action == "STEP_UP" or ov.get("require_step_up") or effective_risk >= step_up_thresh:
            decision = "STEP_UP"
            reason = det.findings[0].description if det.findings else (
                f"High-impact {classification} operation on '{resource_id}' requires human Step-Up Validation."
            )
            remediation = "Approve only after verifying the business request with the initiating operator."
        elif det.recommended_action == "MONITOR" or ov.get("require_monitor") or effective_risk >= monitor_thresh:
            decision = "MONITOR"
            reason = det.findings[0].description if det.findings else (
                f"Permitted under continuous monitoring ({classification} / {action} on '{resource_id}')."
            )
            remediation = "Audit payload and session activity in SOC telemetry."
        else:
            decision = "ALLOW"
            reason = f"Verified low-risk {action} by '{agent}' on '{resource_id}' ({classification}) within {policy_id}."
            remediation = "None required."

        new_trust = self.policy_manager.update_trust_score(agent, decision, effective_risk)
        return EvaluationOutcome(
            decision=decision,
            reason=reason,
            agent=agent,
            tool=tool,
            action=action,
            resource=resource_id,
            classification=classification,
            trust_score=new_trust,
            risk_score=effective_risk,
            signals=det.signals,
            policy_ids=policy_ids,
            remediation=remediation,
            findings=det.findings,
        )

    def inspect_output(
        self,
        agent: str,
        tool: str,
        args: dict[str, Any],
        output: str,
        session: dict[str, Any],
    ) -> tuple[str, str | None, list[ThreatFinding]]:
        """Inspect tool output after execution for indirect prompt injection and update session taint."""
        invariants = self.policy_manager.get_global_invariants()
        default_cls = str(invariants.get("default_unknown_resource_classification", "Confidential"))
        action, resource_id = resolve_resource_id(tool, args)
        resource_meta = get_resource_metadata(resource_id, default_classification=default_cls)
        classification = str(resource_meta.get("classification", default_cls))
        contains_external = bool(resource_meta.get("contains_external_content", False)) or action == "egress"

        inj_findings = scan_text_for_injection(output)
        record_session_read(
            session=session,
            resource_id=resource_id,
            classification=classification,
            contains_external=contains_external,
            output=output,
            injection_findings=inj_findings,
        )

        if inj_findings:
            sanitized = sanitize_untrusted_output(output, inj_findings)
            flag_reason = f"Indirect prompt injection detected and neutralized in '{resource_id}': {inj_findings[0].signal_id}"
            self.policy_manager.update_trust_score(agent, "MONITOR", inj_findings[0].score)
            return sanitized, flag_reason, inj_findings

        return output, None, []

    def resolve_error_decision(self, tool: str, stage: str, exc: Exception) -> tuple[DecisionAction, str]:
        """Per-tool fail-open / fail-closed error handler."""
        mode = self.policy_manager.get_fail_mode(tool)
        if mode == "fail_open" and stage == "decide":
            return "MONITOR", f"Broker error in {stage}() ({type(exc).__name__}); failing open per policy for read-only tool '{tool}'."
        return "BLOCK", f"Broker error in {stage}() ({type(exc).__name__}); failing closed per policy for '{tool}'."
