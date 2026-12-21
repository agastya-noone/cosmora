"""Stable canonical ID generation and validation for COSMORA entities."""

from __future__ import annotations

import re
import unicodedata

CANONICAL_ID_PATTERN = re.compile(r"^cosmora:[a-z0-9-]+/[a-z0-9-]+$")


def slugify(value: str) -> str:
    """Normalizes a name into an ASCII lowercase kebab-case slug."""
    normalized = value.replace("–", "-").replace("—", "-")
    normalized = unicodedata.normalize("NFKD", normalized).encode("ascii", "ignore").decode("ascii")
    normalized = normalized.lower().strip()
    normalized = normalized.replace("*", "-star").replace("+", "-plus")
    normalized = re.sub(r"[^a-z0-9]+", "-", normalized)
    return normalized.strip("-")


def make_canonical_id(entity_type: str, name: str) -> str:
    """Builds a deterministic canonical ID of the form cosmora:<type>/<slug>."""
    type_slug = slugify(entity_type)
    name_slug = slugify(name)
    if not type_slug or not name_slug:
        raise ValueError(f"Cannot build canonical ID from type={entity_type!r}, name={name!r}")
    return f"cosmora:{type_slug}/{name_slug}"


def is_valid_canonical_id(canonical_id: str) -> bool:
    return bool(CANONICAL_ID_PATTERN.match(canonical_id))
