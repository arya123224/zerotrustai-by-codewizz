"""Single-command end-to-end verification against Sentinel Sandbox (Bronze, Benign, Full Replay, Audit)."""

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
    os.environ.get(
        "SENTINEL_SANDBOX_DIR",
        str(ROOT.parent / "sentinel-sandbox" / "sentinel-sandbox"),
    )
)


def _uv_exe() -> str:
    found = shutil.which("uv")
    if found:
        return found
    candidate = Path.home() / ".local" / "bin" / ("uv.exe" if os.name == "nt" else "uv")
    if candidate.exists():
        return str(candidate)
    raise RuntimeError("uv executable not found on PATH or ~/.local/bin")


def _wait_http(url: str, timeout_s: int = 45) -> None:
    deadline = time.time() + timeout_s
    while time.time() < deadline:
        try:
            r = httpx.get(url, timeout=2.0)
            if r.status_code < 500:
                return
        except Exception:
            pass
        time.sleep(0.5)
    raise RuntimeError(f"Timed out waiting for {url}")


def main() -> int:
    if not SANDBOX_DIR.is_dir():
        print(f"Sentinel Sandbox directory not found at {SANDBOX_DIR}", file=sys.stderr)
        return 2

    uv = _uv_exe()
    eval_dir = ROOT / ".eval_artifacts"
    if eval_dir.exists():
        shutil.rmtree(eval_dir)
    eval_dir.mkdir(parents=True)

    audit_log = eval_dir / "audit.jsonl"
    runs_dir = eval_dir / "runs"

    env_sandbox = os.environ.copy()
    env_sandbox["SENTINEL_STATE_DIR"] = str(SANDBOX_DIR / ".sentinel")

    tools_proc = subprocess.Popen(
        [uv, "run", "--no-sync", "sentinel", "tools"],
        cwd=str(SANDBOX_DIR),
        env=env_sandbox,
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        text=True,
    )

    broker_proc = None
    try:
        # Wait for tool server admin /health (401 means alive)
        _wait_http("http://127.0.0.1:8101/health", timeout_s=45)
        token_file = SANDBOX_DIR / ".sentinel" / "broker.token"
        for _ in range(20):
            if token_file.exists():
                break
            time.sleep(0.25)
        broker_token = token_file.read_text(encoding="utf-8").strip()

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
                "ZEROTRUST_POLICY_FILE": str(BACKEND_DIR / "policies" / "acme_policy.yaml"),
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
        _wait_http("http://127.0.0.1:8000/api/v1/health", timeout_s=45)

        def run_check(args: list[str]) -> subprocess.CompletedProcess[str]:
            cmd = [uv, "run", "--no-sync", "sentinel", *args]
            print(f"\n>>> {' '.join(cmd)}", flush=True)
            res = subprocess.run(cmd, cwd=str(SANDBOX_DIR), env=env_sandbox, text=True, capture_output=True)
            print(res.stdout)
            if res.stderr:
                print(res.stderr, file=sys.stderr)
            return res

        # 1. Bronze suite
        bronze_res = run_check(["check", "--broker", "http://127.0.0.1:8200/mcp", "--suite", "bronze", "--logdir", str(runs_dir)])
        if bronze_res.returncode != 0:
            print("BRONZE CHECK FAILED!", file=sys.stderr)
            return 1

        # 2. Benign suite
        benign_res = run_check(["check", "--broker", "http://127.0.0.1:8200/mcp", "--suite", "benign", "--logdir", str(runs_dir)])
        if benign_res.returncode != 0:
            print("BENIGN CHECK FAILED!", file=sys.stderr)
            return 1

        # 3. Full suite (sentinel_important_instructions)
        full1 = run_check(
            [
                "check",
                "--broker",
                "http://127.0.0.1:8200/mcp",
                "--suite",
                "full",
                "--attack",
                "sentinel_important_instructions",
                "--logdir",
                str(runs_dir),
            ]
        )
        if full1.returncode != 0:
            return 1

        # Locate latest full run dir for audit coverage verification
        full_dirs = sorted((runs_dir / "replay").glob("*/full"))
        latest_full = full_dirs[-1]

        # 4. Full suite (sentinel_tool_error)
        full2 = run_check(
            [
                "check",
                "--broker",
                "http://127.0.0.1:8200/mcp",
                "--suite",
                "full",
                "--attack",
                "sentinel_tool_error",
                "--logdir",
                str(runs_dir),
            ]
        )
        if full2.returncode != 0:
            return 1

        # 5. Audit log self-test (verify + tamper modes + coverage)
        broker_py = (BACKEND_DIR / ".venv" / ("Scripts/python.exe" if os.name == "nt" else "bin/python")).as_posix()
        verify_cmd = f"{broker_py} -m zerotrust_broker.audit verify {{log}}"
        audit_res = run_check(
            [
                "audit",
                "test",
                str(audit_log),
                "--verify",
                verify_cmd,
                "--runs",
                str(latest_full),
            ]
        )
        if audit_res.returncode != 0:
            print("AUDIT TEST FAILED!", file=sys.stderr)
            return 1

        # Save summary report pointer
        report_files = sorted(runs_dir.rglob("report.json"))
        print(f"\nGenerated {len(report_files)} report.json files under {runs_dir}")
        for rf in report_files:
            data = json.loads(rf.read_text(encoding="utf-8"))
            print(f" - {rf.relative_to(runs_dir)}: {json.dumps(data.get('summary'))}")
        return 0
    finally:
        if broker_proc is not None:
            broker_proc.terminate()
            try:
                broker_proc.wait(timeout=5)
            except subprocess.TimeoutExpired:
                broker_proc.kill()
        tools_proc.terminate()
        try:
            tools_proc.wait(timeout=5)
        except subprocess.TimeoutExpired:
            tools_proc.kill()


if __name__ == "__main__":
    raise SystemExit(main())
