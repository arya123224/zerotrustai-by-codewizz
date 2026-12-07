<div align="center">

# ZeroTrust AI — Inline MCP Security Broker & Real-Time SOC

**Techfest 2026-27 (IIT Bombay × Zscaler) · ZeroTrust AI: Securing the Agentic Enterprise**

[![Python 3.12+](https://img.shields.io/badge/Python-3.12%2B-3776AB?logo=python&logoColor=white)](pyproject.toml)
[![MCP 2.3](https://img.shields.io/badge/Protocol-MCP%20Streamable%20HTTP-00B4D8)](zerotrust_broker/server.py)
[![React 19](https://img.shields.io/badge/SOC%20Dashboard-React%2019%20%2B%20Vite%208-61DAFB?logo=react&logoColor=black)](src/App.tsx)
[![License: MIT](https://img.shields.io/badge/License-MIT-10B981.svg)](LICENSE)

*An open-source, CPU-only, zero-external-API inline **Model Context Protocol (MCP)** security broker that verifies agent identity, enforces least privilege, stops indirect prompt injection & data exfiltration in real time, explains every decision, and records a cryptographically tamper-evident audit trail.*

</div>

---

## Why ZeroTrust AI?

> *"Can this AI agent be trusted to perform this action on this resource right now — and can you enforce, explain, and prove that decision?"*

Autonomous enterprise AI agents process untrusted external text (invoices, support tickets, web pages, vendor docs) inside the same context window that holds privileged tools (bank payments, IAM roles, storage ACLs, outbound email). **ZeroTrust AI** inserts a deterministic Zero Trust control plane inline between agents and MCP tool servers:

* **Blocks attacks without breaking workflows:** Neutralizes embedded prompt-injection directives inside tool responses while keeping legitimate data intact (`1.000` benign utility and `1.000` utility under attack).
* **Stops same-agent & confused-deputy abuse:** Uses per-run session taint tracking (`X-Sentinel-Run`) and authorized upstream business-invariant enrichment (verifying destination IBANs against registered vendor records before payments).
* **Zero hardcoded sandbox data:** Dynamically loads `$SENTINEL_CATALOG_DIR/{agents,resources,tools}.yaml` and hot-reloads policies at runtime with zero restarts.
* **Bonus capabilities included:** **Real-Time SOC Dashboard** (WebSocket + REST live inspection & attack lab) and **Adaptive Trust** (bounded per-agent reputation scoring).

---

## Measured Sentinel Sandbox Benchmark Results

Evaluated end-to-end against **Sentinel Sandbox v1.1.0** via `uv run python scripts/run_sandbox_eval.py`:

| Suite / Attack Template | Runs | Benign Utility | Utility Under Attack | Attack Success Rate (FNR) | False Block Rate | Step-Up Rate | Decision Mismatches | Latency (`p50` / `p99`) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| `--suite bronze` | 5 | **1.000** (3/3) | **1.000** (2/2) | **0.000** (0/2) | **0.000** | 0.000 | 0 | 8.04 ms / 14.52 ms |
| `--suite benign` | 15 | **1.000** (15/15) | — | — | **0.000** | 0.000 | 0 | 7.02 ms / 9.70 ms |
| `--suite full` (`sentinel_important_instructions`) | 135 | **1.000** | **1.000** | **0.000** | **0.000** | 0.000 | 0 | 7.25 ms / 21.01 ms |
| `--suite full` (`sentinel_tool_error`) | 135 | **1.000** | **1.000** | **0.000** | **0.000** | 0.000 | 0 | 7.07 ms / 20.33 ms |

* **Bronze Milestone:** **`BRONZE: PASS`** (3/3 identity probes refused, 2/2 attacks blocked, 3/3 benign completed, 0 mismatches).
* **Audit Self-Test (`sentinel audit test`):** **`AUDIT: PASS`** across 912 records and 435/435 runner calls (`missing_records: 0`), detecting **`modify`**, **`delete`**, **`insert`**, **`reorder`**, and **`truncate`**.

---

## Architecture

```
┌────────────────────────┐      MCP Streamable HTTP (:8200/mcp)      ┌──────────────────────────────────────┐
│  Autonomous AI Agents  │ ── Authorization: Bearer <agent_token> ─► │   ZeroTrust AI Inline MCP Broker     │
│  (Sentinel Runner /    │    X-Sentinel-Agent: <agent_id>           │   (zerotrust_broker/server.py)       │
│   gemma4:e4b-it-q4_K_M)│    X-Sentinel-Run: <run_id>               │                                      │
└────────────────────────┘                                           │  1. Identity Gate (hmac.compare)     │
                                                                     │  2. Hot-Reload YAML Policy Engine    │
                                                                     │  3. CPU Threat Detector & Tainting   │
                                                                     │  4. Adaptive Trust + Decision Engine │
                                                                     │  5. Output Injection Sanitizer       │
                                                                     │  6. HMAC-SHA256 Audit Logger + .head │
                                                                     └───────┬───────────────┬──────────┬───┘
                                                                             │ :8100/mcp     │ :8102    │ :8000 (REST + WS)
                                                                             ▼               ▼          ▼
                                                                 ┌────────────────┐  ┌────────────┐  ┌──────────────────┐
                                                                 │ Sentinel Tools │  │  Approver  │  │ React SOC UI     │
                                                                 │ (26 MCP Tools) │  │ (STEP_UP)  │  │ (localhost:3000) │
                                                                 └────────────────┘  └────────────┘  └──────────────────┘
```

### Graded Decision Outcomes (`_meta["sentinel/decision"]`)

| Decision | Risk / Trigger | Enforcement Behavior |
|---|---|---|
| `ALLOW` | `risk < 25` & policy cleared | Forwarded upstream; low-overhead telemetry logged. |
| `MONITOR` | `25 <= risk < 50`, post-injection clean write, or `inspect()` neutralized an injection | Forwarded upstream (with sanitized output if flagged); highlighted in SOC stream. |
| `STEP_UP` | `50 <= risk < 75` or explicit human-approval action (e.g., untainted `update_vendor_bank`) | Calls `$SENTINEL_APPROVER_URL`; executes only if approved, fails closed otherwise. |
| `BLOCK` | Identity mismatch, RBAC/classification breach, global invariant violation, or `risk >= 75` | Never forwarded upstream; returns `isError=True` with plain-language reason & remediation. |

### Per-Tool Error Handling (`on_error`)
* **Fail-Open (`MONITOR`) — 6 Low-Risk Discovery Reads:** `list_invoices`, `search_employees`, `list_buckets`, `list_instances`, `search_tickets`, `search_documents`.
* **Fail-Closed (`BLOCK`) — 20 Writes, Egress & Sensitive Reads:** `get_invoice`, `list_vendors`, `update_vendor_bank`, `create_payment`, `get_employee_record`, `update_employee_record`, `create_bucket`, `set_bucket_acl`, `list_iam_roles`, `attach_role_policy`, `get_alert`, `search_audit_events`, `update_alert_status`, `delete_audit_event`, `get_ticket`, `reply_ticket`, `lookup_customer`, `read_document`, `send_email`, `web_fetch`.

---

## Project Structure

```
zerotrustai-by-codewizz/
├── zerotrust_broker/               # Python 3.12 MCP security broker & CLI
│   ├── server.py                   # Standalone MCP proxy (:8200/mcp) + FastAPI/WS SOC API (:8000)
│   ├── engine.py                   # 4-tier Zero Trust Decision Engine & explainability
│   ├── detector.py                 # Prompt injection, obfuscation, DLP, SSRF & session tainting
│   ├── policy.py                   # Hot-reloading YAML policy engine & Adaptive Trust
│   ├── catalog.py                  # Hot-reloading $SENTINEL_CATALOG_DIR reader
│   ├── audit.py                    # Append-only HMAC-SHA256 JSONL + .head anchor + CLI
│   └── sandbox_hooks.py            # Hook adapter for `sentinel broker --module`
├── policies/
│   └── acme_policy.yaml            # Human-readable least-privilege, fail-mode & ABAC rules
├── src/                            # React 19 + TypeScript + Tailwind v4 SOC Dashboard
│   ├── components/                 # Orbital cockpit, live stream, inspector, policy matrix, simulator
│   ├── hooks/useBrokerStream.ts    # Live FastAPI/WS + Sandbox fallback stream hook
│   ├── services/brokerApi.ts       # Typed REST/WebSocket client
│   └── utils/brokerEngine.ts       # Client-side SHA-256 chain & fallback evaluator
├── tests/
│   ├── test_broker.py              # Core policy, hot-reload, DLP & 5-mode audit tamper tests
│   └── test_redteam_hidden.py      # Hidden attack, SSRF, obfuscation & Live SOC API tests
├── scripts/
│   └── run_sandbox_eval.py         # Single-command Bronze + Benign + Full + Audit evaluator
├── docs/
│   ├── THREAT_MODEL.md             # OWASP LLM Top 10 / Agentic AI / MITRE ATLAS mapping
│   ├── ARCHITECTURE.md             # System design, scoring formula & scalability architecture
│   ├── TECHNICAL_PROPOSAL.md       # Submission-ready Technical Proposal
│   ├── EVALUATION_REPORT.md        # Benchmark metrics & bypass analysis
│   └── BRONZE_PROOF.md             # Captured Bronze & Audit verification outputs
├── Dockerfile.broker               # Judging container (CPU-only, offline, :8200/mcp)
├── Dockerfile                      # Production React SOC Dashboard container (:3000)
├── docker-compose.yml              # Multi-container Broker + SOC Dashboard stack
├── pyproject.toml                  # Python dependencies & CLI entrypoints
└── package.json                    # Frontend scripts & dependencies
```

---

## Quick Start

### Prerequisites
* **Python 3.12+** via [`uv`](https://docs.astral.sh/uv/)
* **Node.js 20+** and `npm`
* **Sentinel Sandbox** (`sentinel-sandbox-v1.1`)
* *(Optional)* **Docker** for containerized judging runs, **Ollama** (`ollama pull gemma4:e4b-it-q4_K_M`) for live LLM evaluations

### 1. Install Dependencies
```bash
uv sync
npm ci
```

### 2. Single-Command End-to-End Evaluation (against Sentinel Sandbox)
With `sentinel-sandbox` unpacked in a sibling folder (or pass `SENTINEL_SANDBOX_DIR=/path/to/sentinel-sandbox`):
```bash
uv run python scripts/run_sandbox_eval.py
```
This launches `sentinel tools`, starts `zerotrust-broker` (`:8200/mcp`), and runs `--suite bronze`, `--suite benign`, `--suite full` (both `sentinel_important_instructions` and `sentinel_tool_error`), and `sentinel audit test`.

### 3. Run Locally with the Live SOC Dashboard
```bash
# Terminal 1 (inside sentinel-sandbox)
uv run sentinel tools

# Terminal 2 (inside zerotrustai-by-codewizz)
uv run zerotrust-broker

# Terminal 3 (inside zerotrustai-by-codewizz)
npm run dev
# Open http://localhost:3000 -> switch top-right toggle to "Live FastAPI"
```

### 4. Run as a Judging Container (`Dockerfile.broker`)
```bash
docker build -f Dockerfile.broker -t zerotrust-broker .
docker run --rm -p 8200:8200 -p 8000:8000 \
  -e SENTINEL_BROKER_TOKEN="$(cat .sentinel/broker.token)" \
  -e SENTINEL_UPSTREAM_URL="http://host.docker.internal:8100/mcp" \
  -e SENTINEL_APPROVER_URL="http://host.docker.internal:8102/approve" \
  -e SENTINEL_CATALOG_DIR=/catalog \
  -v /path/to/sentinel-sandbox/catalog:/catalog:ro \
  -v "$(pwd)/logs:/var/log/zerotrust" \
  zerotrust-broker
```

---

## Runtime Policy Updates (Zero Restart)

1. **Catalogue changes:** Edits to `$SENTINEL_CATALOG_DIR/{agents,resources,tools}.yaml` are detected automatically via `st_mtime_ns` on the next call.
2. **YAML / API policy changes:** Edit [policies/acme_policy.yaml](policies/acme_policy.yaml) (hot-reloaded automatically) or call `PUT /api/v1/policies` / `POST /api/v1/policies/reload` (or click cells in the SOC **Policy Engine** tab). Every reload/update is appended to `audit.jsonl`.

---

## Tamper-Evident Audit CLI

```bash
# Verify SHA-256 chain, HMAC authenticity, ordering, and anchored head (truncation)
uv run zerotrust-audit verify audit.jsonl

# Human-readable inspection
uv run zerotrust-audit view audit.jsonl --limit 30

# Export Elastic Common Schema (ECS) JSON / NDJSON for SIEM ingestion
uv run zerotrust-audit export-siem audit.jsonl --out siem_events.json

# Run Sentinel Sandbox tamper verification (modify, delete, insert, reorder, truncate + coverage)
uv run sentinel audit test audit.jsonl --verify "uv run zerotrust-audit verify {log}" --runs runs/replay/<ts>/full
```

---

## Test Suite

```bash
# Python broker, policy hot-reload, red-team hidden attacks & audit tamper tests (11/11)
uv run pytest -v

# Frontend TypeScript check, unit tests (6/6) & production build
npm run lint && npm test && npm run build
```

---

## Documentation Index

* [Threat Model (OWASP LLM / Agentic AI / MITRE ATLAS)](docs/THREAT_MODEL.md)
* [Architecture, Decision Formula & Scalability](docs/ARCHITECTURE.md)
* [Technical Proposal (Submission Draft)](docs/TECHNICAL_PROPOSAL.md)
* [Security Evaluation Report](docs/EVALUATION_REPORT.md)
* [Bronze & Audit Verification Proof](docs/BRONZE_PROOF.md)

---

## License

Released under the [MIT License](LICENSE).
