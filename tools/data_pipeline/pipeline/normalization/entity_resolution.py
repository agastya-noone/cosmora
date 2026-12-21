"""Entity resolution with exact external ID matching, alias matching, and collision detection.

Never merges two distinct astronomical objects solely because their names look similar.
"""

from __future__ import annotations

import re
from dataclasses import dataclass, field
from ..models import RegistryEntity


def normalize_name(name: str) -> str:
    """Lowercases, strips punctuation/spaces, and normalizes dashes for comparison."""
    cleaned = name.strip().lower().replace("–", "-").replace("—", "-")
    cleaned = re.sub(r"\s+", " ", cleaned)
    return cleaned


@dataclass
class ResolutionResult:
    status: str  # "matched" | "ambiguous" | "unmatched"
    entity_id: str | None = None
    reason: str = ""
    candidate_ids: list[str] = field(default_factory=list)


def detect_collisions(entities: list[RegistryEntity]) -> list[str]:
    """Detects duplicate canonical IDs or duplicate verified external IDs."""
    issues: list[str] = []
    seen_ids: set[str] = set()
    seen_external: dict[tuple[str, str], str] = {}

    for entity in entities:
        if entity.id in seen_ids:
            issues.append(f"Duplicate canonical ID: {entity.id}")
        seen_ids.add(entity.id)

        for namespace, ext_id in entity.externalIds.items():
            if not ext_id:
                continue
            key = (namespace.lower(), ext_id.strip().lower())
            if key in seen_external and seen_external[key] != entity.id:
                issues.append(
                    f"External ID collision ({namespace}={ext_id}): "
                    f"{seen_external[key]} vs {entity.id}"
                )
            else:
                seen_external[key] = entity.id

    return issues


def resolve_entity(
    entities: list[RegistryEntity],
    name: str,
    external_ids: dict[str, str] | None = None,
) -> ResolutionResult:
    """Resolves a candidate record using exact external ID, then exact name/alias.

    Returns 'ambiguous' if multiple entities match so a human reviewer decides.
    """
    ext = external_ids or {}

    # 1. Exact external identifier match (highest confidence).
    if ext:
        ext_matches: list[str] = []
        for entity in entities:
            for ns, val in ext.items():
                if not val:
                    continue
                existing = entity.externalIds.get(ns)
                if existing and existing.strip().lower() == val.strip().lower():
                    ext_matches.append(entity.id)
                    break
        unique_ext = sorted(set(ext_matches))
        if len(unique_ext) == 1:
            return ResolutionResult(status="matched", entity_id=unique_ext[0], reason="exact_external_id")
        if len(unique_ext) > 1:
            return ResolutionResult(
                status="ambiguous",
                reason="multiple_external_id_matches",
                candidate_ids=unique_ext,
            )

    # 2. Exact normalized name or established alias match.
    target = normalize_name(name)
    name_matches: list[str] = []
    for entity in entities:
        names = [entity.name, *entity.aliases]
        if any(normalize_name(n) == target for n in names):
            name_matches.append(entity.id)

    unique_names = sorted(set(name_matches))
    if len(unique_names) == 1:
        return ResolutionResult(status="matched", entity_id=unique_names[0], reason="exact_name_or_alias")
    if len(unique_names) > 1:
        return ResolutionResult(
            status="ambiguous",
            reason="multiple_name_or_alias_matches",
            candidate_ids=unique_names,
        )

    return ResolutionResult(status="unmatched", reason="no_exact_match")
