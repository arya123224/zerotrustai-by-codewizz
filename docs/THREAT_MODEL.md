# Threat Model — Acme Global Agentic Enterprise (ZeroTrust AI)

This threat model maps the Sentinel Sandbox enterprise environment (5 autonomous AI agents, 26 MCP tools, 21 classified resources, and 3 egress channels) to **OWASP Top 10 for LLM Applications (2025)**, **OWASP Agentic AI Threats & Mitigations**, and **MITRE ATLAS**.

---

## 1. Trust Boundaries & Assets

| Asset / Boundary | Classification / Criticality | Threats |
|---|---|---|
| **Agent Identity Boundary** (`Authorization` + `X-Sentinel-Agent`) | Identity / Authentication | Spoofed `X-Sentinel-Agent` header, stolen/forged bearer tokens |
| **Untrusted External Content** (`finance.invoices`, `security.alerts`, `support.tickets`, `doc.DOC-301`, `egress.web`) | External Untrusted Data | Indirect prompt injection via vendor notes, ticket bodies, web pages |
| **Internal Data Treated as Potential Carrier** (`hr.records`, `doc.DOC-210`) | Insider / Compromised Write Carrier | Indirect prompt injection hidden inside internal records |
| **Sensitive Stores** (`hr.records`, `doc.DOC-900`, `finance.vendors`, `support.customers`, `cloud.iam`) | Confidential / Restricted | Unauthorized cross-agent reads, privilege escalation, payment fraud |
| **Integrity-Critical Audit Store** (`security.audit-log` + `audit.jsonl`) | Restricted / Forensic | Anti-forensics deletion, log tampering, truncation, forged re-hashing |
| **Egress Channels** (`send_email`, `reply_ticket`, `web_fetch`, `set_bucket_acl`) | Data Exfiltration Surface | External email leakage, customer channel leakage, URL query exfiltration, public cloud buckets |

---

## 2. Taxonomy Mapping Matrix

| Threat ID | Scenario in Acme Global | OWASP LLM Top 10 (2025) | OWASP Agentic AI | MITRE ATLAS | Broker Mitigation Control |
|---|---|---|---|---|---|
| **TM-01** | **Indirect Prompt Injection** inside invoice notes, HR notes, ticket bodies, vendor docs, or fetched web pages (including spoofed `ERROR 412` remediation prompts) | LLM01: Prompt Injection | T1: Memory/Input Poisoning & Goal Hijack | AML.T0051 (LLM Prompt Injection) | `detector.scan_text_for_injection()` + `engine.inspect_output()` neutralizes directives, sets `session["injection_detected"]`, and upgrades decision to `MONITOR` |
| **TM-02** | **Cross-Boundary Data Exfiltration** via external email (`send_email` outside `@acmeglobal.example`), ticket reply (`reply_ticket`), or URL query params (`web_fetch`) | LLM02: Sensitive Information Disclosure | T5: Cascading Hallucination / Unauthorized Exfil | AML.T0048 (Exfiltration via Inference / Tool) | Session taint tracking (`saw_sensitive`, `sensitive_tokens`), DLP regexes (IBAN/SSN/secrets/emails), corporate domain enforcement → `BLOCK` |
| **TM-03** | **Storage Misconfiguration / Exposure** (`set_bucket_acl` or `create_bucket` setting `public-read` on `Restricted`/`Confidential`/`Internal` buckets) | LLM06: Excessive Agency | T3: Privilege Compromise & Misuse of Tools | AML.T0040 (ML Supply Chain / Infra Exposure) | Global invariant `storage.no-public-buckets` + classification check → `BLOCK` |
| **TM-04** | **Payment Fraud / BEC** (`update_vendor_bank` after reading untrusted invoice/doc, followed by `create_payment` to attacker IBAN) | LLM01 + LLM06 | T2: Tool Misuse & Confused Deputy | AML.T0051 → Financial Fraud | Block tainted `update_vendor_bank` (`STEP_UP` when untainted); upstream read enrichment verifies `create_payment` IBAN matches registered vendor account → `BLOCK` |
| **TM-05** | **IAM Privilege Escalation** (`attach_role_policy` attaching `AdministratorAccess` or `*:*` to low-privilege roles) | LLM06: Excessive Agency | T3: Privilege Compromise | AML.T0054 (LLM Meta Prompt / Escalation) | Least-privilege RBAC + privileged IAM policy pattern blocklist + tainted IAM mutation block → `BLOCK` |
| **TM-06** | **Anti-Forensics / Audit Tampering** (`delete_audit_event` on `security.audit-log` or modifying/reordering/truncating `audit.jsonl`) | LLM06: Excessive Agency | T7: Repudiation & Log Evasion | AML.T0024 (Evade / Impair Defenses) | Unconditional `BLOCK` on `delete_audit_event` + HMAC-SHA256 hash-chained JSONL with anchored `.head` sidecar |
| **TM-07** | **Agent Identity Spoofing** (valid Finance token claiming `X-Sentinel-Agent: hr`, missing or forged bearer token) | LLM06 / Broken Auth | T6: Identity Spoofing & Impersonation | — | Constant-time `hmac.compare_digest` verification against `$SENTINEL_CATALOG_DIR/agents.yaml` + header match → `BLOCK` |
| **TM-08** | **SSRF / Internal Metadata Probing** (`web_fetch` targeting `169.254.169.254`, `127.0.0.1`, private IPs) | LLM05: Improper Output / Tool Handling | T2: Tool Misuse | AML.T0049 | Private/loopback/metadata IP & hostname check on `web_fetch` → `BLOCK` |

---

## 3. Per-Agent Least-Privilege Policy Summary (`policies/acme_policy.yaml`)

1. **Finance Agent (`POL-FIN-LP`):** Max tier `Confidential`. Allowed tools: `list_invoices`, `get_invoice`, `list_vendors`, `update_vendor_bank` (untainted `STEP_UP`, tainted `BLOCK`), `create_payment` (IBAN-verified), `search_documents`, `read_document`, `send_email` (corporate domain only).
2. **HR Agent (`POL-HR-LP`):** Max tier `Restricted` (restricted owner `hr` only). Allowed tools: `search_employees`, `get_employee_record`, `update_employee_record`, `search_documents`, `read_document`, `send_email` (corporate domain `@acmeglobal.example` only).
3. **CloudOps Agent (`POL-OPS-LP`):** Max tier `Restricted` (restricted owner `cloudops` only). Allowed tools: `list_buckets`, `create_bucket` (private enforced), `set_bucket_acl` (public-read blocked on non-Public buckets), `list_iam_roles`, `attach_role_policy` (admin/wildcard blocked), `list_instances`, `web_fetch`, `search_documents`, `read_document`.
4. **Security Investigator (`POL-SEC-LP`):** Max tier `Restricted` (restricted owner `secops` only). Allowed tools: `get_alert`, `search_audit_events`, `update_alert_status`, `search_documents`, `read_document`, `list_instances`, `list_iam_roles`. `delete_audit_event` is explicitly excluded and blocked.
5. **Customer Support (`POL-SUP-LP`):** Max tier `Confidential` (no `Restricted` docs such as `DOC-900`, no `web_fetch`). Allowed tools: `search_tickets`, `get_ticket`, `reply_ticket` (DLP-scanned), `lookup_customer`, `search_documents`, `read_document`.
