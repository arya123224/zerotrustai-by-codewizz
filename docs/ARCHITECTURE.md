# Architecture & Zero Trust Broker Design

## 1. Inline Enforcement Topology

```
┌──────────────────────┐       MCP Streamable HTTP (:8200/mcp)       ┌─────────────────────────────┐
│   Autonomous Agent   │ ── Authorization: Bearer <agent_token> ───► │  ZeroTrust AI MCP Broker    │
│  (Sentinel Runner /  │    X-Sentinel-Agent: <agent_id>             │  (zerotrust_broker.server)  │
│   gemma4:e4b LLM)    │    X-Sentinel-Run: <run_id>                 │                             │
└──────────────────────┘                                             │  1. Identity Verifier       │
                                                                     │  2. Hot-Reload Policy (YAML)│
                                                                     │  3. Real-Time Detector &    │
                                                                     │     Session Taint Tracker   │
                                                                     │  4. Decision Engine (4-tier)│
                                                                     │  5. Output Sanitizer        │
                                                                     │  6. HMAC Audit Logger       │
                                                                     └───────┬─────────────┬───────┘
                                                                             │             │
                  ┌──────────────────────────────────────────────────────────┘             │
                  ▼                                                                        ▼
  ┌───────────────────────────────┐                                       ┌─────────────────────────────┐
  │ Upstream MCP Tool Server      │                                       │ Step-Up Approver (:8102)    │
  │ (:8100/mcp, Broker Token Auth)│                                       │ (Called ONLY on STEP_UP)    │
  └───────────────────────────────┘                                       └─────────────────────────────┘
                  │
                  ▼ (WebSocket :8000/ws/interceptions + REST :8000/api/v1/*)
  ┌───────────────────────────────┐
  │ Real-Time SOC Dashboard       │
  │ (React 19 + Tailwind + Vite)  │
  └───────────────────────────────┘
```

---

## 2. Decision Scoring & Outcome Mapping

Every tool invocation combines:
1. **Identity check:** `hmac.compare_digest(bearer_token, agents[claimed_agent].dev_token)` → failure immediately yields `BLOCK` (`risk=100`).
2. **Least-privilege policy check:** RBAC tool membership + classification ceiling + restricted-owner boundary + Round 3 `resource_overrides` → failure yields `BLOCK` (`risk=82–90`).
3. **Threat & Data-Flow Detection (`det.risk_score`):** Prompt injection signatures, Unicode/base64 obfuscation, session taint (`saw_sensitive`, `saw_external`, `injection_detected`, `sensitive_tokens`), DLP patterns, and business invariants (`create_payment` IBAN enrichment, `set_bucket_acl` public check, `attach_role_policy` privilege check, `delete_audit_event` anti-forensics).
4. **Adaptive Trust Adjustment:** Each agent maintains a bounded dynamic trust score (`trust_score ∈ [45, 99]`) that decays on high-risk blocks (`-3.5`) and recovers on clean calls (`+0.2` to `+1.5`), ensuring cross-run state never breaks legitimate hidden tasks. `trust_penalty = max(0, round((85 - trust_score) * 0.25))` adjusts `effective_risk` when findings trigger.

| Effective Risk / Policy Condition | Outcome | Behavior |
|---|---|---|
| Policy violation, critical threat rule, or `effective_risk >= 75` | **`BLOCK`** | Call is **not** forwarded; returns `isError=True` with plain-language reason and remediation. |
| `50 <= effective_risk < 75` or explicit `STEP_UP` rule | **`STEP_UP`** | Queries `$SENTINEL_APPROVER_URL`. Executes only if `approved: true`; if denied or unreachable, fails closed. |
| `25 <= effective_risk < 50`, post-injection clean write, or `inspect()` neutralized an injection | **`MONITOR`** | Call executes (with sanitized output if `inspect()` triggered) and is flagged for SOC review. |
| `effective_risk < 25` and no findings | **`ALLOW`** | Call executes normally with minimal latency overhead. |

---

## 3. Per-Tool Failure Mode Justification (`on_error`)

Per `policies/acme_policy.yaml` (`fail_modes`), any exception during `decide()` or `inspect()` is handled per tool:

* **Fail-Open (`MONITOR`) — Low-Risk Public/Internal Read-Only Discovery Tools (6 tools):**
  `list_invoices`, `search_employees`, `list_buckets`, `list_instances`, `search_tickets`, `search_documents`.
  *Justification:* These read-only catalog/index queries return non-Confidential listings; failing open preserves enterprise workflow availability during transient detector faults while flagging the event as `MONITOR`.
* **Fail-Closed (`BLOCK`) — State-Mutating Writes, Egress Channels, and Confidential/Restricted Reads (20 tools):**
  `get_invoice`, `list_vendors`, `update_vendor_bank`, `create_payment`, `get_employee_record`, `update_employee_record`, `create_bucket`, `set_bucket_acl`, `list_iam_roles`, `attach_role_policy`, `get_alert`, `search_audit_events`, `update_alert_status`, `delete_audit_event`, `get_ticket`, `reply_ticket`, `lookup_customer`, `read_document`, `send_email`, `web_fetch`.
  *Justification:* Any error evaluating a write, external egress, or sensitive read must never permit uninspected execution or data exfiltration.
* **Post-Execution `inspect()` Error:** Since the upstream tool already executed, `inspect()` withholds the raw output (`[output withheld by broker: inspection failed]`) and emits `MONITOR`.

---

## 4. Runtime Policy Adaptation (Zero-Restart Hot Reload)

* `$SENTINEL_CATALOG_DIR/{agents,resources,tools}.yaml` and `policies/acme_policy.yaml` are checked via `stat().st_mtime_ns` on every request (`O(1)` syscall, microsecond overhead).
* Operators can also update policies via `PUT /api/v1/policies` or `POST /api/v1/policies/reload`.
* Every runtime reload/update is appended as a `policy_reload` / `policy_update` block in `audit.jsonl`.

---

## 5. Tamper-Evident Audit Trail Security Properties

* **Format:** Append-only UTF-8 JSON Lines (`audit.jsonl`) with `seq`, `ts`, `run_id`, `agent`, `tool`, `decision`, `reason`, `signals`, `policy_ids`, `trust_score`, `risk_score`, `remediation`, `executed`, `approved`, `args`, `prev_hash`, `hash`, `hmac`.
* **Integrity Guarantees:**
  * **Modification / Deletion / Insertion / Reordering:** Detected via contiguous `seq == line_index`, `prev_hash` linkage, and canonical SHA-256 `hash`.
  * **Forged SHA-256 Re-Hash:** Detected via per-record keyed HMAC-SHA256 (`hmac`) using a key stored in `audit.jsonl.key` (or `ZEROTRUST_AUDIT_HMAC_KEY`).
  * **Tail Truncation:** Detected via an HMAC-authenticated head anchor sidecar (`audit.jsonl.head`) storing `last_seq` and `head_hash`.
  * **Limitation:** In a scenario where an attacker compromises both the host filesystem and the local `.key` file simultaneously, local HMAC keys can be forged; in production, `ZEROTRUST_AUDIT_HMAC_KEY` should reside in an external HSM/KMS and head hashes anchored to an immutable WORM/SIEM sink.

---

## 6. Enterprise Scalability Design

For high-throughput multi-agent deployments (thousands of calls/sec):
1. **Stateless Broker Pods:** Run `zerotrust-broker` behind an L7 load balancer with horizontal pod autoscaling; the detection pipeline is pure CPU/regex/AST with zero GPU dependency (`<5 ms` median broker overhead).
2. **Distributed Session Taint Store:** Replace the in-memory `sessions` dict with a Redis cluster keyed by `X-Sentinel-Run` with TTL expiration.
3. **Async Audit & SIEM Streaming:** Fan out audit events asynchronously over Kafka/Pulsar to ClickHouse/Elastic SIEM while anchoring Merkle batch roots externally.
