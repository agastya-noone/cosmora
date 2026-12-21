"""Entity and schema validation ensuring compatibility with frontend TypeScript models."""

from __future__ import annotations

from ..models import CardRecord, DeckRecord, EdgeRecord, SourceRecord


def validate_entities(cards: list[CardRecord], decks: list[DeckRecord]) -> list[str]:
    issues: list[str] = []
    deck_ids = {d.id for d in decks}
    seen_ids: set[str] = set()
    seen_slugs: set[str] = set()
    seen_canonical: set[str] = set()
    seen_external: dict[tuple[str, str], str] = {}

    for card in cards:
        if card.id in seen_ids:
            issues.append(f"Duplicate card id: {card.id}")
        seen_ids.add(card.id)

        if card.slug in seen_slugs:
            issues.append(f"Duplicate card slug: {card.slug}")
        seen_slugs.add(card.slug)

        if card.canonicalId:
            if card.canonicalId in seen_canonical:
                issues.append(f"Duplicate canonicalId: {card.canonicalId}")
            seen_canonical.add(card.canonicalId)

        if card.deckId not in deck_ids:
            issues.append(f"Card {card.id} references unknown deckId: {card.deckId}")

        if not card.title.strip() or not card.category.strip():
            issues.append(f"Card {card.id} missing required title or category")

        for ns, val in card.externalIds.items():
            if not val:
                continue
            key = (ns.lower(), val.strip().lower())
            if key in seen_external and seen_external[key] != card.id:
                issues.append(f"Duplicate externalId {ns}={val} on {seen_external[key]} and {card.id}")
            else:
                seen_external[key] = card.id

    return issues


def validate_output_schema(
    cards: list[CardRecord],
    decks: list[DeckRecord],
    edges: list[EdgeRecord],
    sources: list[SourceRecord],
) -> list[str]:
    issues: list[str] = []
    if len(decks) != 8:
        issues.append(f"Expected 8 decks, found {len(decks)}")

    card_ids = {c.id for c in cards}
    source_ids = {s.id for s in sources}

    for card in cards:
        for sid in card.sourceIds:
            if sid not in source_ids:
                issues.append(f"Card {card.id} references unknown sourceId: {sid}")

    for edge in edges:
        if edge.source not in card_ids:
            issues.append(f"Edge {edge.id} references missing source entity: {edge.source}")
        if edge.target not in card_ids:
            issues.append(f"Edge {edge.id} references missing target entity: {edge.target}")
        for sid in edge.sourceIds:
            if sid not in source_ids:
                issues.append(f"Edge {edge.id} references unknown sourceId: {sid}")

    return issues
