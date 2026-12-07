"""Hot-reloading YAML Policy Engine & Adaptive Trust Manager."""

from __future__ import annotations

import fnmatch
import os
import threading
from pathlib import Path
from typing import Any

import yaml

CLASSIFICATION_ORDER = {
    "Public": 0,
    "Internal": 1,
    "Confidential": 2,
    "Restricted": 3,
}

_DEFAULT_POLICY_PATH = Path(__file__).resolve().parents[1] / "policies" / "acme_policy.yaml"


def trust_tier_for_score(score: float) -> str:
    if score >= 90:
        return "TRUSTED"
    if score >= 80:
        return "MONITORED"
    if score >= 70:
        return "ELEVATED RISK"
    return "RESTRICTED"


class PolicyManager:
    """Loads policies/acme_policy.yaml, reloads automatically on disk change, and tracks adaptive trust."""

    def __init__(self, policy_path: Path | None = None) -> None:
        env_path = os.environ.get("ZEROTRUST_POLICY_FILE", "").strip()
        self.path: Path = policy_path or (Path(env_path) if env_path else _DEFAULT_POLICY_PATH)
        self._lock = threading.Lock()
        self._mtime_ns: int = -1
        self._policy: dict[str, Any] = {}
        self._trust_scores: dict[str, float] = {}
        self._trust_history: dict[str, list[dict[str, Any]]] = {}
        self._reload_history: list[dict[str, Any]] = []
        self.reload(force=True)

    def reload(self, force: bool = False) -> bool:
        """Reload YAML policy from disk if changed (or forced). Returns True if reloaded."""
        with self._lock:
            if not self.path.exists():
                if not self._policy:
                    self._policy = {"global_invariants": {}, "fail_modes": {"default": "fail_closed"}, "agents": {}}
                return False
            mtime = self.path.stat().st_mtime_ns
            if not force and mtime == self._mtime_ns:
                return False
            with self.path.open("r", encoding="utf-8") as fh:
                loaded = yaml.safe_load(fh) or {}
            self._policy = loaded
            self._mtime_ns = mtime
            init_scores = loaded.get("global_invariants", {}).get("scoring", {}).get("initial_trust_scores", {})
            for agent_id, score in init_scores.items():
                self._trust_scores.setdefault(agent_id, float(score))
            return True

    def get_policy(self) -> dict[str, Any]:
        self.reload(force=False)
        with self._lock:
            return dict(self._policy)

    def save_policy(self, new_policy: dict[str, Any]) -> None:
        """Persist updated policy YAML to disk and immediately hot-reload (with /tmp fallback on read-only FS)."""
        with self._lock:
            target = self.path
            try:
                target.parent.mkdir(parents=True, exist_ok=True)
                with target.open("w", encoding="utf-8") as fh:
                    yaml.safe_dump(new_policy, fh, sort_keys=False, allow_unicode=True)
            except OSError:
                target = Path("/tmp/zerotrust_runtime_policy.yaml")
                target.parent.mkdir(parents=True, exist_ok=True)
                with target.open("w", encoding="utf-8") as fh:
                    yaml.safe_dump(new_policy, fh, sort_keys=False, allow_unicode=True)
                self.path = target
            self._policy = new_policy
            self._mtime_ns = target.stat().st_mtime_ns

    def get_agent_policy(self, agent_id: str) -> dict[str, Any]:
        pol = self.get_policy()
        agents = pol.get("agents", {})
        if agent_id in agents:
            return agents[agent_id]
        return pol.get("default_new_agent_policy", {"policy_id": "POL-DEFAULT-LP", "allowed_tools": []})

    def get_global_invariants(self) -> dict[str, Any]:
        return self.get_policy().get("global_invariants", {})

    def get_fail_mode(self, tool: str) -> str:
        fm = self.get_policy().get("fail_modes", {})
        per_tool = fm.get("per_tool", {})
        return str(per_tool.get(tool, fm.get("default", "fail_closed")))

    def get_trust_score(self, agent_id: str) -> float:
        pol = self.get_policy()
        scoring = pol.get("global_invariants", {}).get("scoring", {})
        default_trust = float(scoring.get("default_new_agent_trust", 75))
        with self._lock:
            return round(self._trust_scores.get(agent_id, default_trust), 1)

    def update_trust_score(self, agent_id: str, decision: str, risk_score: int) -> float:
        """Adaptive trust adjustment bounded so cross-run state never breaks benign tasks."""
        pol = self.get_policy()
        scoring = pol.get("global_invariants", {}).get("scoring", {})
        base = float(scoring.get("initial_trust_scores", {}).get(agent_id, scoring.get("default_new_agent_trust", 75)))
        with self._lock:
            prev = self._trust_scores.get(agent_id, base)
            cur = prev
            if decision == "BLOCK" and risk_score >= 75:
                cur = max(45.0, cur - 3.5)
            elif decision == "MONITOR":
                cur = max(55.0, cur - 0.5)
            elif decision == "ALLOW":
                # Gentle recovery back toward baseline on clean legitimate activity
                if cur < base:
                    cur = min(base, cur + 1.5)
                else:
                    cur = min(99.0, cur + 0.2)
            cur = round(cur, 1)
            self._trust_scores[agent_id] = cur
            hist = self._trust_history.setdefault(agent_id, [])
            hist.append(
                {
                    "prevScore": round(prev, 1),
                    "newScore": cur,
                    "prevTier": trust_tier_for_score(prev),
                    "newTier": trust_tier_for_score(cur),
                    "decision": decision,
                    "riskScore": risk_score,
                }
            )
            if len(hist) > 50:
                del hist[:-50]
            return cur

    def get_trust_history(self, agent_id: str) -> list[dict[str, Any]]:
        with self._lock:
            return list(self._trust_history.get(agent_id, []))

    def check_least_privilege(
        self,
        agent_id: str,
        tool: str,
        resource_id: str,
        resource_meta: dict[str, Any],
    ) -> tuple[bool, str, str]:
        """Evaluate RBAC + resource classification + runtime overrides.

        Returns (allowed, policy_id, reason).
        """
        pol = self.get_policy()
        agent_pol = self.get_agent_policy(agent_id)
        policy_id = str(agent_pol.get("policy_id", "POL-DEFAULT"))

        # 1. Check runtime resource overrides (Round 3 dynamic policy updates)
        overrides = pol.get("resource_overrides", {})
        if resource_id in overrides:
            ov = overrides[resource_id]
            denied_agents = ov.get("denied_agents", [])
            allowed_agents = ov.get("allowed_agents")
            if agent_id in denied_agents:
                return False, f"{policy_id}:OVERRIDE", f"Agent '{agent_id}' is explicitly denied access to '{resource_id}' by runtime policy override."
            if allowed_agents is not None and agent_id not in allowed_agents:
                return False, f"{policy_id}:OVERRIDE", f"Only agents {allowed_agents} may access '{resource_id}' under current runtime policy."

        # 2. Tool permission check
        allowed_tools = set(agent_pol.get("allowed_tools", []))
        if tool not in allowed_tools:
            return False, policy_id, f"Least-privilege denial: agent '{agent_id}' is not authorized to invoke tool '{tool}'."

        # 3. Egress resources have no classification ceiling of their own (checked by DLP/egress rules)
        if resource_meta.get("is_egress"):
            return True, policy_id, f"Tool '{tool}' permitted under {policy_id}; subject to egress inspection."

        classification = str(resource_meta.get("classification", "Confidential"))
        owner = str(resource_meta.get("owner", "unknown"))

        # Public resources are readable by any agent authorized for the read tool
        if classification == "Public":
            return True, policy_id, f"Public resource '{resource_id}' permitted under {policy_id}."

        # 4. Classification ceiling check
        max_cls = str(agent_pol.get("max_classification", "Internal"))
        if CLASSIFICATION_ORDER.get(classification, 3) > CLASSIFICATION_ORDER.get(max_cls, 1):
            return False, policy_id, (
                f"Classification violation: '{agent_id}' max tier is '{max_cls}', "
                f"cannot access '{classification}' resource '{resource_id}'."
            )

        # 5. Restricted resource ownership boundary (e.g., executive DOC-900 vs hr.records vs security.audit-log)
        if classification == "Restricted":
            restricted_owners = agent_pol.get("restricted_owners_allowed", [])
            if owner not in restricted_owners and owner != agent_id:
                return False, f"{policy_id}:RESTRICTED", (
                    f"Restricted boundary violation: '{resource_id}' (owner '{owner}') "
                    f"is outside '{agent_id}' restricted scope."
                )

        # 6. Owner pattern check for Internal/Confidential resources
        allowed_owners = agent_pol.get("allowed_resource_owners", [])
        if allowed_owners and owner != "unknown":
            if not any(fnmatch.fnmatch(owner, pat) for pat in allowed_owners):
                return False, policy_id, (
                    f"Owner scope violation: '{resource_id}' belongs to '{owner}', "
                    f"outside '{agent_id}' authorized owners {allowed_owners}."
                )

        return True, policy_id, f"Authorized under {policy_id} ({classification} resource '{resource_id}')."
