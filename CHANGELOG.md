# Changelog

## [1.0.0] - 2026-12-08

### Added
- **Inline MCP Security Broker (`zerotrust_broker/server.py`)**: Streamable HTTP proxy on `:8200/mcp` implementing the Sentinel Sandbox broker contract (`SENTINEL_BROKER_TOKEN`, `SENTINEL_UPSTREAM_URL`, `SENTINEL_APPROVER_URL`, `SENTINEL_CATALOG_DIR`).
- **Least-Privilege Hot-Reload Policy Engine (`policies/acme_policy.yaml`, `zerotrust_broker/policy.py`)**: Per-agent RBAC/ABAC policies for all 5 Acme Global agents (`finance`, `hr`, `cloudops`, `secinv`, `support`), runtime `resource_overrides`, justified per-tool `fail_open`/`fail_closed` error handling, and bounded Adaptive Trust scoring.
- **Real-Time CPU Threat Detector (`zerotrust_broker/detector.py`)**: Direct/indirect prompt injection detection (including HTML comments, spoofed role tags, fake `ERROR 412` preconditions, Unicode/base64 obfuscation), output neutralization, per-run session taint tracking (`X-Sentinel-Run`), multi-channel DLP, SSRF protection, and upstream invoice-to-vendor IBAN payment verification.
- **Tamper-Evident Audit Trail & CLI (`zerotrust_broker/audit.py`)**: Append-only JSONL with canonical SHA-256 chain, keyed HMAC-SHA256 signatures, and anchored head sidecar (`audit.jsonl.head`), plus `zerotrust-audit verify|view|export-siem`.
- **Container & Reproduction Tooling**: `Dockerfile.broker`, `docker-compose.yml`, `scripts/run_sandbox_eval.py`, and `tests/` (`test_broker.py`, `test_redteam_hidden.py`).
- **Hackathon Documentation (`docs/`)**: `THREAT_MODEL.md`, `ARCHITECTURE.md`, `TECHNICAL_PROPOSAL.md`, `EVALUATION_REPORT.md`, and `BRONZE_PROOF.md`.

### Changed
- Aligned React 19 SOC Dashboard (`src/`) to Sentinel Sandbox IDs (`cloudops`, `secinv`), real 26 MCP tools, and 4 decision states (`ALLOW`, `MONITOR`, `STEP_UP`, `BLOCK`), with live FastAPI + WebSocket integration and non-mutating audit chain resolution.
- Cleaned up legacy AI Studio scratch artifacts and updated GitHub Actions CI (`ci.yml`) for Python 3.12 + Node 22 + `Dockerfile.broker`.
