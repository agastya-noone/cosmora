"""Offline unit test suite for COSMORA Phase D1 scientific data pipeline."""

from __future__ import annotations

import json
from pathlib import Path

import httpx
import pytest

from pipeline.adapters.base import AdapterError
from pipeline.adapters.exoplanet_archive import ExoplanetArchiveAdapter
from pipeline.adapters.gaia_archive import GaiaArchiveAdapter
from pipeline.cli import cmd_build, load_curation
from pipeline.config import PipelineConfig
from pipeline.models import (
    CardRecord,
    ClusterConfig,
    ClusterCoords,
    DeckRecord,
    EdgeRecord,
    ImageManifestRecord,
    RegistryEntity,
    SourceRecord,
)
from pipeline.normalization.canonical_ids import is_valid_canonical_id, make_canonical_id, slugify
from pipeline.normalization.entity_resolution import detect_collisions, normalize_name, resolve_entity
from pipeline.normalization.facts import make_fact, merge_fact_with_alternative
from pipeline.normalization.units import parallax_to_distance_pc, parsecs_to_light_years
from pipeline.validation.image_validation import validate_images
from pipeline.validation.provenance_validation import validate_provenance
from pipeline.validation.relationship_validation import validate_relationships
from pipeline.validation.schema_validation import validate_entities


def test_canonical_id_stability() -> None:
    a = make_canonical_id("black hole", "Sagittarius A*")
    b = make_canonical_id("Black Hole", "Sagittarius A*")
    assert a == b == "cosmora:black-hole/sagittarius-a-star"
    assert is_valid_canonical_id(a)
    assert slugify("Hubble–Lemaître Law") == "hubble-lemaitre-law"


def test_alias_normalization_and_external_id_matching() -> None:
    entities = [
        RegistryEntity(
            id="cosmora:black-hole/sagittarius-a-star",
            name="Sagittarius A*",
            deckId="deck-black-holes",
            category="Black Holes",
            rationale="Test",
            aliases=["Sgr A*"],
            externalIds={"simbad": "NAME Sgr A*"},
        ),
        RegistryEntity(
            id="cosmora:galaxy/andromeda",
            name="Andromeda Galaxy",
            deckId="deck-galaxies",
            category="Galaxies",
            rationale="Test",
            aliases=["M31"],
            externalIds={"simbad": "M 31"},
        ),
    ]
    assert normalize_name("  M—31  ") == "m-31"
    r_ext = resolve_entity(entities, "Different Name", {"simbad": "NAME Sgr A*"})
    assert r_ext.status == "matched"
    assert r_ext.entity_id == "cosmora:black-hole/sagittarius-a-star"

    r_alias = resolve_entity(entities, "sgr a*")
    assert r_alias.status == "matched"
    assert r_alias.entity_id == "cosmora:black-hole/sagittarius-a-star"

    r_unmatched = resolve_entity(entities, "Sgr A")
    assert r_unmatched.status == "unmatched"


def test_duplicate_detection() -> None:
    dup_entities = [
        RegistryEntity(
            id="cosmora:star/a",
            name="Star A",
            deckId="deck-stars",
            category="Stars",
            rationale="Test",
            externalIds={"gaia_dr3": "12345"},
        ),
        RegistryEntity(
            id="cosmora:star/a",
            name="Star A Dup",
            deckId="deck-stars",
            category="Stars",
            rationale="Test",
            externalIds={"gaia_dr3": "99999"},
        ),
        RegistryEntity(
            id="cosmora:star/b",
            name="Star B Colliding External",
            deckId="deck-stars",
            category="Stars",
            rationale="Test",
            externalIds={"gaia_dr3": "12345"},
        ),
    ]
    issues = detect_collisions(dup_entities)
    assert any("Duplicate canonical ID" in i for i in issues)
    assert any("External ID collision" in i for i in issues)


def test_unit_normalization_and_parallax_safety() -> None:
    dist, status = parallax_to_distance_pc(10.0, 0.5)
    assert dist == 100.0
    assert status == "derived_simple_inversion"
    assert parsecs_to_light_years(dist) == pytest.approx(326.1564, rel=1e-4)

    assert parallax_to_distance_pc(-1.0)[0] is None
    assert parallax_to_distance_pc(0.0)[0] is None
    assert parallax_to_distance_pc(None)[0] is None
    assert parallax_to_distance_pc(2.0, 1.0)[0] is None  # 50% relative error rejected


def test_provenance_completeness_and_conflicts() -> None:
    f1 = make_fact("radius", 1.0, unit="R_earth", source_id="src-1", original_source_field="ps.pl_rade")
    assert f1.verificationStatus == "needs_review"  # Never auto-verified

    f2 = make_fact("radius", 1.15, unit="R_earth", source_id="src-2", original_source_field="ps.pl_rade")
    merged = merge_fact_with_alternative(f1, f2)
    assert merged.verificationStatus == "disputed"
    assert len(merged.alternatives) == 1

    card = CardRecord(
        id="c1",
        slug="c1",
        title="Test Planet",
        code="EX-1",
        category="Exoplanets",
        deckId="deck-exoplanets",
        description="Desc",
        summary="Sum",
        importance=0.5,
        facts=[make_fact("radius", 1.0, unit="R_earth", source_id="missing-src")],
    )
    issues = validate_provenance([card], [SourceRecord(id="src-1", title="S", publisher="P", url="https://example.org")])
    assert any("missing-src" in i for i in issues)


def test_relationship_validation_rules() -> None:
    card_a = CardRecord(id="a", slug="a", title="A", code="A-1", category="Cat", deckId="d1", description="D", summary="S", importance=0.5)
    card_b = CardRecord(id="b", slug="b", title="B", code="B-1", category="Cat", deckId="d1", description="D", summary="S", importance=0.5)
    src = SourceRecord(id="src-1", title="S", publisher="P", url="https://example.org")

    bad_edges = [
        EdgeRecord(id="e1", source="a", target="b", relationship="part_of", description="D", sourceIds=[], verificationStatus="verified", isIllustrative=True),
        EdgeRecord(id="e2", source="a", target="missing", relationship="part_of", description="D", sourceIds=["src-1"]),
        EdgeRecord(id="e3", source="a", target="a", relationship="part_of", description="D", sourceIds=["src-1"]),
    ]
    issues = validate_relationships(bad_edges, [card_a, card_b], [src])
    assert any("at least one supporting sourceId" in i for i in issues)
    assert any("both illustrative and verified" in i for i in issues)
    assert any("missing target entity" in i for i in issues)
    assert any("Self-loop" in i for i in issues)


def test_artwork_attribution_validation(tmp_path: Path) -> None:
    img_file = tmp_path / "public" / "cosmos" / "missing.webp"
    rec = ImageManifestRecord(
        entityId="cosmora:test/a",
        category="nasa_institutional",
        localPath="public/cosmos/missing.webp",
        originalSourceUrl=None,
        sourceTitle="Missing",
        licenseId="",
        attributionText="",
        width=0,
        height=0,
        verificationStatus="verified",
    )
    issues = validate_images([rec], tmp_path)
    assert any("missing" in i for i in issues)
    assert any("dimensions" in i for i in issues)
    assert any("licenseId" in i for i in issues)
    assert any("originalSourceUrl" in i for i in issues)


def test_invalid_api_response_handling(tmp_path: Path) -> None:
    config = PipelineConfig(repo_root=tmp_path, max_retries=0)
    transport = httpx.MockTransport(lambda request: httpx.Response(200, json={"unexpected": True}))
    with httpx.Client(transport=transport) as client:
        adapter = ExoplanetArchiveAdapter(config, client=client)
        with pytest.raises(AdapterError):
            adapter.fetch_planet("TRAPPIST-1 e", use_cache=False)

    gaia_transport = httpx.MockTransport(lambda request: httpx.Response(200, json={"wrong": 1}))
    with httpx.Client(transport=gaia_transport) as client:
        gaia = GaiaArchiveAdapter(config, client=client)
        with pytest.raises(AdapterError):
            gaia.fetch_source("123456789", use_cache=False)


def test_entity_validation_missing_deck_and_source() -> None:
    deck = DeckRecord(
        id="d1",
        number="01",
        slug="d1",
        title="Deck 1",
        color="#ffffff",
        description="Desc",
        cluster=ClusterConfig(center=ClusterCoords(x=0, y=0, z=0), spread=ClusterCoords(x=5, y=5, z=5)),
    )
    card = CardRecord(id="c1", slug="c1", title="C1", code="C-1", category="Cat", deckId="bad-deck", description="D", summary="S", importance=0.5)
    issues = validate_entities([card], [deck])
    assert any("unknown deckId" in i for i in issues)


def test_idempotent_build_and_schema_compatibility() -> None:
    config = PipelineConfig()
    decks, entities, rels = load_curation(config)
    assert len(decks) == 8
    assert 120 <= len(entities) <= 150
    assert len(rels) == 10

    assert cmd_build(config) == 0
    first_cards = (config.generated_dir / "cards.json").read_text(encoding="utf-8")
    assert cmd_build(config) == 0
    second_cards = (config.generated_dir / "cards.json").read_text(encoding="utf-8")
    assert first_cards == second_cards

    cards_json = json.loads(first_cards)
    manifest_json = json.loads((config.generated_dir / "manifest.json").read_text(encoding="utf-8"))
    assert len(cards_json) == 11
    assert manifest_json["validationStatus"] == "passed"
    assert manifest_json["verifiedEntityCount"] == 0
    assert manifest_json["verifiedRelationshipCount"] == 0
