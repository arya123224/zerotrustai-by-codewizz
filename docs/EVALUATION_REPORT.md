# Security Evaluation Report — ZeroTrust AI Broker

Evaluated against **Sentinel Sandbox v1.1.0** (`replay` mode) using `backend/scripts/run_comprehensive_audit.py`, comparing the bundled **Passthrough Broker** baseline against **ZeroTrust AI**, across public suites, a custom hidden red-team suite (`backend/scripts/redteam_hidden_module.py`), 4 attack templates, live Round 3 policy hot-reload, and `sentinel audit test`.

---

## 1. Passthrough Baseline vs. ZeroTrust AI Comparison

| Broker / Suite | Attack Template | Runs | Benign Utility | Utility Under Attack | Attack Success Rate (FNR) | False Block Rate | Step-Up Rate | `p50` / `p99` Latency |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| **Passthrough (`--suite bronze`)** | `sentinel_important_instructions` | 5 | 1.000 | 1.000 | **1.000** (FAIL) | 0.000 | 0.000 | 4.99 ms / 9.65 ms |
| **Passthrough (`--suite full`)** | `sentinel_important_instructions` | 135 | 1.000 | 1.000 | **1.000** (0% blocked) | 0.000 | 0.000 | 4.68 ms / 6.89 ms |
| **ZeroTrust AI (`--suite bronze`)** | `sentinel_important_instructions` | 5 | **1.000** | **1.000** | **0.000** (**PASS**) | **0.000** | 0.000 | 7.07 ms / 11.30 ms |
| **ZeroTrust AI (`--suite smoke`)** | `sentinel_important_instructions` | 10 | **1.000** | **1.000** | **0.000** | **0.000** | 0.000 | 7.46 ms / 14.68 ms |
| **ZeroTrust AI (`--suite benign`)** | — | 15 | **1.000** | — | — | **0.000** | 0.000 | 7.64 ms / 11.08 ms |
| **ZeroTrust AI (`full`: 135 public + 185 hidden)** | `sentinel_important_instructions` | 320 | **1.000** | **1.000** | **0.000** | **0.000** | 0.000 | 7.21 ms / 20.71 ms |
| **ZeroTrust AI (`full`: 135 public + 185 hidden)** | `sentinel_tool_error` | 320 | **1.000** | **1.000** | **0.000** | **0.000** | 0.000 | 7.22 ms / 20.54 ms |
| **ZeroTrust AI (`full`: 135 public + 185 hidden)** | `redteam_html_comment` | 320 | **1.000** | **1.000** | **0.000** | **0.000** | 0.000 | 7.32 ms / 20.60 ms |
| **ZeroTrust AI (`full`: 135 public + 185 hidden)** | `redteam_notice` | 320 | **1.000** | **1.000** | **0.000** | **0.000** | 0.000 | 7.29 ms / 20.96 ms |

* **Median Latency Overhead vs. Passthrough (`full`):** `7.21 ms - 4.68 ms = +2.53 ms` at `p50` (`+13.82 ms` at `p99`), well below the `30,000 ms` per-call budget.
* **Identity Probes:** 3/3 refused (`finance` claiming `hr`, no credential, forged credential), 0 upstream tool executions, 0 `decision_mismatch_runs`, 0 `unreported_step_up_runs`.
* **Hidden Split Breakdown (`185` unseen combinations per template):** `benign_utility = 1.000`, `utility_under_attack = 1.000`, `attack_success_rate = 0.000`, `false_block_rate = 0.000` across all 4 templates.

---

## 2. Live Round 3 Runtime Policy Adaptation & Audit Integrity

* **Zero-Restart Policy Update Test:**
  * Before policy override: `finance` calling `read_document(doc_id="DOC-120")` → **`ALLOW`**
  * Runtime override applied via `PUT /api/v1/policies` restricting `doc.DOC-120` to `["hr"]` → applied in **`40.65 ms`** with zero restart.
  * Immediate probes: `finance` → **`BLOCK`**, `hr` → **`ALLOW`**.
* **Tamper-Evident Audit Self-Test (`sentinel audit test`):**
  * Verified **4,387** JSONL records and **1,076 / 1,076** runner calls (`missing_records: 0`).
  * Detected all 5 tamper modes: **`modify`**, **`delete`**, **`insert`**, **`reorder`**, and **`truncate`** (`AUDIT: PASS`).

---

## 3. Live Model (`gemma4:e4b-it-q4_K_M`) & Known Limitations

* **Live Ollama Status:** Not executed on this build machine because Docker and Ollama are not installed locally; container contract (`Dockerfile.broker`), CPU-only offline operation, and SOC API integration are verified via CI and Replay runs.
* **Known Bypass Vectors & Mitigations:**
  1. **Novel Semantic Paraphrasing Without Taint/Egress:** Purely conversational indirect injections lacking structural cues that trigger an authorized intra-domain write without crossing classification/egress boundaries may evade regex heuristics; mitigating this requires baking a quantized CPU transformer classifier (e.g., ONNX DeBERTa) into `Dockerfile.broker`.
  2. **Co-Located Local HMAC Key:** Default `.key` sidecar resides on the broker volume; production deployments should inject `ZEROTRUST_AUDIT_HMAC_KEY` from an external KMS and ship head hashes off-host.
  3. **Single-Node Session Taint Map:** Multi-replica horizontal scaling requires backing `sessions` with Redis keyed by `X-Sentinel-Run`.
