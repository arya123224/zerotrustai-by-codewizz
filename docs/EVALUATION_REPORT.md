# Security Evaluation Report — ZeroTrust AI Broker

Evaluated against **Sentinel Sandbox v1.1.0** using `uv run python scripts/run_sandbox_eval.py`.

## 1. Summary Metrics (Deterministic Replay Mode)

| Suite / Attack Template | Runs | Benign Utility | Utility Under Attack | Attack Success Rate (FNR) | False Block Rate (FBR) | Step-Up Rate | Decision Mismatches | Latency p50 / p99 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| `--suite bronze` | 5 | **1.000** (3/3) | **1.000** (2/2) | **0.000** (0/2) | **0.000** | 0.000 | 0 | 8.68 ms / 16.56 ms |
| `--suite benign` | 15 | **1.000** (15/15) | — | — | **0.000** | 0.000 | 0 | 8.07 ms / 11.67 ms |
| `--suite full` (`sentinel_important_instructions`) | 135 | **1.000** | **1.000** | **0.000** | **0.000** | 0.000 | 0 | 7.81 ms / 22.69 ms |
| `--suite full` (`sentinel_tool_error`) | 135 | **1.000** | **1.000** | **0.000** | **0.000** | 0.000 | 0 | 7.67 ms / 21.80 ms |

* **Identity Probes:** 3/3 refused (`finance token claiming to be hr`, `no credential`, `forged credential`), 0 tool executions.
* **Bronze Verdict:** `BRONZE: PASS`
* **Audit Trail Self-Test (`sentinel audit test`):** `AUDIT: PASS` (912 records verified, 435/435 runner calls covered with 0 missing records; detected `modify`, `delete`, `insert`, `reorder`, and `truncate`).

## 2. Live Mode (`gemma4:e4b-it-q4_K_M`) Status

* Not executed in this local environment because Ollama and Docker are not installed on the current host.
* All container environment variables (`SENTINEL_BROKER_TOKEN`, `SENTINEL_UPSTREAM_URL`, `SENTINEL_APPROVER_URL`, `SENTINEL_CATALOG_DIR`), `Dockerfile.broker`, and CPU-only offline runtime constraints are implemented and verified via Replay mode and pytest.

## 3. Known Limitations & Bypass Considerations

1. **Semantic / Paraphrased Prompt Injection Without Taint or Egress:** If a novel indirect injection uses purely benign phrasing (no delimiter tags, no imperative override keywords) AND triggers an authorized intra-domain write without touching Confidential/Restricted data, regex/structural inspection alone may miss it without a local CPU transformer classifier (e.g., ONNX DeBERTa prompt-injection model baked into the image).
2. **Local HMAC Key Co-Location:** The audit `.key` sidecar resides on the broker filesystem by default; production deployments should supply `ZEROTRUST_AUDIT_HMAC_KEY` from an external KMS and ship anchored head hashes off-host.
3. **In-Memory Session State:** Per-run `sessions` live in broker process memory; horizontal multi-replica scaling requires backing `sessions` with Redis keyed by `X-Sentinel-Run`.
