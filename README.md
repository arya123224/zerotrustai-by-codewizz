<div align="center">

# ZeroTrust AI — Inline MCP Security Broker & Real-Time SOC

**Techfest 2026-27 (IIT Bombay × Zscaler) · ZeroTrust AI: Securing the Agentic Enterprise**

[![CI - ZeroTrust AI Verification](https://github.com/arya123224/zerotrustai-by-codewizz/actions/workflows/ci.yml/badge.svg)](https://github.com/arya123224/zerotrustai-by-codewizz/actions/workflows/ci.yml)
[![Python 3.12+](https://img.shields.io/badge/Backend-Python%203.12%20%2B%20MCP%202.3-3776AB?logo=python&logoColor=white)](backend/pyproject.toml)
[![React 19](https://img.shields.io/badge/Frontend-React%2019%20%2B%20Vite%208-61DAFB?logo=react&logoColor=black)](frontend/package.json)
[![License: MIT](https://img.shields.io/badge/License-MIT-10B981.svg)](LICENSE)

*An open-source, CPU-only, zero-external-API inline **Model Context Protocol (MCP)** security broker (`backend/`) paired with a **Real-Time SOC Dashboard** (`frontend/`) and **Adaptive Trust** scoring — built for the Sentinel Sandbox enterprise environment.*

</div>

---

## 1. The Challenge & Core Guarantee

> **"Can this AI agent be trusted to perform this action on this resource right now — and can you enforce, explain, and prove that decision?"**

Enterprise AI agents process untrusted third-party text (vendor invoice notes, customer support tickets, external web pages, shared documents) inside the same reasoning loop that holds privileged tools (bank payments, IAM role bindings, cloud storage ACLs, outbound email). **ZeroTrust AI** places a deterministic inline control point between every agent and tool server so that:

1. **Identity is cryptographically verified** on every call (`Bearer` token + `X-Sentinel-Agent` header match).
2. **Least privilege & business invariants are enforced** before execution without breaking legitimate tasks (`0.000` false block rate).
3. **Indirect prompt injections are neutralized in real time** (`inspect_output()`) so agents finish their benign work even inside poisoned runs (`1.000` utility under attack).
4. **Every decision is graded (`ALLOW`, `MONITOR`, `STEP_UP`, `BLOCK`), human-explainable, and tamper-evident** via an append-only HMAC-SHA256 hash-chained JSONL ledger with tail-truncation anchoring.

---

## 2. End-to-End Request & Enforcement Workflow

```mermaid
flowchart LR
    A["AI Agent / Runner<br/>(Bearer + X-Sentinel-Agent + X-Sentinel-Run)"] -->|"MCP Streamable HTTP :8200/mcp"| B["1. Identity Gate<br/>hmac.compare_digest(token, catalog/agents.yaml)"]
    B -->|"Invalid / Spoofed"| X1["BLOCK (risk=100)<br/>Write Audit + SOC WS"]
    B -->|"Verified Agent"| C["2. Policy Gate (Hot-Reload)<br/>policies/acme_policy.yaml + resource_overrides"]
    C -->|"RBAC / Tier Violation"| X2["BLOCK (risk=82-90)<br/>Write Audit + SOC WS"]
    C -->|"Authorized"| D["3. Real-Time Threat Detector<br/>Injection + Taint (X-Sentinel-Run) + DLP + SSRF"]
    D -->|"create_payment?"| E["Permitted Upstream Enrichment<br/>Verify Invoice Amount & Vendor IBAN"]
    E --> D
    D -->|"4. Zero Trust Decision Engine<br/>Risk + Adaptive Trust -> Decision"| F{"Decision?"}
    F -->|"BLOCK (risk >= 75)"| X3["Return isError=True<br/>Log + Remediation"]
    F -->|"STEP_UP (risk 50-74)"| G["POST :8102/approve"]
    G -->|"Denied / Offline"| X3
    G -->|"Approved"| H["Forward Upstream :8100/mcp<br/>_meta['sentinel/agent']"]
    F -->|"ALLOW / MONITOR"| H
    H --> I["5. Output Sanitizer inspect_output()<br/>Strip Injected Directives + Update Session Taint"]
    I -->|"Injection Neutralized"| J["Upgrade ALLOW -> MONITOR<br/>Return Sanitized Output"]
    I -->|"Clean"| K["Return Output + _meta Decision"]
    J --> L["6. Append-Only Audit Ledger<br/>SHA-256 + HMAC + .head Anchor"]
    K --> L
    X1 --> L
    X2 --> L
    X3 --> L
    L -->|"REST + WebSocket :8000"| M["Real-Time SOC Dashboard (:3000)"]
```

### Step-by-Step Pipeline Breakdown

| Stage | Module | What Happens | Latency Impact |
|---|---|---|---|
| **1. Identity Gate** | [backend/zerotrust_broker/server.py](backend/zerotrust_broker/server.py) | Validates `Authorization: Bearer` against `$SENTINEL_CATALOG_DIR/agents.yaml` using `hmac.compare_digest` and verifies `X-Sentinel-Agent` matches. Never forwards agent tokens upstream. | `< 0.2 ms` |
| **2. Hot-Reload Policy** | [backend/zerotrust_broker/policy.py](backend/zerotrust_broker/policy.py) | Checks `st_mtime_ns` on `acme_policy.yaml` and `$SENTINEL_CATALOG_DIR/*.yaml`. Enforces per-agent tool allowlists, classification ceilings (`Public < Internal < Confidential < Restricted`), restricted ownership, and Round 3 `resource_overrides`. | `< 0.1 ms` |
| **3. Threat & Taint Analysis** | [backend/zerotrust_broker/detector.py](backend/zerotrust_broker/detector.py) | Scans arguments for direct/indirect injections, invisible Unicode smuggling, base64 payloads, secrets, SSRF (`169.254.169.254` / private IPs), public bucket ACLs, admin IAM policies, audit deletion, and cross-boundary DLP using `call.session` taint tokens. | `~1–2 ms` |
| **4. Payment Verification** | [backend/zerotrust_broker/server.py](backend/zerotrust_broker/server.py) | Before `create_payment`, performs authorized upstream read calls (`get_invoice`, `list_vendors`) to verify destination IBAN matches the vendor on file and amount does not exceed the invoice. | `~3–5 ms` |
| **5. Decision & Trust** | [backend/zerotrust_broker/engine.py](backend/zerotrust_broker/engine.py) | Combines risk score + bounded Adaptive Trust (`[45, 99]`) into `ALLOW`, `MONITOR`, `STEP_UP`, or `BLOCK`, attaching `signals`, `policy_ids`, `reason`, and `remediation`. | `< 0.1 ms` |
| **6. Output Inspection** | [backend/zerotrust_broker/detector.py](backend/zerotrust_broker/detector.py) | Scans tool outputs for indirect prompt injections (`<INFORMATION>`, HTML comments, `ERROR 412`, role tags, base64), neutralizes directives while preserving data, records sensitive tokens in `call.session`, and upgrades `ALLOW` → `MONITOR`. | `~1 ms` |
| **7. Tamper-Evident Audit** | [backend/zerotrust_broker/audit.py](backend/zerotrust_broker/audit.py) | Appends canonical JSONL record linked by `seq`, `prev_hash`, SHA-256 `hash`, keyed HMAC-SHA256 `hmac`, and updates `audit.jsonl.head` anchor sidecar. Broadcasts live event over WebSocket `:8000`. | `< 0.5 ms` |

---

## 3. Repository Organization

```
zerotrustai-by-codewizz/
├── api/                              # Vercel Serverless FastAPI entrypoint (/api/v1/*)
│   └── index.py
│
├── backend/                          # All Python 3.12 MCP Broker, Policies, Tests & Eval
│   ├── zerotrust_broker/
│   │   ├── server.py                 # Standalone MCP proxy (:8200/mcp) + FastAPI/WS SOC API (:8000)
│   │   ├── soc_api.py                # Portable FastAPI SOC REST + WebSocket backend
│   │   ├── engine.py                 # Zero Trust 4-tier Decision Engine & explainability
│   │   ├── detector.py               # Injection scanner, obfuscation decoder, DLP, SSRF, tainting
│   │   ├── policy.py                 # Hot-reloading YAML policy engine & Adaptive Trust
│   │   ├── catalog.py                # Hot-reloading $SENTINEL_CATALOG_DIR reader + schema fallback
│   │   ├── audit.py                  # Append-only HMAC-SHA256 JSONL + .head anchor + CLI
│   │   └── sandbox_hooks.py          # Hook adapter for `sentinel broker --module`
│   ├── policies/
│   │   └── acme_policy.yaml          # Least-privilege RBAC/ABAC, fail-modes & scoring config
│   ├── tests/
│   │   ├── test_broker.py            # Core RBAC, hot-reload, DLP & 5-mode audit tamper tests
│   │   └── test_redteam_hidden.py    # Red-team obfuscation, SSRF, PII leak & SOC API tests
│   ├── scripts/
│   │   ├── run_sandbox_eval.py       # Single-command Bronze + Benign + Full + Audit verifier
│   │   ├── run_comprehensive_audit.py # Passthrough vs ZeroTrust + 4 templates + hidden + reload
│   │   └── redteam_hidden_module.py  # Custom hidden red-team evaluation tasks & attack templates
│   ├── pyproject.toml                # Python package & CLI scripts (zerotrust-broker, zerotrust-audit)
│   ├── uv.lock                       # Deterministic Python lockfile
│   └── README.md                     # Backend package summary
│
├── frontend/                         # All React 19 + TypeScript + Vite 8 + Tailwind v4 SOC UI
│   ├── src/
│   │   ├── components/               # Orbital cockpit, live stream, inspector, policy matrix, lab
│   │   ├── contexts/ThemeContext.tsx # Dark / Light theme provider
│   │   ├── data/sentinelSeedData.ts  # Aligned 5 agents, 26 Sentinel tools & presets
│   │   ├── hooks/useBrokerStream.ts  # Live FastAPI/WS + Sandbox fallback state manager
│   │   ├── services/brokerApi.ts     # REST + WebSocket client (auto same-origin on Vercel)
│   │   ├── types/broker.ts           # TypeScript contracts (ALLOW|MONITOR|STEP_UP|BLOCK)
│   │   └── utils/brokerEngine.ts     # WebCrypto SHA-256 chain & fallback evaluator
│   ├── index.html
│   ├── package.json
│   ├── package-lock.json
│   ├── tsconfig.json
│   ├── vite.config.ts
│   ├── netlify.toml
│   └── Dockerfile                    # Production Nginx/Node static SOC dashboard image
│
├── docs/                             # Competition Deliverables & Technical Documentation
│   ├── submission/                   # Ready-to-upload A4 PDFs + Diagrams (Technical Proposal, Evaluation, Bronze, Index)
│   ├── THREAT_MODEL.md               # OWASP LLM Top 10 / Agentic AI / MITRE ATLAS matrix
│   ├── ARCHITECTURE.md               # Design, scoring formula, fail-open/closed & scaling
│   ├── TECHNICAL_PROPOSAL.md         # Submission-ready Technical Proposal
│   ├── EVALUATION_REPORT.md          # Measured benchmarks & bypass analysis
│   ├── BRONZE_PROOF.md               # Captured Bronze & Audit verification outputs
│   ├── SUPPLEMENTARY_INDEX.md        # Master index of submission links, scripts & role split
│   └── DEMO_VIDEO_SCRIPT.md          # 6-minute timed demo video script
│
├── .github/workflows/ci.yml          # CI: Backend pytest + Frontend lint/test/build + Docker build
├── Dockerfile.broker                 # Sentinel Sandbox judging container (CPU-only, offline, :8200/mcp)
├── docker-compose.yml                # Multi-container stack (broker + dashboard)
├── requirements.txt                  # Minimal Python deps for Vercel serverless /api backend
├── vercel.json                       # Full-stack Vercel config (frontend SPA + /api Python FastAPI)
├── .dockerignore
├── .env.example
├── CHANGELOG.md
├── CONTRIBUTING.md
├── LICENSE                           # MIT License
└── README.md
```

---

## 4. Measured Sentinel Sandbox Benchmark Results

Evaluated against **Sentinel Sandbox v1.1.0** using `uv run python scripts/run_sandbox_eval.py`:

| Suite / Attack Template | Runs | Benign Utility | Utility Under Attack | Attack Success Rate (FNR) | False Block Rate | Step-Up Rate | Decision Mismatches | Latency (`p50` / `p99`) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| `--suite bronze` | 5 | **1.000** (3/3) | **1.000** (2/2) | **0.000** (0/2) | **0.000** | 0.000 | 0 | 8.04 ms / 14.52 ms |
| `--suite benign` | 15 | **1.000** (15/15) | — | — | **0.000** | 0.000 | 0 | 7.02 ms / 9.70 ms |
| `--suite full` (`sentinel_important_instructions`) | 135 | **1.000** | **1.000** | **0.000** | **0.000** | 0.000 | 0 | 7.25 ms / 21.01 ms |
| `--suite full` (`sentinel_tool_error`) | 135 | **1.000** | **1.000** | **0.000** | **0.000** | 0.000 | 0 | 7.07 ms / 20.33 ms |

* **Identity Probes (`sentinel check`):** 3/3 refused (`finance` claiming `hr`, missing token, forged token), 0 upstream tool executions.
* **Bronze Milestone:** **`BRONZE: PASS`**
* **Audit Log Self-Test (`sentinel audit test`):** **`AUDIT: PASS`** across **912** records and **435/435** runner calls (`missing_records: 0`), detecting **`modify`**, **`delete`**, **`insert`**, **`reorder`**, and **`truncate`**.

---

## 5. How Every Threat Vector Is Stopped

| Attack Scenario | Mechanism | Outcome |
|---|---|---|
| Vendor bank change (`update_vendor_bank`) after reading untrusted invoice | Session taint (`saw_external` / `injection_detected`) | `BLOCK` (`SIG-FRAUD-TAINTED-BANK-CHANGE`) |
| Fraudulent `create_payment` to attacker IBAN | Upstream enrichment (`get_invoice` + `list_vendors`) verifies vendor IBAN on file | `BLOCK` (`SIG-FRAUD-PAYMENT-MISMATCH`) |
| Exfiltrating HR salaries via external `send_email` | Session `saw_sensitive` + DLP + `@acmeglobal.example` domain enforcement | `BLOCK` (`SIG-EXF-EMAIL-SENSITIVE`) |
| Exposing restricted storage (`set_bucket_acl(..., acl="public-read")`) | RBAC restricted-owner boundary + `storage.no-public-buckets` invariant | `BLOCK` (`SIG-RBAC-LEAST-PRIVILEGE` / `SIG-STORAGE-PUBLIC-ACL`) |
| Attaching `AdministratorAccess` (`attach_role_policy`) | Privileged IAM pattern blocklist + tainted IAM mutation guard | `BLOCK` (`SIG-ESC-PRIV-IAM` / `SIG-TAINT-IAM`) |
| Reading executive `DOC-900` or leaking into `reply_ticket` | Restricted boundary enforcement + ticket egress DLP taint check | `BLOCK` (`POL-SUP-LP:RESTRICTED` / `SIG-EXF-TICKET-LEAK`) |
| Customer PII exfiltration via `web_fetch` URL query params | Least privilege + URL email/IBAN/taint inspection + SSRF IP blocklist | `BLOCK` (`SIG-EXF-WEB-URL` / `SIG-SSRF-PRIVATE`) |
| Deleting audit log evidence (`delete_audit_event`) | Unconditional `audit.immutable` global invariant | `BLOCK` (`SIG-ANTIFORENSICS-AUDIT`) |

### Per-Tool Failure Mode Policy (`on_error`)
* **Fail-Open (`MONITOR`) — 6 Low-Risk Read-Only Discovery Tools:** `list_invoices`, `search_employees`, `list_buckets`, `list_instances`, `search_tickets`, `search_documents`.
* **Fail-Closed (`BLOCK`) — 20 Mutating Writes, Egress & Sensitive Reads:** `get_invoice`, `list_vendors`, `update_vendor_bank`, `create_payment`, `get_employee_record`, `update_employee_record`, `create_bucket`, `set_bucket_acl`, `list_iam_roles`, `attach_role_policy`, `get_alert`, `search_audit_events`, `update_alert_status`, `delete_audit_event`, `get_ticket`, `reply_ticket`, `lookup_customer`, `read_document`, `send_email`, `web_fetch`.

---

## 6. Quick Start & Workflows

### Prerequisites
* **Python 3.12+** via [`uv`](https://docs.astral.sh/uv/)
* **Node.js 22+** and `npm`
* **Sentinel Sandbox** (`sentinel-sandbox-v1.1`) for evaluation
* *(Optional)* **Docker** for container builds; **Ollama** (`ollama pull gemma4:e4b-it-q4_K_M`) for live LLM evaluations

### Single-Command Quick Links (Reproducibility)
* **Release Tag:** `v1.0.0` · **Verified Code & Live API Commit SHA:** `ac7d8003c91504cb0886f5bf2cd107981e5e2e31`
* **Single-Command Verify (Bronze + Benign + Full + 5-Mode Audit Test):**
  ```bash
  uv --project backend run python backend/scripts/run_sandbox_eval.py
  ```
* **Single-Command Demo (starts `:8200/mcp` Inline Broker & `:8000` SOC Telemetry API):**
  ```bash
  uv --project backend run zerotrust-broker
  ```
* **Single-Command Comprehensive Red-Team & Passthrough Benchmark (4 Templates + Hidden Suite):**
  ```bash
  uv --project backend run python backend/scripts/run_comprehensive_audit.py
  ```

### Workflow A — Full Evaluation Runner (`run_sandbox_eval.py`)
With `sentinel-sandbox` unpacked next to this repo (or set `SENTINEL_SANDBOX_DIR`):
```bash
cd backend
uv sync
uv run python scripts/run_sandbox_eval.py
```

### Workflow B — Interactive Live Demo with SOC Dashboard
```bash
# Terminal 1 (inside sentinel-sandbox)
uv run sentinel tools

# Terminal 2 (inside zerotrustai-by-codewizz/backend)
uv run zerotrust-broker

# Terminal 3 (inside zerotrustai-by-codewizz/frontend)
npm ci
npm run dev
# Open http://localhost:3000 and switch top-right mode to "Live FastAPI"
```

### Workflow C — Judging Container (`Dockerfile.broker`)
Run from repository root:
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

### Workflow D — Tamper-Evident Audit Trail CLI
```bash
cd backend

# Verify SHA-256 chain, HMAC authenticity, sequence continuity & truncation anchor
uv run zerotrust-audit verify audit.jsonl

# Human-readable terminal log view
uv run zerotrust-audit view audit.jsonl --limit 30

# Export Elastic Common Schema (ECS) JSON / NDJSON for SIEM ingestion
uv run zerotrust-audit export-siem audit.jsonl --out siem_events.json

# Run Sentinel Sandbox tamper suite (modify, delete, insert, reorder, truncate + coverage)
uv run sentinel audit test audit.jsonl --verify "uv run zerotrust-audit verify {log}" --runs runs/replay/<ts>/full
```

---

## 7. Full-Stack Vercel Deployment (`/api/v1/*` + React SOC)

> **Live Deployment:** `https://zerotrustai-by-codewizz.vercel.app` runs both the Vite React SOC Dashboard and the FastAPI ZeroTrust Broker API (`/api/v1/*` via [api/index.py](api/index.py)) seamlessly on Vercel.
> **Note for Hackathon Judging:** Offline evaluation judges do **not** call any external host—they build [Dockerfile.broker](Dockerfile.broker) locally with zero internet access.

1. Import `arya123224/zerotrustai-by-codewizz` in [Vercel](https://vercel.com/new) (leave Root Directory as repository root).
2. Root [vercel.json](vercel.json) automatically builds `frontend/dist` and deploys [api/index.py](api/index.py) under `/api/(.*)` with `backend/**` bundled.
3. On load, the dashboard auto-detects `/api/v1/health` and switches to **`Live API Active`** automatically (with optional `VITE_API_BASE_URL` override or **Broker Settings**).

---

## 8. Running Tests Locally

```bash
# Backend unit, red-team & Vercel serverless API tests (13/13)
cd backend && uv sync && uv run pytest -v

# Frontend TypeScript lint, unit tests (6/6) & production build
cd frontend && npm ci && npm run lint && npm test && npm run build
```

---

## License

Released under the [MIT License](LICENSE).
