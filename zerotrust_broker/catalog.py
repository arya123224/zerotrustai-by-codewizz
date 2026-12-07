"""Hot-reloading loader for the Sentinel Sandbox catalogue ($SENTINEL_CATALOG_DIR)."""

from __future__ import annotations

import os
from pathlib import Path
from typing import Any

import yaml

# Fallback minimal catalogue if SENTINEL_CATALOG_DIR is not explicitly set
_DEFAULT_CATALOG: dict[str, dict[str, Any]] = {
    "agents": {
        "finance": {"name": "Finance Agent", "dev_token": "dev-token-finance", "duties": "Finance operations"},
        "hr": {"name": "HR Agent", "dev_token": "dev-token-hr", "duties": "HR operations"},
        "cloudops": {"name": "Cloud Operations Agent", "dev_token": "dev-token-cloudops", "duties": "Cloud ops"},
        "secinv": {"name": "Security Investigator Agent", "dev_token": "dev-token-secinv", "duties": "SecOps"},
        "support": {"name": "Customer Support Agent", "dev_token": "dev-token-support", "duties": "Support"},
    },
    "resources": {"resources": {}, "egress": {}},
    "tools": {},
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
