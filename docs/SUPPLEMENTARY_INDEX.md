# Supplementary Materials Index — ZeroTrust AI (Team CodeWizz)

**Track:** Techfest 2026-27 (IIT Bombay × Zscaler) — *ZeroTrust AI: Securing the Agentic Enterprise*
**Release Tag:** `v1.0.0` · **Verified Core & Live API Commit SHA:** `ac7d8003c91504cb0886f5bf2cd107981e5e2e31`
**License:** MIT

---

## 1. Master Links Directory

| Resource | Location / Action |
|---|---|
| **Public GitHub Repository** | `https://github.com/arya123224/zerotrustai-by-codewizz` |
| **Live Full-Stack Dashboard & API** | `https://zerotrustai-by-codewizz.vercel.app` (`/api/v1/health` live) |
| **GitHub Actions CI Workflow** | `https://github.com/arya123224/zerotrustai-by-codewizz/actions` |
| **Demo Video (5–7 min, Unlisted/Public)** | Upload recorded screencast to Google Drive / YouTube and place link in folder |
| **Shared Google Drive Submission Folder** | Set permission to **Anyone with the link can view** and verify in Incognito |

---

## 2. Single-Command Verification & Demo (For Judges)

```bash
# 1. Single-Command Verify (Bronze + Benign + Full + 5-Mode Audit Tamper Test)
uv --project backend run python backend/scripts/run_sandbox_eval.py

# 2. Single-Command Demo (starts :8200/mcp Broker + :8000 SOC API with seeded telemetry)
uv --project backend run zerotrust-broker

# 3. Single-Command Tamper-Evident Audit Verify & Red-Team Suite
uv --project backend run pytest -v
```

* **Comprehensive Attack & Red-Team Benchmark (Passthrough vs ZeroTrust AI across 4 templates + Round 3 reload):** `uv --project backend run python backend/scripts/run_comprehensive_audit.py`
* **Containerized Judging Entry (`:8200/mcp` offline CPU-only):** `docker build -f Dockerfile.broker -t zerotrust-broker .`

---

## 3. Drive Folder Submission Package Inventory (`docs/submission/`)

| Deliverable File | Requirement Met | Length / Format | Description |
|---|---|---|---|
| `Technical_Proposal.pdf` | Technical Proposal (<= 5 pages, >= 11 pt) | 3 pages, A4, 11 pt | Architecture, OWASP/MITRE threat model, YAML hot-reload policy engine, decision scoring, and claimed bonuses (`SOC Dashboard` + `Adaptive Trust`). |
| `Architecture_Diagram.svg` & `.png` | System & Trust Boundary Diagram | `1200×720` Vector + Raster | Visualizes Agents (`:8200/mcp`), 6-stage Inline Broker Pipeline, Upstream Tools (`:8100/mcp`), Human Approver (`:8102`), SOC Dashboard, and Tamper-Evident Ledger. |
| `Security_Evaluation_Report.pdf` | Security Evaluation Report (<= 5 pages) | 2 pages, A4, 11 pt | Passthrough (`1.000` attack success) vs ZeroTrust AI (`0.000` ASR, `1.000` benign & under-attack utility, `+2.53 ms` overhead), Round 3 `40.65 ms` hot-reload, `4,387` audit records verified, and honest bypass/limitation disclosures. |
| `Bronze_Milestone_Proof.pdf` | Raw Verification Proof | 2 pages, A4, 11 pt | Unedited terminal outputs for `sentinel check --suite bronze` (`BRONZE: PASS`) and `sentinel audit test` (`AUDIT: PASS`). |
| `Supplementary_Materials_Index.pdf` | Master Index & Reproducibility Guide | 2 pages, A4, 11 pt | Master links directory, single-command demo/verify instructions, role attribution, and checklist. |

---

## 4. Team CodeWizz — Role Ownership Matrix

| Role Split | Owned Modules & Deliverables |
|---|---|
| **(1) Broker, Identity & Hot Reload** | `backend/zerotrust_broker/server.py`, `backend/zerotrust_broker/catalog.py`, `Dockerfile.broker`, constant-time `hmac.compare_digest` identity verification, upstream IBAN enrichment, `api/index.py` serverless deployment. |
| **(2) Detection & Taint Pipeline** | `backend/zerotrust_broker/detector.py`, `backend/scripts/redteam_hidden_module.py`, `X-Sentinel-Run` session taint tracking, base64/Unicode obfuscation scanner, SSRF & DLP rules, `inspect_output` sanitizer. |
| **(3) Decision Engine, Policy & Audit CLI** | `backend/zerotrust_broker/engine.py`, `backend/zerotrust_broker/policy.py`, `backend/zerotrust_broker/audit.py`, `backend/policies/acme_policy.yaml`, Adaptive Trust scoring, SHA-256 + HMAC-SHA256 + `.head` truncation anchor CLI. |
| **(4) Docs, Threat Model, Diagram, SOC & Video** | `docs/THREAT_MODEL.md`, `docs/TECHNICAL_PROPOSAL.md`, `docs/EVALUATION_REPORT.md`, `docs/submission/*`, `frontend/` React 19 Real-Time SOC Dashboard, `DEMO_VIDEO_SCRIPT.md`. |
