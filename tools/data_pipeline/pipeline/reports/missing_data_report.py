"""Missing data and provenance review report."""

from __future__ import annotations

from ..models import CardRecord, EdgeRecord, RegistryEntity


def build_missing_data_report(
    cards: list[CardRecord],
    edges: list[EdgeRecord],
    registry_entities: list[RegistryEntity],
) -> str:
    cards_no_sources = [c.id for c in cards if not c.sourceIds]
    edges_no_sources = [e.id for e in edges if not e.sourceIds]
    edges_illustrative = [e.id for e in edges if e.isIllustrative]
    unverified_candidates = [e.id for e in registry_entities if not e.externalIds]

    lines = [
        "# COSMORA Missing Data & Provenance Report",
        "",
        f"- Active pilot cards without `sourceIds`: **{len(cards_no_sources)}**",
        f"  {', '.join(f'`{cid}`' for cid in cards_no_sources) if cards_no_sources else 'None'}",
        f"- Active edges without `sourceIds`: **{len(edges_no_sources)}**",
        f"  {', '.join(f'`{eid}`' for eid in edges_no_sources) if edges_no_sources else 'None'}",
        f"- Illustrative edges awaiting scientific verification: **{len(edges_illustrative)}**",
        f"- Registry entities without verified external catalogue IDs: **{len(unverified_candidates)}** / {len(registry_entities)}",
        "",
    ]
    return "\n".join(lines)
