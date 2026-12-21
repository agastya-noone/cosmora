"""Relationship validation for both edge records and the curated relationship registry."""

from __future__ import annotations

from ..models import CardRecord, EdgeRecord, SourceRecord


def validate_relationships(
    edges: list[EdgeRecord],
    cards: list[CardRecord],
    sources: list[SourceRecord],
) -> list[str]:
    issues: list[str] = []
    card_ids = {c.id for c in cards}
    source_ids = {s.id for s in sources}
    seen_edge_ids: set[str] = set()
    seen_pairs: set[tuple[str, str, str]] = set()

    for edge in edges:
        if edge.id in seen_edge_ids:
            issues.append(f"Duplicate edge id: {edge.id}")
        seen_edge_ids.add(edge.id)

        if edge.source == edge.target:
            issues.append(f"Self-loop edge detected: {edge.id}")
        if edge.source not in card_ids:
            issues.append(f"Edge {edge.id} missing source entity: {edge.source}")
        if edge.target not in card_ids:
            issues.append(f"Edge {edge.id} missing target entity: {edge.target}")

        pair_key = (edge.source, edge.target, edge.relationship)
        if pair_key in seen_pairs:
            issues.append(f"Duplicate relationship edge: {pair_key}")
        seen_pairs.add(pair_key)

        for sid in edge.sourceIds:
            if sid not in source_ids:
                issues.append(f"Edge {edge.id} references unknown sourceId: {sid}")

        if edge.verificationStatus == "verified" and not edge.sourceIds:
            issues.append(f"Verified edge {edge.id} must have at least one supporting sourceId")
        if edge.verificationStatus == "verified" and edge.isIllustrative:
            issues.append(f"Edge {edge.id} cannot be both illustrative and verified")

    return issues
