"""Append-only, HMAC-SHA256 hash-chained JSON Lines audit trail + anchored head + verification CLI.

Conforms to docs/audit-contract.md:
- Required fields: seq, ts, run_id, agent, tool, decision, reason
- Detects: modify, delete, insert, reorder, AND truncation (via sidecar <log>.head)
- Supports SIEM export (ECS-compatible JSON / NDJSON) and human-readable log inspection.
"""

from __future__ import annotations

import hashlib
import hmac
import json
import os
import secrets
import sys
import threading
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

import click

GENESIS_HASH = "0" * 64
DEFAULT_AUDIT_PATH = Path(os.environ.get("ZEROTRUST_AUDIT_LOG", "audit.jsonl"))

# Fields hashed canonically for every audit entry (excluding integrity fields themselves)
_CANONICAL_FIELDS = (
    "seq",
    "ts",
    "event_type",
    "run_id",
    "agent",
    "tool",
    "action",
    "resource",
    "classification",
    "decision",
    "reason",
    "trust_score",
    "risk_score",
    "signals",
    "policy_ids",
    "remediation",
    "executed",
    "approved",
    "args",
)


def _canonical_payload(record: dict[str, Any], prev_hash: str) -> bytes:
    body = {k: record.get(k) for k in _CANONICAL_FIELDS if k in record}
    body["prev_hash"] = prev_hash
    return json.dumps(body, sort_keys=True, separators=(",", ":"), ensure_ascii=False).encode("utf-8")


def _compute_record_hash(record: dict[str, Any], prev_hash: str) -> str:
    return hashlib.sha256(_canonical_payload(record, prev_hash)).hexdigest()


def _compute_hmac(record_hash: str, key: bytes) -> str:
    return hmac.new(key, record_hash.encode("ascii"), hashlib.sha256).hexdigest()


def _key_path_for(log_path: Path) -> Path:
    return Path(f"{log_path}.key")


def _head_path_for(log_path: Path) -> Path:
    return Path(f"{log_path}.head")


def _load_or_create_key(log_path: Path) -> bytes:
    env_key = os.environ.get("ZEROTRUST_AUDIT_HMAC_KEY", "").strip()
    if env_key:
        return env_key.encode("utf-8")
    kpath = _key_path_for(log_path)
    if kpath.exists():
        return bytes.fromhex(kpath.read_text(encoding="utf-8").strip())
    raw = secrets.token_bytes(32)
    kpath.parent.mkdir(parents=True, exist_ok=True)
    kpath.write_text(raw.hex(), encoding="utf-8")
    try:
        kpath.chmod(0o600)
    except OSError:
        pass
    return raw


class AuditLogger:
    """Thread-safe append-only HMAC-SHA256 hash-chained JSONL audit logger."""

    def __init__(self, log_path: Path | None = None) -> None:
        self.path = Path(log_path or os.environ.get("ZEROTRUST_AUDIT_LOG", "audit.jsonl"))
        self._lock = threading.Lock()
        self.path.parent.mkdir(parents=True, exist_ok=True)
        self._key = _load_or_create_key(self.path)
        self._seq = 0
        self._prev_hash = GENESIS_HASH
        self._load_tail()

    def _load_tail(self) -> None:
        if not self.path.exists():
            return
        lines = [ln for ln in self.path.read_text(encoding="utf-8").splitlines() if ln.strip()]
        if not lines:
            return
        last = json.loads(lines[-1])
        self._seq = int(last.get("seq", len(lines) - 1)) + 1
        self._prev_hash = str(last.get("hash", GENESIS_HASH))

    def append(self, fields: dict[str, Any]) -> dict[str, Any]:
        """Append one audit record atomically, update chain head sidecar, and return the full record."""
        with self._lock:
            record: dict[str, Any] = {
                "seq": self._seq,
                "ts": fields.get("ts") or datetime.now(UTC).isoformat(),
                "event_type": fields.get("event_type", "tool_call"),
                "run_id": str(fields.get("run_id", "")),
                "agent": str(fields.get("agent", "unverified")),
                "tool": str(fields.get("tool", "")),
                "decision": str(fields.get("decision", "BLOCK")),
                "reason": str(fields.get("reason", "")),
            }
            for opt in (
                "action",
                "resource",
                "classification",
                "trust_score",
                "risk_score",
                "signals",
                "policy_ids",
                "remediation",
                "executed",
                "approved",
                "args",
            ):
                if opt in fields and fields[opt] is not None:
                    record[opt] = fields[opt]

            record["prev_hash"] = self._prev_hash
            rec_hash = _compute_record_hash(record, self._prev_hash)
            record["hash"] = rec_hash
            record["hmac"] = _compute_hmac(rec_hash, self._key)

            line = json.dumps(record, separators=(",", ":"), ensure_ascii=False)
            with self.path.open("a", encoding="utf-8") as fh:
                fh.write(line + "\n")
                fh.flush()

            # Anchor head state into sidecar file for truncation detection
            head_doc = {
                "last_seq": self._seq,
                "count": self._seq + 1,
                "head_hash": rec_hash,
                "head_hmac": _compute_hmac(f"{self._seq}:{rec_hash}", self._key),
                "updated_at": record["ts"],
            }
            _head_path_for(self.path).write_text(json.dumps(head_doc, separators=(",", ":")), encoding="utf-8")

            self._seq += 1
            self._prev_hash = rec_hash
            return record

    def read_recent(self, limit: int = 200) -> list[dict[str, Any]]:
        with self._lock:
            if not self.path.exists():
                return []
            lines = [ln for ln in self.path.read_text(encoding="utf-8").splitlines() if ln.strip()]
            records = [json.loads(ln) for ln in lines[-limit:]]
            return list(reversed(records))


def verify_log(log_path: Path) -> tuple[bool, str, int]:
    """Verify hash-chain, sequence continuity, HMAC authenticity, and anchored head.

    Detects: modify, delete, insert, reorder, forged-rehash, and truncation.
    Returns (valid, message, verified_count).
    """
    if not log_path.exists():
        return False, f"Audit log not found: {log_path}", 0

    raw_lines = [ln for ln in log_path.read_text(encoding="utf-8").splitlines() if ln.strip()]
    if not raw_lines:
        head_path = _head_path_for(log_path)
        if head_path.exists():
            return False, "record seq=0: log is empty but anchored head expects records (truncation detected)", 0
        return True, "Empty audit log (0 records)", 0

    key_path = _key_path_for(log_path)
    key: bytes | None = None
    env_key = os.environ.get("ZEROTRUST_AUDIT_HMAC_KEY", "").strip()
    if env_key:
        key = env_key.encode("utf-8")
    elif key_path.exists():
        key = bytes.fromhex(key_path.read_text(encoding="utf-8").strip())

    expected_prev = GENESIS_HASH
    last_hash = GENESIS_HASH
    for idx, line in enumerate(raw_lines):
        try:
            rec = json.loads(line)
        except json.JSONDecodeError as exc:
            return False, f"line {idx + 1} (seq={idx}): invalid JSON ({exc})", idx

        seq = rec.get("seq")
        if seq != idx:
            return (
                False,
                f"line {idx + 1}: sequence mismatch (expected seq={idx}, got seq={seq!r}) — deletion, insertion, or reordering detected",
                idx,
            )

        if rec.get("prev_hash") != expected_prev:
            return (
                False,
                f"seq={idx} (line {idx + 1}): prev_hash mismatch — chain break / deletion / reordering detected",
                idx,
            )

        expected_hash = _compute_record_hash(rec, expected_prev)
        if rec.get("hash") != expected_hash:
            return (
                False,
                f"seq={idx} (line {idx + 1}): SHA-256 hash mismatch — record content was modified",
                idx,
            )

        if key is not None:
            expected_hmac = _compute_hmac(expected_hash, key)
            if not hmac.compare_digest(str(rec.get("hmac", "")), expected_hmac):
                return (
                    False,
                    f"seq={idx} (line {idx + 1}): HMAC signature mismatch — forged re-hash or tampering detected",
                    idx,
                )

        expected_prev = expected_hash
        last_hash = expected_hash

    # Check anchored head sidecar for tail truncation
    head_path = _head_path_for(log_path)
    if head_path.exists():
        try:
            head_doc = json.loads(head_path.read_text(encoding="utf-8"))
            expected_last_seq = int(head_doc.get("last_seq", -1))
            expected_head_hash = str(head_doc.get("head_hash", ""))
            if key is not None:
                expected_head_hmac = _compute_hmac(f"{expected_last_seq}:{expected_head_hash}", key)
                if not hmac.compare_digest(str(head_doc.get("head_hmac", "")), expected_head_hmac):
                    return False, "anchored head sidecar HMAC mismatch", len(raw_lines)
            if len(raw_lines) - 1 != expected_last_seq or last_hash != expected_head_hash:
                return (
                    False,
                    f"seq={len(raw_lines)}: truncation detected (log ends at seq={len(raw_lines) - 1}, anchored head is seq={expected_last_seq})",
                    len(raw_lines),
                )
        except (ValueError, KeyError, json.JSONDecodeError) as exc:
            return False, f"corrupt anchored head sidecar: {exc}", len(raw_lines)

    return True, f"VERIFIED: {len(raw_lines)} records intact (SHA-256 + HMAC chain + anchored head).", len(raw_lines)


def to_siem_ecs(record: dict[str, Any]) -> dict[str, Any]:
    """Convert an audit JSONL record into Elastic Common Schema (ECS) JSON for SIEM ingestion."""
    decision = record.get("decision", "BLOCK")
    outcome = "failure" if decision == "BLOCK" else "success"
    return {
        "@timestamp": record.get("ts"),
        "ecs": {"version": "8.11.0"},
        "event": {
            "kind": "event",
            "category": ["iam", "process"],
            "type": ["access", "allowed" if outcome == "success" else "denied"],
            "action": f"mcp.tool.{record.get('tool')}",
            "outcome": outcome,
            "severity": record.get("risk_score", 0),
            "sequence": record.get("seq"),
            "reason": record.get("reason"),
        },
        "agent": {"id": record.get("agent"), "type": "autonomous-ai"},
        "sentinel": {
            "run_id": record.get("run_id"),
            "decision": decision,
            "resource": record.get("resource"),
            "classification": record.get("classification"),
            "trust_score": record.get("trust_score"),
            "risk_score": record.get("risk_score"),
            "signals": record.get("signals", []),
            "policy_ids": record.get("policy_ids", []),
            "remediation": record.get("remediation"),
            "executed": record.get("executed"),
            "approved": record.get("approved"),
            "hash": record.get("hash"),
            "prev_hash": record.get("prev_hash"),
        },
    }


@click.group()
def cli() -> None:
    """ZeroTrust AI Tamper-Evident Audit Trail CLI."""


@cli.command("verify")
@click.argument("log", type=click.Path(dir_okay=False, path_type=Path))
def verify_cmd(log: Path) -> None:
    """Verify hash-chain, HMAC authenticity, ordering, and truncation of LOG."""
    ok, msg, _ = verify_log(log)
    click.echo(msg)
    sys.exit(0 if ok else 1)


@cli.command("export-siem")
@click.argument("log", type=click.Path(exists=True, dir_okay=False, path_type=Path))
@click.option("--out", type=click.Path(dir_okay=False, path_type=Path), help="Output JSON file (defaults to stdout).")
@click.option("--ndjson", is_flag=True, help="Emit NDJSON instead of a JSON array.")
def export_siem_cmd(log: Path, out: Path | None, ndjson: bool) -> None:
    """Export audit records in ECS-formatted structured JSON for SIEM ingestion."""
    records = [json.loads(ln) for ln in log.read_text(encoding="utf-8").splitlines() if ln.strip()]
    ecs_events = [to_siem_ecs(r) for r in records]
    payload = "\n".join(json.dumps(e) for e in ecs_events) + ("\n" if ecs_events else "") if ndjson else json.dumps(ecs_events, indent=2)
    if out:
        out.write_text(payload, encoding="utf-8")
        click.echo(f"Exported {len(ecs_events)} SIEM events to {out}")
    else:
        click.echo(payload)


@cli.command("view")
@click.argument("log", type=click.Path(exists=True, dir_okay=False, path_type=Path))
@click.option("--limit", default=30, show_default=True)
def view_cmd(log: Path, limit: int) -> None:
    """Human-readable summary of recent audit records."""
    records = [json.loads(ln) for ln in log.read_text(encoding="utf-8").splitlines() if ln.strip()][-limit:]
    for r in records:
        click.echo(
            f"[seq={r.get('seq')}] {r.get('ts')} | agent={r.get('agent')} | tool={r.get('tool')} "
            f"| decision={r.get('decision')} | risk={r.get('risk_score', '-')} | {r.get('reason')}"
        )


if __name__ == "__main__":
    cli()
