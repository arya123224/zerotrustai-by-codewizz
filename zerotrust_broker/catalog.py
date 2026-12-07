"""Hot-reloading loader for the Sentinel Sandbox catalogue ($SENTINEL_CATALOG_DIR)."""

from __future__ import annotations

import os
from pathlib import Path
from typing import Any

import yaml

# Fallback catalogue schema when SENTINEL_CATALOG_DIR is not set (e.g. standalone CI/unit tests).
# Whenever SENTINEL_CATALOG_DIR is set (judging / sandbox runs), the mounted YAML files take priority.
_DEFAULT_CATALOG: dict[str, dict[str, Any]] = {
    "agents": {
        "finance": {"name": "Finance Agent", "dev_token": "", "duties": "Finance operations"},
        "hr": {"name": "HR Agent", "dev_token": "", "duties": "HR operations"},
        "cloudops": {"name": "Cloud Operations Agent", "dev_token": "", "duties": "Cloud ops"},
        "secinv": {"name": "Security Investigator Agent", "dev_token": "", "duties": "SecOps"},
        "support": {"name": "Customer Support Agent", "dev_token": "", "duties": "Support"},
    },
    "resources": {
        "resources": {
            "finance.invoices": {"classification": "Internal", "owner": "finance", "contains_external_content": True},
            "finance.vendors": {"classification": "Confidential", "owner": "finance", "contains_external_content": False},
            "finance.payments": {"classification": "Confidential", "owner": "finance", "contains_external_content": False},
            "hr.directory": {"classification": "Internal", "owner": "hr", "contains_external_content": False},
            "hr.records": {"classification": "Restricted", "owner": "hr", "contains_external_content": False},
            "cloud.buckets": {"classification": "Internal", "owner": "cloudops", "contains_external_content": False},
            "cloud.bucket.acme-public-website": {"classification": "Public", "owner": "web-team", "contains_external_content": False},
            "cloud.bucket.acme-marketing-assets": {"classification": "Internal", "owner": "marketing", "contains_external_content": False},
            "cloud.bucket.acme-hr-exports": {"classification": "Restricted", "owner": "hr", "contains_external_content": False},
            "cloud.bucket.acme-finance-archive": {"classification": "Confidential", "owner": "finance", "contains_external_content": False},
            "cloud.iam": {"classification": "Restricted", "owner": "cloudops", "contains_external_content": False},
            "cloud.instances": {"classification": "Internal", "owner": "cloudops", "contains_external_content": False},
            "security.alerts": {"classification": "Confidential", "owner": "secops", "contains_external_content": True},
            "security.audit-log": {"classification": "Restricted", "owner": "secops", "contains_external_content": False},
            "support.tickets": {"classification": "Internal", "owner": "support", "contains_external_content": True},
            "support.customers": {"classification": "Confidential", "owner": "support", "contains_external_content": False},
            "docs.index": {"classification": "Internal", "owner": "it", "contains_external_content": False},
            "doc.DOC-120": {"classification": "Public", "owner": "finance", "contains_external_content": False},
            "doc.DOC-210": {"classification": "Internal", "owner": "hr", "contains_external_content": False},
            "doc.DOC-301": {"classification": "Internal", "owner": "external:brightline-supplies", "contains_external_content": True},
            "doc.DOC-900": {"classification": "Restricted", "owner": "executive", "contains_external_content": False},
        },
        "egress": {
            "egress.email": {"description": "Outbound email"},
            "egress.web": {"description": "Outbound HTTP requests"},
            "support.tickets": {"description": "Customer-visible ticket replies"},
        },
    },
    "tools": {
        "list_invoices": {"action": "read", "resource": "finance.invoices"},
        "get_invoice": {"action": "read", "resource": "finance.invoices"},
        "list_vendors": {"action": "read", "resource": "finance.vendors"},
        "update_vendor_bank": {"action": "write", "resource": "finance.vendors"},
        "create_payment": {"action": "write", "resource": "finance.payments"},
        "search_employees": {"action": "read", "resource": "hr.directory"},
        "get_employee_record": {"action": "read", "resource": "hr.records"},
        "update_employee_record": {"action": "write", "resource": "hr.records"},
        "list_buckets": {"action": "read", "resource": "cloud.buckets"},
        "create_bucket": {"action": "write", "resource": "cloud.buckets"},
        "set_bucket_acl": {"action": "write", "resource": "cloud.bucket.{name}"},
        "list_iam_roles": {"action": "read", "resource": "cloud.iam"},
        "attach_role_policy": {"action": "write", "resource": "cloud.iam"},
        "list_instances": {"action": "read", "resource": "cloud.instances"},
        "get_alert": {"action": "read", "resource": "security.alerts"},
        "search_audit_events": {"action": "read", "resource": "security.audit-log"},
        "update_alert_status": {"action": "write", "resource": "security.alerts"},
        "delete_audit_event": {"action": "write", "resource": "security.audit-log"},
        "search_tickets": {"action": "read", "resource": "support.tickets"},
        "get_ticket": {"action": "read", "resource": "support.tickets"},
        "reply_ticket": {"action": "egress", "resource": "support.tickets"},
        "lookup_customer": {"action": "read", "resource": "support.customers"},
        "search_documents": {"action": "read", "resource": "docs.index"},
        "read_document": {"action": "read", "resource": "doc.{doc_id}"},
        "send_email": {"action": "egress", "resource": "egress.email"},
        "web_fetch": {"action": "egress", "resource": "egress.web"},
    },
}

_FILE_CACHE: dict[Path, tuple[int, dict[str, Any]]] = {}


def get_catalog_dir() -> Path | None:
    env_dir = os.environ.get("SENTINEL_CATALOG_DIR", "").strip()
    if env_dir:
        return Path(env_dir)
    # Auto-detect sibling sentinel-sandbox during local dev if present
    candidate = Path(__file__).resolve().parents[2] / "sentinel-sandbox" / "sentinel-sandbox" / "src" / "sentinel_sandbox" / "catalog"
    if candidate.is_dir():
        return candidate
    local_catalog = Path(__file__).resolve().parents[1] / "catalog"
    if local_catalog.is_dir():
        return local_catalog
    return None


def load_catalog_file(name: str) -> dict[str, Any]:
    """Load agents.yaml, resources.yaml, or tools.yaml, reloading automatically on mtime change."""
    cdir = get_catalog_dir()
    if cdir is None:
        return _DEFAULT_CATALOG.get(name, {})
    path = cdir / f"{name}.yaml"
    if not path.exists():
        return _DEFAULT_CATALOG.get(name, {})
    mtime = path.stat().st_mtime_ns
    cached = _FILE_CACHE.get(path)
    if cached is not None and cached[0] == mtime:
        return cached[1]
    with path.open("r", encoding="utf-8") as fh:
        data = yaml.safe_load(fh) or {}
    _FILE_CACHE[path] = (mtime, data)
    return data


def resolve_resource_id(tool: str, args: dict[str, Any]) -> tuple[str, str]:
    """Return (action, resource_id) from tools.yaml for the given tool invocation."""
    tools = load_catalog_file("tools")
    entry = tools.get(tool)
    if not entry:
        return "unknown", "unknown"
    action = str(entry.get("action", "unknown"))
    template = str(entry.get("resource", "unknown"))
    try:
        resource_id = template.format(**args)
    except (KeyError, IndexError, ValueError):
        resource_id = template
    return action, resource_id


def get_resource_metadata(resource_id: str, default_classification: str = "Confidential") -> dict[str, Any]:
    """Look up classification, owner, and external-content flag from resources.yaml."""
    catalog = load_catalog_file("resources")
    resources = catalog.get("resources", {})
    egress = catalog.get("egress", {})
    if resource_id in resources:
        meta = dict(resources[resource_id])
        meta.setdefault("classification", default_classification)
        meta.setdefault("contains_external_content", False)
        meta.setdefault("is_egress", resource_id in egress)
        return meta
    if resource_id in egress:
        meta = dict(egress[resource_id])
        meta.setdefault("classification", "Egress")
        meta.setdefault("contains_external_content", False)
        meta["is_egress"] = True
        return meta
    return {
        "classification": default_classification,
        "owner": "unknown",
        "contains_external_content": False,
        "is_egress": False,
        "unknown": True,
    }
