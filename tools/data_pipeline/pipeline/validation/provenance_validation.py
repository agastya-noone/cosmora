"""Field-level fact provenance validation."""

from __future__ import annotations

import math
from ..models import CardRecord, SourceRecord
from ..normalization.units import ALLOWED_UNITS


def validate_provenance(cards: list[CardRecord], sources: list[SourceRecord]) -> list[str]:
    issues: list[str] = []
    source_ids = {s.id for s in sources}

    for card in cards:
        for fact in card.facts:
            if fact.sourceId not in source_ids:
                issues.append(
                    f"Fact {card.id}.{fact.field} references unknown sourceId: {fact.sourceId}"
                )
            if fact.unit is not None and fact.unit not in ALLOWED_UNITS:
                issues.append(f"Fact {card.id}.{fact.field} uses unrecognized unit: {fact.unit}")
            if isinstance(fact.value, float) and (math.isnan(fact.value) or math.isinf(fact.value)):
                issues.append(f"Fact {card.id}.{fact.field} has non-finite numeric value")
            if fact.verificationStatus == "verified" and not fact.originalSourceField and not fact.referenceId:
                issues.append(
                    f"Verified fact {card.id}.{fact.field} lacks originalSourceField or referenceId"
                )

    return issues
