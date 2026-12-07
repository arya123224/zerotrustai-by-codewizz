"""Vercel Serverless Python entrypoint for the ZeroTrust AI SOC Telemetry API (/api/v1/*)."""

from __future__ import annotations

import os
import shutil
import sys
import tempfile
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
BACKEND_DIR = ROOT_DIR / "backend"
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from zerotrust_broker.audit import AuditLogger  # noqa: E402
from zerotrust_broker.engine import ZeroTrustEngine  # noqa: E402
from zerotrust_broker.policy import PolicyManager  # noqa: E402
from zerotrust_broker.soc_api import TelemetryHub, build_soc_api, seed_soc_telemetry  # noqa: E402


def _create_app():
    base_tmp = Path("/tmp") if Path("/tmp").exists() else Path(tempfile.gettempdir())
    tmp_dir = base_tmp / "zerotrust_soc"
    tmp_dir.mkdir(parents=True, exist_ok=True)

    os.environ.setdefault("ZEROTRUST_AUDIT_HMAC_KEY", "zerotrust-vercel-serverless-audit-key")

    src_policy = BACKEND_DIR / "policies" / "acme_policy.yaml"
    runtime_policy = tmp_dir / "zerotrust_acme_policy.yaml"
    if src_policy.exists() and not runtime_policy.exists():
        shutil.copy2(src_policy, runtime_policy)

    policy_manager = PolicyManager(policy_path=runtime_policy if runtime_policy.exists() else src_policy)
    engine = ZeroTrustEngine(policy_manager=policy_manager)
    audit = AuditLogger(log_path=tmp_dir / "zerotrust_audit.jsonl")
    hub = TelemetryHub()
    seed_soc_telemetry(engine, audit, hub)
    return build_soc_api(engine=engine, audit=audit, hub=hub)


app = _create_app()
