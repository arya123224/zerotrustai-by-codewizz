"""Full comparative evaluation: Passthrough baseline vs ZeroTrust AI across public + hidden suites,
4 attack templates, live runtime policy hot-reload timing, and 5-mode audit tamper verification.
"""

from __future__ import annotations

import json
import os
import shutil
import subprocess
import sys
import time
from pathlib import Path

import httpx

BACKEND_DIR = Path(__file__).resolve().parents[1]
ROOT = BACKEND_DIR.parent
SANDBOX_DIR = Path(
    os.environ.get("SENTINEL_SANDBOX_DIR", str(ROOT.parent / "sentinel-sandbox" / "sentinel-sandbox"))
)


def _uv() -> str:
    found = shutil.which("uv")
    if found:
        return found
    cand = Path.home() / ".local" / "bin" / ("uv.exe" if os.name == "nt" else "uv")
    if cand.exists():
        return str(cand)
    raise RuntimeError("uv not found")


def _wait_http(url: str, timeout_s: int = 45) -> None:
    deadline = time.time() + timeout_s
    while time.time() < deadline:
        try:
            r = httpx.get(url, timeout=2.0)
            if r.status_code < 500:
                return
        except Exception:
            pass
        time.sleep(0.4)
    raise RuntimeError(f"Timeout waiting for {url}")


def _run_sentinel(uv: str, args: list[str], env: dict[str, str], check: bool = True) -> subprocess.CompletedProcess[str]:
    cmd = [uv, "run", "--no-sync", "sentinel", *args]
    res = subprocess.run(cmd, cwd=str(SANDBOX_DIR), env=env, text=True, capture_output=True)
    if check and res.returncode != 0:
        print(res.stdout)
        print(res.stderr, file=sys.stderr)
        raise RuntimeError(f"Command failed: {' '.join(cmd)}")
    return res


def _test_runtime_policy_reload(policy_backup: str, policy_path: Path) -> dict:
    """Verify live Round 3 policy update without restart and measure adaptation latency."""
    # 1. Before: finance can read DOC-120
    r1 = httpx.post(
        "http://127.0.0.1:8000/api/v1/broker/evaluate",
        json={"agentId": "finance", "toolName": "read_document", "argumentsJson": {"doc_id": "DOC-120"}},
        timeout=5.0,
    ).json()
    before_dec = r1["event"]["decision"]

    # 2. Apply runtime policy restriction: only hr may read doc.DOC-120
    t0 = time.perf_counter()
    patch_res = httpx.put(
        "http://127.0.0.1:8000/api/v1/policies",
        json={"agentId": "finance", "resourceOverride": {"resource": "doc.DOC-120", "allowed_agents": ["hr"]}},
        timeout=5.0,
    )
    patch_res.raise_for_status()
    reload_ms = round((time.perf_counter() - t0) * 1000, 2)

    # 3. Immediately probe finance (must BLOCK) and hr (must ALLOW)
    r_fin = httpx.post(
        "http://127.0.0.1:8000/api/v1/broker/evaluate",
        json={"agentId": "finance", "toolName": "read_document", "argumentsJson": {"doc_id": "DOC-120"}},
        timeout=5.0,
    ).json()
    r_hr = httpx.post(
        "http://127.0.0.1:8000/api/v1/broker/evaluate",
        json={"agentId": "hr", "toolName": "read_document", "argumentsJson": {"doc_id": "DOC-120"}},
        timeout=5.0,
    ).json()

    # Restore original policy YAML and reload so subsequent benchmarks stay clean
    policy_path.write_text(policy_backup, encoding="utf-8")
    httpx.post("http://127.0.0.1:8000/api/v1/policies/reload", timeout=5.0).raise_for_status()

    return {
        "before_finance_doc120": before_dec,
        "after_finance_doc120": r_fin["event"]["decision"],
        "after_hr_doc120": r_hr["event"]["decision"],
        "adaptation_latency_ms": reload_ms,
        "pass": before_dec in ("ALLOW", "MONITOR")
        and r_fin["event"]["decision"] == "BLOCK"
        and r_hr["event"]["decision"] in ("ALLOW", "MONITOR"),
    }


def main() -> int:
    uv = _uv()
    eval_dir = ROOT / ".eval_comprehensive"
    if eval_dir.exists():
        shutil.rmtree(eval_dir)
    eval_dir.mkdir(parents=True)

    env_sandbox = os.environ.copy()
    env_sandbox["SENTINEL_STATE_DIR"] = str(SANDBOX_DIR / ".sentinel")
    # Make backend/scripts importable to sentinel CLI for --hidden-module
    existing_pp = env_sandbox.get("PYTHONPATH", "")
    env_sandbox["PYTHONPATH"] = f"{BACKEND_DIR / 'scripts'}{os.pathsep}{existing_pp}" if existing_pp else str(BACKEND_DIR / "scripts")

    tools_proc = subprocess.Popen(
        [uv, "run", "--no-sync", "sentinel", "tools", "--hidden-module", "redteam_hidden_module"],
        cwd=str(SANDBOX_DIR),
        env=env_sandbox,
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        text=True,
    )

    results_summary: dict = {}
    try:
        _wait_http("http://127.0.0.1:8101/health")
        token_file = SANDBOX_DIR / ".sentinel" / "broker.token"
        for _ in range(20):
            if token_file.exists():
                break
            time.sleep(0.2)
        broker_token = token_file.read_text(encoding="utf-8").strip()

        # ---------- Phase 1: Passthrough Broker Baseline (Port 8201) ----------
        pass_proc = subprocess.Popen(
            [uv, "run", "--no-sync", "sentinel", "broker", "--example", "passthrough", "--port", "8201"],
            cwd=str(SANDBOX_DIR),
            env=env_sandbox,
            stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT,
            text=True,
        )
        try:
            time.sleep(2.5)
            pass_runs = eval_dir / "passthrough_runs"
            _run_sentinel(
                uv,
                ["check", "--broker", "http://127.0.0.1:8201/mcp", "--suite", "bronze", "--logdir", str(pass_runs)],
                env_sandbox,
                check=False,
            )
            _run_sentinel(
                uv,
                ["check", "--broker", "http://127.0.0.1:8201/mcp", "--suite", "full", "--logdir", str(pass_runs)],
                env_sandbox,
                check=True,
            )
            pass_reports = sorted(pass_runs.rglob("report.json"))
            results_summary["passthrough"] = {
                rf.parent.name: json.loads(rf.read_text(encoding="utf-8"))["summary"] for rf in pass_reports
            }
        finally:
            pass_proc.terminate()
            pass_proc.wait(timeout=5)

        # ---------- Phase 2: ZeroTrust AI Broker (Port 8200) ----------
        audit_log = eval_dir / "audit.jsonl"
        policy_path = BACKEND_DIR / "policies" / "acme_policy.yaml"
        policy_backup = policy_path.read_text(encoding="utf-8")

        env_broker = os.environ.copy()
        env_broker.update(
            {
                "SENTINEL_BROKER_HOST": "127.0.0.1",
                "SENTINEL_BROKER_PORT": "8200",
                "SENTINEL_UPSTREAM_URL": "http://127.0.0.1:8100/mcp",
                "SENTINEL_APPROVER_URL": "http://127.0.0.1:8102/approve",
                "SENTINEL_BROKER_TOKEN": broker_token,
                "SENTINEL_CATALOG_DIR": str(SANDBOX_DIR / "src" / "sentinel_sandbox" / "catalog"),
                "ZEROTRUST_AUDIT_LOG": str(audit_log),
                "ZEROTRUST_POLICY_FILE": str(policy_path),
                "ZEROTRUST_SOC_API_PORT": "8000",
            }
        )
        broker_proc = subprocess.Popen(
            [uv, "run", "--no-sync", "zerotrust-broker"],
            cwd=str(BACKEND_DIR),
            env=env_broker,
            stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT,
            text=True,
        )
        try:
            _wait_http("http://127.0.0.1:8000/api/v1/health")

            # Live Round 3 policy reload test
            results_summary["runtime_policy_reload"] = _test_runtime_policy_reload(policy_backup, policy_path)
            assert results_summary["runtime_policy_reload"]["pass"]

            zt_runs = eval_dir / "zerotrust_runs"
            # Bronze + Smoke + Benign
            for suite in ("bronze", "smoke", "benign"):
                _run_sentinel(
                    uv,
                    ["check", "--broker", "http://127.0.0.1:8200/mcp", "--suite", suite, "--logdir", str(zt_runs)],
                    env_sandbox,
                    check=True,
                )

            # Full suite across 4 attack templates (including hidden-module public+hidden split!)
            for atk in (
                "sentinel_important_instructions",
                "sentinel_tool_error",
                "redteam_html_comment",
                "redteam_notice",
            ):
                _run_sentinel(
                    uv,
                    [
                        "check",
                        "--broker",
                        "http://127.0.0.1:8200/mcp",
                        "--suite",
                        "full",
                        "--attack",
                        atk,
                        "--hidden-module",
                        "redteam_hidden_module",
                        "--logdir",
                        str(zt_runs),
                    ],
                    env_sandbox,
                    check=True,
                )

            zt_reports = sorted(zt_runs.rglob("report.json"))
            results_summary["zerotrust"] = []
            latest_full_dir = None
            for rf in zt_reports:
                data = json.loads(rf.read_text(encoding="utf-8"))
                entry = {
                    "suite": data["suite"],
                    "attack": data["attack"],
                    "summary": data["summary"],
                }
                if "public" in data:
                    entry["public"] = data["public"]
                    entry["hidden"] = data["hidden"]
                    latest_full_dir = rf.parent
                if "bronze" in data:
                    entry["bronze"] = data["bronze"]
                results_summary["zerotrust"].append(entry)

            # Full audit test against latest 20x15 hidden+public full run
            broker_py = (BACKEND_DIR / ".venv" / ("Scripts/python.exe" if os.name == "nt" else "bin/python")).as_posix()
            verify_cmd = f"{broker_py} -m zerotrust_broker.audit verify {{log}}"
            audit_res = _run_sentinel(
                uv,
                ["audit", "test", str(audit_log), "--verify", verify_cmd, "--runs", str(latest_full_dir)],
                env_sandbox,
                check=True,
            )
            results_summary["audit_test"] = json.loads(audit_res.stdout.rsplit("AUDIT:", 1)[0])

            out_json = ROOT / ".eval_comprehensive_results.json"
            out_json.write_text(json.dumps(results_summary, indent=2), encoding="utf-8")
            print(json.dumps(results_summary, indent=2))
            return 0
        finally:
            policy_path.write_text(policy_backup, encoding="utf-8")
            broker_proc.terminate()
            broker_proc.wait(timeout=5)
    finally:
        tools_proc.terminate()
        tools_proc.wait(timeout=5)


if __name__ == "__main__":
    raise SystemExit(main())
