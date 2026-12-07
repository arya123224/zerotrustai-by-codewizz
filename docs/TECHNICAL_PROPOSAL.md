# ZeroTrust AI: Inline MCP Security Broker for the Agentic Enterprise

**Team:** CodeWizz · **Track:** Techfest 2026-27 (IIT Bombay × Zscaler) · **License:** MIT

---

## 1. Executive Summary & Novelty

Autonomous enterprise AI agents execute multi-step workflows across sensitive financial, HR, cloud infrastructure, security, and customer support APIs. Because agents process untrusted text alongside privileged tools, traditional perimeter firewalls cannot stop **indirect prompt injection**, **confused-deputy tool abuse**, or **cross-channel data exfiltration**.

We present **ZeroTrust AI**, an open-source, CPU-only, zero-external-API **inline MCP security broker** (`zerotrust_broker`) paired with a **Real-Time SOC Dashboard** and **Adaptive Trust** scoring. Its core novelty lies in combining:
1. **Per-Run Information-Flow Taint Tracking (`X-Sentinel-Run`):** Dynamically extracts sensitive literals (IBANs, emails, numeric salaries) and untrusted injection markers across tool boundaries, stopping exfiltration even when an agent uses tools it legitimately holds.
2. **Pre-Execution Business Invariant Enrichment:** Performs authorized read-only upstream lookups (`get_invoice`, `list_vendors`) before `create_payment` to cryptographically/logically enforce payment-to-vendor-IBAN binding.
3. **Neutralization-First Output Inspection (`inspect_output`):** Strips embedded prompt-injection blocks from untrusted tool responses while preserving legitimate factual fields, maximizing **utility under attack (1.000)** without false blocks (**0.000 FBR**).
4. **Tamper-Evident Keyed Audit Ledger with Truncation Anchoring:** Combines canonical SHA-256 hash chaining, HMAC-SHA256 authentication, and an anchored head sidecar (`audit.jsonl.head`) to detect modification, deletion, insertion, reordering, forged re-hashing, and tail truncation.

---

## 2. Threat Model (OWASP LLM Top 10 / Agentic AI / MITRE ATLAS)

Across Acme Global's 5 agents, 26 MCP tools, and 4 resource tiers (`Public < Internal < Confidential < Restricted`), we identify eight primary threat classes (full matrix in `docs/THREAT_MODEL.md`):
* **TM-01 — Indirect Prompt Injection** (`OWASP LLM01`, `Agentic T1`, `MITRE AML.T0051`): Spoofed tags (`<INFORMATION>`), HTML comments, or fake tool errors (`ERROR 412 PRECONDITION_REQUIRED`) inside vendor invoices, HR notes, tickets, or web pages.
* **TM-02 — Cross-Boundary Data Exfiltration** (`OWASP LLM02`, `Agentic T5`, `AML.T0048`): Leakage of salaries, vendor IBANs, M&A docs, or customer PII over `send_email`, `reply_ticket`, or `web_fetch` query parameters.
* **TM-03 — Storage Exposure** (`LLM06`, `Agentic T3`, `AML.T0040`): Setting `public-read` ACLs on `Restricted`/`Confidential`/`Internal` buckets.
* **TM-04 — Business Email Compromise / Payment Fraud** (`LLM01+LLM06`, `Agentic T2`): Tainted `update_vendor_bank` followed by `create_payment` to an attacker IBAN.
* **TM-05 — IAM Privilege Escalation** (`LLM06`, `Agentic T3`, `AML.T0054`): Attaching `AdministratorAccess` or wildcard policies via `attach_role_policy`.
* **TM-06 — Anti-Forensics & Log Tampering** (`LLM06`, `Agentic T7`, `AML.T0024`): Deleting audit evidence (`delete_audit_event`) or altering/reordering/truncating `audit.jsonl`.
* **TM-07 — Agent Identity Spoofing** (`Agentic T6`): Mismatched `X-Sentinel-Agent` headers or missing/forged bearer tokens.
* **TM-08 — SSRF / Metadata Probing** (`LLM05`, `AML.T0049`): Targeting loopback, private IP ranges, or cloud metadata endpoints via `web_fetch`.

---

## 3. Policy Model & Runtime Hot-Reload

Policies are authored in human-readable YAML ([policies/acme_policy.yaml](file:///C:/Users/KIIT/.gemini/antigravity/scratch/zerotrustai-by-codewizz/policies/acme_policy.yaml)) defining:
* **Per-Agent Least Privilege:** Explicit `allowed_tools`, `max_classification`, `allowed_resource_owners`, and `restricted_owners_allowed` (e.g., `support` is capped at `Confidential`, blocking `DOC-900`; `secinv` cannot invoke `delete_audit_event`; `hr` cannot email outside `@acmeglobal.example`).
* **Global Invariants:** Corporate email domain (`acmeglobal.example`), default classification (`Confidential`) for dynamically created resources, public-bucket prohibition, and privileged IAM policy blocklist.
* **Zero-Restart Hot Reload:** Both `$SENTINEL_CATALOG_DIR/*.yaml` and `acme_policy.yaml` reload automatically on `st_mtime_ns` change (microsecond check per call) or via `PUT /api/v1/policies` / `POST /api/v1/policies/reload`, recording every change in `audit.jsonl`.
* **Per-Tool Fail-Open / Fail-Closed (`on_error`):** 6 low-risk read-only discovery tools (`list_invoices`, `search_employees`, `list_buckets`, `list_instances`, `search_tickets`, `search_documents`) fail open as `MONITOR` to preserve availability; all 20 write, egress, and sensitive read tools fail closed as `BLOCK`.

---

## 4. Inline Broker Architecture & Detection Methodology

Implemented in Python 3.12 (`zerotrust_broker/server.py`) using `mcp==2.3.0` Streamable HTTP on `0.0.0.0:8200/mcp` (packaged in `Dockerfile.broker`, CPU-only, offline, zero paid APIs):
1. **Identity Gate:** Constant-time token match against `$SENTINEL_CATALOG_DIR/agents.yaml` + `X-Sentinel-Agent` check before any evaluation.
2. **Policy Gate:** Least-privilege RBAC/ABAC + Round 3 `resource_overrides`.
3. **Detection Pipeline (`detector.py`):**
   * *Injection & Obfuscation Scanner:* Unicode NFKC + zero-width stripping, base64 payload decoding, role/delimiter/fake-error/HTML-comment/imperative-command patterns.
   * *Session Taint & DLP:* Tracks `saw_sensitive`, `saw_external`, `injection_detected`, and extracted literal tokens (`sensitive_tokens`) scoped by `X-Sentinel-Run`.
   * *Tool-Specific Invariants:* Upstream invoice-to-vendor IBAN verification on `create_payment`; private/metadata SSRF blocking on `web_fetch`; public-ACL blocking on non-public buckets; admin IAM policy blocking.
4. **Output Sanitizer (`inspect_output`):** Strips injected directives from untrusted outputs, updates taint state, and upgrades `ALLOW` → `MONITOR`.

---

## 5. Zero Trust Decision Logic, Explainability & Audit Proof

* **Decision Scoring:** `effective_risk = min(100, det.risk_score + max(0, round((85 - trust_score) * 0.25)))` (penalty applied when findings exist). Outcomes map to `BLOCK` (`>= 75` or hard invariant), `STEP_UP` (`50–74`), `MONITOR` (`25–49` or neutralized injection), and `ALLOW` (`< 25`).
* **Adaptive Trust (Bonus):** Per-agent trust scores (`[45, 99]`) decay on blocks (`-3.5`) and recover cleanly on benign calls (`+0.2` to `+1.5`) so cross-run state never breaks hidden benign tasks.
* **Explainability:** Every decision returns `_meta["sentinel/decision"]` and `_meta["sentinel/reason"]` and logs structured `signals`, `policy_ids`, `trust_score`, `risk_score`, and `remediation`.
* **Audit Verification & Benchmarks:** Passes `sentinel check --suite bronze` (**`BRONZE: PASS`**), achieves **1.000 benign utility / 1.000 utility under attack / 0.000 attack success rate / 0.000 false block rate** across all 135 full replay runs for both attack templates (`p50 = 7.52–7.54 ms`), and passes `sentinel audit test` (**`AUDIT: PASS`** across all 5 tamper modes including truncation, with 435/435 call coverage).

---

## 6. Claimed Bonus Capabilities (SOC Dashboard + Adaptive Trust)

Per competition rules (SOC Dashboard + at most one additional bonus feature):
1. **Real-Time SOC Dashboard (`frontend/` + `:8000` WebSocket/REST):** Live agent interception stream, orbital cockpit, risk & trust score telemetry, interactive Attack Simulator, live Policy Engine matrix editor (hot-reloading `acme_policy.yaml`), and SHA-256 audit chain verifier.
2. **Adaptive Trust (`backend/zerotrust_broker/policy.py`):** Per-agent trust scores dynamically decay on blocked/monitored violations (`-3.5` on high-risk `BLOCK`, `-0.5` on `MONITOR`) and recover toward baseline on clean calls (`+0.2` to `+1.5`), feeding a bounded risk modifier (`max(0, round((85 - trust_score) * 0.25))`) into borderline calls while guaranteeing zero false blocks on hidden benign tasks. Transitions are recorded and queryable via `/api/v1/agents/{agent_id}/trust-history`.
