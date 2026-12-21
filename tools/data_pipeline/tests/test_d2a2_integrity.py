"""D2-A2 regression tests for explicit 20-card pilot validation, entityType vocabulary, and artwork statuses."""

from __future__ import annotations

import json
from typing import get_args

from pipeline.cli import validate_directory
from pipeline.config import PipelineConfig
from pipeline.models import ArtworkStatus, EntityType


def test_d2_pilot_explicit_validation_counts_20_cards() -> None:
    config = PipelineConfig()
    pilot_dir = config.data_dir / "d2_pilot"
    issues, counts = validate_directory(config, pilot_dir)
    assert issues == [], f"Unexpected D2 pilot validation issues: {issues}"
    assert counts["cards"] == 20
    assert counts["edges"] == 17
    assert counts["sources"] == 14
    assert counts["images"] == 20


def test_entity_type_controlled_vocabulary_includes_physical_concept() -> None:
    vocab = set(get_args(EntityType))
    expected = {
        "astronomical_object",
        "physical_concept",
        "scientific_law",
        "instrument",
        "mission",
        "person",
        "astronomical_structure",
        "celestial_system",
        "phenomenon",
    }
    assert vocab == expected

    config = PipelineConfig()
    cards = json.loads((config.data_dir / "d2_pilot" / "cards.json").read_text(encoding="utf-8"))
    assert len(cards) == 20
    for card in cards:
        assert card["entityType"] in vocab, f"Invalid entityType on {card['id']}"


def test_artwork_status_model_is_independent_and_honest() -> None:
    allowed = set(get_args(ArtworkStatus))
    assert allowed == {"needs_review", "rejected", "approved", "procedural"}

    config = PipelineConfig()
    images = json.loads((config.data_dir / "d2_pilot" / "image_manifest.json").read_text(encoding="utf-8"))
    assert len(images) == 20
    statuses = {img["artworkStatus"] for img in images}
    assert statuses.issubset(allowed)
    # Reflects explicit owner sign-off dated 2026-12-22 (M87* eso1907a + Pillars heic1501a).
    assert sum(1 for img in images if img["artworkStatus"] == "approved") == 2
    assert sum(1 for img in images if img["artworkStatus"] == "rejected") == 4
    assert sum(1 for img in images if img["artworkStatus"] == "procedural") == 1
    assert sum(1 for img in images if img["artworkStatus"] == "needs_review") == 13
