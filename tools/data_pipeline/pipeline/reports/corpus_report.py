"""Corpus allocation and verification summary report."""

from __future__ import annotations

from collections import Counter
from ..models import DatasetManifest, DeckRecord, RegistryEntity, RegistryRelationship


def build_corpus_report(
    decks: list[DeckRecord],
    registry_entities: list[RegistryEntity],
    registry_relationships: list[RegistryRelationship],
    manifest: DatasetManifest,
) -> str:
    deck_counts = Counter(e.deckId for e in registry_entities)
    curation_counts = Counter(e.curationStatus for e in registry_entities)
    verification_counts = Counter(e.verificationStatus for e in registry_entities)
    rel_status = Counter(r.verificationStatus for r in registry_relationships)

    lines = [
        "# COSMORA Corpus Report (Phase D1)",
        "",
        f"- Dataset version: `{manifest.datasetVersion}`",
        f"- Generated at: `{manifest.generatedAt}`",
        f"- Validation status: `{manifest.validationStatus}`",
        f"- Registry candidates: **{len(registry_entities)}** (target 120–150)",
        f"- Curation statuses: approved={curation_counts['approved']}, proposed={curation_counts['proposed']}, rejected={curation_counts['rejected']}",
        f"- Verification statuses: verified={verification_counts['verified']}, needs_review={verification_counts['needs_review']}, unverified={verification_counts['unverified']}",
        f"- Registry relationships: **{len(registry_relationships)}** (verified={rel_status['verified']}, needs_review={rel_status['needs_review']}, unverified={rel_status['unverified']})",
        "",
        "## Eight-Deck Allocation",
        "",
        "| Deck | Title | Candidates |",
        "| --- | --- | ---: |",
    ]
    for deck in decks:
        lines.append(f"| `{deck.number}` | {deck.title} | {deck_counts[deck.id]} |")
    lines.append("")
    return "\n".join(lines)
