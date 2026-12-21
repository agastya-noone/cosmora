"""Helpers for constructing field-level provenance FactRecord entries."""

from __future__ import annotations

from typing import Any
from ..models import FactKind, FactRecord, FactVerificationStatus


def make_fact(
    field: str,
    value: Any,
    *,
    source_id: str,
    unit: str | None = None,
    original_source_field: str | None = None,
    reference_id: str | None = None,
    fact_kind: FactKind = "observational_measurement",
    verification_status: FactVerificationStatus | None = None,
    note: str | None = None,
) -> FactRecord:
    """Builds a FactRecord with explicit provenance.

    Never auto-marks a fact as 'verified' merely because an API returned it.
    """
    status: FactVerificationStatus
    if value is None:
        status = "unavailable"
    elif verification_status is not None:
        status = verification_status
    else:
        status = "needs_review"

    return FactRecord(
        field=field,
        value=value,
        unit=unit,
        sourceId=source_id,
        originalSourceField=original_source_field,
        referenceId=reference_id,
        factKind=fact_kind,
        verificationStatus=status,
        note=note,
    )


def merge_fact_with_alternative(existing: FactRecord, candidate: FactRecord) -> FactRecord:
    """Retains conflicting values as alternatives and flags the fact for review."""
    if existing.value == candidate.value and existing.unit == candidate.unit:
        return existing
    if existing.value is None and candidate.value is not None:
        return candidate

    updated = existing.model_copy(deep=True)
    updated.alternatives.append(
        {
            "value": candidate.value,
            "unit": candidate.unit,
            "sourceId": candidate.sourceId,
            "originalSourceField": candidate.originalSourceField,
            "referenceId": candidate.referenceId,
        }
    )
    updated.verificationStatus = "disputed"
    return updated
