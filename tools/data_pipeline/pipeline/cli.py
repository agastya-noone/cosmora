"""Command-line entrypoint for the COSMORA Phase D1 scientific data pipeline.

Usage (from tools/data_pipeline/):
    python -m pipeline.cli audit
    python -m pipeline.cli candidates
    python -m pipeline.cli fetch --pilot
    python -m pipeline.cli normalize
    python -m pipeline.cli validate
    python -m pipeline.cli report
    python -m pipeline.cli build
"""

from __future__ import annotations

import argparse
import json
import struct
import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import yaml

from .adapters.base import AdapterError
from .adapters.nasa_images import NasaImagesAdapter
from .adapters.simbad import SimbadAdapter
from .config import PipelineConfig
from .models import (
    CardRecord,
    DatasetManifest,
    DeckRecord,
    EdgeRecord,
    ImageManifestRecord,
    RegistryEntity,
    RegistryRelationship,
    SourceRecord,
)
from .normalization.entity_resolution import detect_collisions
from .normalization.facts import make_fact
from .reports.attribution_report import build_attribution_report
from .reports.corpus_report import build_corpus_report
from .reports.missing_data_report import build_missing_data_report
from .validation.image_validation import validate_images
from .validation.provenance_validation import validate_provenance
from .validation.relationship_validation import validate_relationships
from .validation.schema_validation import validate_entities, validate_output_schema

# Pilot metadata matching the existing 11 approved landing-page entities.
PILOT_CARDS_META: list[dict[str, Any]] = [
    {
        "id": "ent-sgr-a",
        "canonicalId": "cosmora:black-hole/sagittarius-a-star",
        "slug": "sagittarius-a-star",
        "title": "Sagittarius A*",
        "code": "BH–001",
        "category": "Black Holes",
        "deckId": "deck-black-holes",
        "summary": "The black hole at our galactic centre.",
        "description": "At the heart of the Milky Way lies a black hole roughly four million times the mass of the Sun. In 2022, the Event Horizon Telescope released the first image of the bright material surrounding its shadow.",
        "importance": 1.0,
        "image": "black-hole",
        "sourceIds": ["src-eht"],
    },
    {
        "id": "ent-trappist-1",
        "canonicalId": "cosmora:exoplanet-system/trappist-1",
        "slug": "trappist-1",
        "title": "TRAPPIST-1",
        "code": "EX–014",
        "category": "Exoplanets",
        "deckId": "deck-exoplanets",
        "summary": "Seven worlds around one star.",
        "description": "Seven known rocky planets circle this small, cool red dwarf about 40 light-years away. Astronomers detected them by measuring tiny dips in starlight as the planets passed in front of the star.",
        "importance": 0.82,
        "image": "trappist",
        "sourceIds": ["src-nasa-trappist"],
    },
    {
        "id": "ent-voyager-1",
        "canonicalId": "cosmora:mission/voyager-1",
        "slug": "voyager-1",
        "title": "Voyager 1",
        "code": "MS–007",
        "category": "Exploration",
        "deckId": "deck-missions",
        "summary": "Humanity’s distant messenger.",
        "description": "Launched in 1977, Voyager 1 flew past Jupiter and Saturn before crossing into interstellar space in 2012. Its Golden Record carries sounds and images from Earth.",
        "importance": 0.9,
        "image": "voyager",
        "sourceIds": ["src-nasa-voyager"],
    },
    {
        "id": "ent-pillars",
        "canonicalId": "cosmora:nebula/pillars-of-creation",
        "slug": "pillars-of-creation",
        "title": "The Pillars of Creation",
        "code": "NB–003",
        "category": "Galaxies & Nebulae",
        "deckId": "deck-galaxies",
        "summary": "Where stars are born.",
        "description": "These towers of gas and dust in the Eagle Nebula are stellar nurseries. Infrared observations reveal young stars that visible light cannot easily see through the dust.",
        "importance": 0.86,
        "image": "pillars",
        "sourceIds": ["src-esa-pillars"],
    },
    {
        "id": "ent-neutron-stars",
        "canonicalId": "cosmora:star/neutron-stars",
        "slug": "neutron-stars",
        "title": "Neutron Stars",
        "code": "ST–021",
        "category": "Stellar Evolution",
        "deckId": "deck-stars",
        "summary": "Matter at its most extreme.",
        "description": "When certain massive stars collapse, they leave behind a city-sized remnant with more mass than the Sun. Some sweep beams across Earth and appear to pulse.",
        "importance": 0.85,
        "image": "neutron",
        "sourceIds": ["src-ligo-gw"],
    },
    {
        "id": "ent-eht",
        "canonicalId": "cosmora:mission/event-horizon-telescope",
        "slug": "event-horizon-telescope",
        "title": "Event Horizon Telescope",
        "code": "OB–002",
        "category": "Observatories",
        "deckId": "deck-missions",
        "summary": "An Earth-sized eye on the sky.",
        "description": "The Event Horizon Telescope links radio observatories across the world. Combining their measurements makes it possible to resolve structures that no single dish could see.",
        "importance": 0.88,
        "image": "telescope",
        "sourceIds": ["src-eht"],
    },
    {
        "id": "ent-general-relativity",
        "canonicalId": "cosmora:law/general-relativity",
        "slug": "general-relativity",
        "title": "General Relativity",
        "code": "PH–001",
        "category": "Laws of Nature",
        "deckId": "deck-physics",
        "summary": "Gravity as the curvature of spacetime.",
        "description": "Matter and energy curve spacetime, and that curvature governs how objects and light move. The theory predicts black holes, gravitational waves, and the bending of light.",
        "importance": 0.96,
        "image": "relativity",
        "sourceIds": ["src-eht", "src-ligo-gw"],
    },
    {
        "id": "ent-einstein",
        "canonicalId": "cosmora:physicist/albert-einstein",
        "slug": "albert-einstein",
        "title": "Albert Einstein",
        "code": "PH–002",
        "category": "Physicists",
        "deckId": "deck-physics",
        "summary": "The physicist who reshaped gravity.",
        "description": "Einstein published his field equations for general relativity in 1915, changing how physicists understand space, time, and gravity.",
        "importance": 0.92,
        "image": "einstein",
        "sourceIds": [],
    },
    {
        "id": "ent-saturn",
        "canonicalId": "cosmora:planet/saturn",
        "slug": "saturn",
        "title": "Saturn",
        "code": "PS–006",
        "category": "Planetary Systems",
        "deckId": "deck-moons",
        "summary": "The jewel of the outer Solar System.",
        "description": "Saturn’s rings are made mainly of countless pieces of water ice. Voyager 1 passed the planet in 1980, returning close views of the rings and the moon Titan.",
        "importance": 0.8,
        "image": "saturn",
        "sourceIds": ["src-nasa-voyager"],
    },
    {
        "id": "ent-grav-waves",
        "canonicalId": "cosmora:phenomenon/gravitational-waves",
        "slug": "gravitational-waves",
        "title": "Gravitational Waves",
        "code": "CP–005",
        "category": "Cosmic Phenomena",
        "deckId": "deck-phenomena",
        "summary": "Ripples traveling through spacetime.",
        "description": "Compact objects such as black holes and neutron stars can produce detectable gravitational waves as they spiral together. These signals reveal events that may be difficult to observe with light alone.",
        "importance": 0.88,
        "image": "nebula",
        "sourceIds": ["src-ligo-gw"],
    },
    {
        "id": "ent-milky-way",
        "canonicalId": "cosmora:galaxy/the-milky-way",
        "slug": "the-milky-way",
        "title": "The Milky Way",
        "code": "GX–001",
        "category": "Galaxies",
        "deckId": "deck-galaxies",
        "summary": "Our home among the galaxies.",
        "description": "Our Sun orbits within the disk of a barred spiral galaxy. The Solar System lies far from its crowded centre, in a region called the Orion Spur.",
        "importance": 0.98,
        "image": "galaxy",
        "sourceIds": ["src-eht"],
    },
]

PILOT_SOURCES: list[SourceRecord] = [
    SourceRecord(
        id="src-eht",
        title="Event Horizon Telescope",
        publisher="Event Horizon Telescope Collaboration",
        url="https://eventhorizontelescope.org/",
        sourceType="observatory",
    ),
    SourceRecord(
        id="src-nasa-trappist",
        title="TRAPPIST-1",
        publisher="NASA Science",
        url="https://science.nasa.gov/exoplanets/trappist1/",
        sourceType="agency",
    ),
    SourceRecord(
        id="src-nasa-voyager",
        title="Voyager Mission",
        publisher="NASA Science",
        url="https://science.nasa.gov/mission/voyager/",
        sourceType="agency",
    ),
    SourceRecord(
        id="src-esa-pillars",
        title="Pillars of Creation (heic1501a)",
        publisher="ESA / Hubble",
        url="https://esahubble.org/images/heic1501a/",
        sourceType="observatory",
    ),
    SourceRecord(
        id="src-ligo-gw",
        title="What are Gravitational Waves?",
        publisher="LIGO Caltech",
        url="https://www.ligo.caltech.edu/page/what-are-gw",
        sourceType="observatory",
    ),
    SourceRecord(
        id="src-cosmora-editorial",
        title="COSMORA Editorial Copy (Prototype)",
        publisher="COSMORA",
        url="https://localhost/",
        sourceType="editorial",
        license="internal-prototype",
        attribution="COSMORA approved landing-page editorial copy",
    ),
]


def read_webp_dimensions(path: Path) -> tuple[int, int]:
    """Reads width and height from a WebP container header without external libraries."""
    data = path.read_bytes()
    if len(data) < 30 or data[0:4] != b"RIFF" or data[8:12] != b"WEBP":
        return (0, 0)
    chunk_type = data[12:16]
    if chunk_type == b"VP8X" and len(data) >= 30:
        w = 1 + int.from_bytes(data[24:27], "little")
        h = 1 + int.from_bytes(data[27:30], "little")
        return (w, h)
    if chunk_type == b"VP8L" and len(data) >= 25:
        bits = struct.unpack_from("<I", data, 21)[0]
        w = (bits & 0x3FFF) + 1
        h = ((bits >> 14) & 0x3FFF) + 1
        return (w, h)
    if chunk_type == b"VP8 " and len(data) >= 30:
        w = struct.unpack_from("<H", data, 26)[0] & 0x3FFF
        h = struct.unpack_from("<H", data, 28)[0] & 0x3FFF
        return (w, h)
    return (0, 0)


def load_yaml(path: Path) -> dict[str, Any]:
    return yaml.safe_load(path.read_text(encoding="utf-8")) or {}


def load_curation(config: PipelineConfig) -> tuple[list[DeckRecord], list[RegistryEntity], list[RegistryRelationship]]:
    deck_data = load_yaml(config.curation_dir / "deck_plan.yaml")
    entity_data = load_yaml(config.curation_dir / "entity_registry.yaml")
    rel_data = load_yaml(config.curation_dir / "relationship_registry.yaml")

    decks = [DeckRecord(**d) for d in deck_data.get("decks", [])]
    entities = [RegistryEntity(**e) for e in entity_data.get("entities", [])]
    rels = [RegistryRelationship(**r) for r in rel_data.get("relationships", [])]
    return decks, entities, rels


def build_pilot_records(
    config: PipelineConfig,
    decks: list[DeckRecord],
    registry_entities: list[RegistryEntity],
    registry_rels: list[RegistryRelationship],
) -> tuple[list[CardRecord], list[EdgeRecord], list[SourceRecord], list[ImageManifestRecord]]:
    reg_by_id = {e.id: e for e in registry_entities}
    cards: list[CardRecord] = []
    images: list[ImageManifestRecord] = []

    for meta in PILOT_CARDS_META:
        reg = reg_by_id.get(meta["canonicalId"])
        facts = [
            make_fact(
                "summary",
                meta["summary"],
                source_id="src-cosmora-editorial",
                original_source_field="App.tsx.entities.summary",
                fact_kind="editorial_description",
                verification_status="needs_review",
            )
        ]
        cards.append(
            CardRecord(
                id=meta["id"],
                canonicalId=meta["canonicalId"],
                slug=meta["slug"],
                title=meta["title"],
                code=meta["code"],
                category=meta["category"],
                deckId=meta["deckId"],
                description=meta["description"],
                summary=meta["summary"],
                importance=meta["importance"],
                image=meta["image"],
                sourceIds=list(meta["sourceIds"]),
                externalIds=dict(reg.externalIds) if reg else {},
                facts=facts,
                curationStatus=reg.curationStatus if reg else "approved",
                verificationStatus=reg.verificationStatus if reg else "needs_review",
            )
        )

        img_name = meta.get("image")
        if img_name:
            rel_path = f"public/cosmos/{img_name}.webp"
            full_path = config.repo_root / rel_path
            w, h = read_webp_dimensions(full_path) if full_path.exists() else (0, 0)
            images.append(
                ImageManifestRecord(
                    entityId=meta["canonicalId"],
                    category="procedural_emblem",
                    localPath=rel_path,
                    originalSourceUrl=None,
                    sourceTitle=f"COSMORA local illustration ({img_name}.webp)",
                    creator=None,
                    copyrightHolder=None,
                    licenseId="review-required",
                    licenseUrl=None,
                    attributionText="COSMORA local illustration asset — license/origin confirmation pending in review_queue.yaml",
                    retrievedAt=None,
                    width=w,
                    height=h,
                    verificationStatus="needs_review",
                )
            )

    edges: list[EdgeRecord] = []
    for rel in registry_rels:
        if not rel.legacySourceId or not rel.legacyTargetId:
            continue
        edges.append(
            EdgeRecord(
                id=rel.id,
                source=rel.legacySourceId,
                target=rel.legacyTargetId,
                canonicalSourceId=rel.sourceId,
                canonicalTargetId=rel.targetId,
                relationship=rel.relationshipType,
                description=rel.explanation,
                sourceIds=list(rel.supportingSourceIds),
                isIllustrative=rel.isIllustrative,
                evidenceType=rel.evidenceType,
                verificationStatus=rel.verificationStatus,
            )
        )

    return cards, edges, list(PILOT_SOURCES), images


def run_all_validations(
    config: PipelineConfig,
    decks: list[DeckRecord],
    registry_entities: list[RegistryEntity],
    cards: list[CardRecord],
    edges: list[EdgeRecord],
    sources: list[SourceRecord],
    images: list[ImageManifestRecord],
) -> list[str]:
    issues: list[str] = []
    issues.extend(detect_collisions(registry_entities))
    issues.extend(validate_entities(cards, decks))
    issues.extend(validate_output_schema(cards, decks, edges, sources))
    issues.extend(validate_provenance(cards, sources))
    issues.extend(validate_relationships(edges, cards, sources))
    issues.extend(validate_images(images, config.repo_root))
    return issues


def make_manifest(
    config: PipelineConfig,
    cards: list[CardRecord],
    edges: list[EdgeRecord],
    images: list[ImageManifestRecord],
    validation_ok: bool,
) -> DatasetManifest:
    now = datetime.now(timezone.utc).isoformat()
    verified_entities = sum(1 for c in cards if c.verificationStatus == "verified")
    verified_edges = sum(1 for e in edges if e.verificationStatus == "verified")
    return DatasetManifest(
        datasetVersion=config.dataset_version,
        generatedAt=now,
        isPrototype=True,
        sourceSnapshotDates={
            "gaiaRelease": config.endpoints.gaia_release,
            "generatedDate": now[:10],
        },
        entityCount=len(cards),
        verifiedEntityCount=verified_entities,
        unverifiedEntityCount=len(cards) - verified_entities,
        relationshipCount=len(edges),
        verifiedRelationshipCount=verified_edges,
        pendingRelationshipCount=len(edges) - verified_edges,
        artworkCount=len(images),
        validationStatus="passed" if validation_ok else "failed",
        notes=[
            "Phase D1 validated pilot snapshot preserving all 11 approved landing-page entities and 10 illustrative connections.",
            "121 additional candidate entities remain in data/curation/entity_registry.yaml awaiting curation approval and Phase D2 enrichment.",
        ],
    )


def write_json(path: Path, data: Any) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


def cmd_audit(config: PipelineConfig) -> int:
    decks, entities, rels = load_curation(config)
    collisions = detect_collisions(entities)
    approved = sum(1 for e in entities if e.curationStatus == "approved")
    proposed = sum(1 for e in entities if e.curationStatus == "proposed")
    print(f"COSMORA Pipeline Audit — {config.dataset_version}")
    print(f"  Decks: {len(decks)}")
    print(f"  Registry entities: {len(entities)} (approved={approved}, proposed={proposed})")
    print(f"  Registry relationships: {len(rels)}")
    print(f"  Identity collisions: {len(collisions)}")
    for c in collisions:
        print(f"    [FAIL] {c}")
    return 1 if collisions else 0


def cmd_candidates(config: PipelineConfig) -> int:
    decks, entities, rels = load_curation(config)
    cards, edges, _, images = build_pilot_records(config, decks, entities, rels)
    manifest = make_manifest(config, cards, edges, images, True)
    report_path = config.reports_dir / "candidates_review.md"
    report_path.parent.mkdir(parents=True, exist_ok=True)
    report_path.write_text(build_corpus_report(decks, entities, rels, manifest), encoding="utf-8")
    print(f"Wrote candidate review report to {report_path}")
    return 0


def cmd_fetch(config: PipelineConfig, pilot: bool) -> int:
    if not pilot:
        print("Phase D1 supports --pilot enrichment only. Use Phase D2 for full corpus ingestion.")
        return 0
    simbad = SimbadAdapter(config)
    nasa = NasaImagesAdapter(config)
    targets = ["Sagittarius A*", "TRAPPIST-1", "M42"]
    for name in targets:
        try:
            row = simbad.fetch_object(name)
            print(f"[SIMBAD] {name}: {'found' if row else 'no exact match'}")
        except AdapterError as exc:
            print(f"[SIMBAD] {name}: skipped ({exc})")
    try:
        items = nasa.search_images("Pillars of Creation", page_size=2)
        print(f"[NASA Images] Pillars of Creation: {len(items)} item(s) cached")
    except AdapterError as exc:
        print(f"[NASA Images] skipped ({exc})")
    return 0


def validate_directory(config: PipelineConfig, target_dir: Path) -> tuple[list[str], dict[str, int]]:
    """Validates an isolated snapshot directory (e.g. data/d2_pilot) explicitly."""
    decks, entities, _ = load_curation(config)
    cards = [CardRecord(**c) for c in json.loads((target_dir / "cards.json").read_text(encoding="utf-8"))]
    edges = [EdgeRecord(**e) for e in json.loads((target_dir / "edges.json").read_text(encoding="utf-8"))]
    sources = [SourceRecord(**s) for s in json.loads((target_dir / "sources.json").read_text(encoding="utf-8"))]
    images = [ImageManifestRecord(**i) for i in json.loads((target_dir / "image_manifest.json").read_text(encoding="utf-8"))]

    issues: list[str] = []
    issues.extend(validate_entities(cards, decks))
    issues.extend(validate_output_schema(cards, decks, edges, sources))
    issues.extend(validate_provenance(cards, sources))
    issues.extend(validate_relationships(edges, cards, sources))
    # For procedural records without a local file yet, skip file-existence check only if procedural.
    file_images = [i for i in images if i.artworkStatus != "procedural"]
    issues.extend(validate_images(file_images, config.repo_root))

    counts = {
        "decks": len(decks),
        "cards": len(cards),
        "edges": len(edges),
        "sources": len(sources),
        "images": len(images),
    }
    return issues, counts


def cmd_validate(config: PipelineConfig, target_dir: Path | None = None) -> int:
    if target_dir is not None:
        resolved = target_dir if target_dir.is_absolute() else (config.repo_root / target_dir)
        issues, counts = validate_directory(config, resolved)
        if issues:
            print(f"Validation FAILED for {resolved} with {len(issues)} issue(s):")
            for issue in issues:
                print(f"  - {issue}")
            return 1
        print(
            f"Validation PASSED for {resolved}: {counts['decks']} decks, "
            f"{counts['cards']} cards, {counts['edges']} edges, "
            f"{counts['sources']} sources, {counts['images']} image records."
        )
        return 0

    decks, entities, rels = load_curation(config)
    cards, edges, sources, images = build_pilot_records(config, decks, entities, rels)
    issues = run_all_validations(config, decks, entities, cards, edges, sources, images)
    if issues:
        print(f"Validation FAILED with {len(issues)} issue(s):")
        for issue in issues:
            print(f"  - {issue}")
        return 1
    print(f"Validation PASSED: {len(decks)} decks, {len(cards)} pilot cards, {len(edges)} illustrative edges, {len(images)} image records.")
    return 0


def cmd_report(config: PipelineConfig) -> int:
    decks, entities, rels = load_curation(config)
    cards, edges, sources, images = build_pilot_records(config, decks, entities, rels)
    issues = run_all_validations(config, decks, entities, cards, edges, sources, images)
    manifest = make_manifest(config, cards, edges, images, len(issues) == 0)

    config.reports_dir.mkdir(parents=True, exist_ok=True)
    (config.reports_dir / "corpus_report.md").write_text(
        build_corpus_report(decks, entities, rels, manifest), encoding="utf-8"
    )
    (config.reports_dir / "missing_data_report.md").write_text(
        build_missing_data_report(cards, edges, entities), encoding="utf-8"
    )
    (config.reports_dir / "attribution_report.md").write_text(
        build_attribution_report(images), encoding="utf-8"
    )
    print(f"Generated reports in {config.reports_dir}")
    return 0


def cmd_build(config: PipelineConfig) -> int:
    decks, entities, rels = load_curation(config)
    cards, edges, sources, images = build_pilot_records(config, decks, entities, rels)
    issues = run_all_validations(config, decks, entities, cards, edges, sources, images)
    if issues:
        print(f"Build aborted — validation failed with {len(issues)} issue(s):")
        for issue in issues:
            print(f"  - {issue}")
        return 1

    manifest = make_manifest(config, cards, edges, images, True)
    out = config.generated_dir
    write_json(out / "decks.json", [d.model_dump() for d in decks])
    write_json(out / "cards.json", [c.model_dump() for c in cards])
    write_json(out / "edges.json", [e.model_dump() for e in edges])
    write_json(out / "sources.json", [s.model_dump() for s in sources])
    write_json(out / "image_manifest.json", [i.model_dump() for i in images])
    write_json(out / "manifest.json", manifest.model_dump())
    print(f"Built validated static JSON snapshot in {out}")
    return 0


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="COSMORA Phase D1 scientific data pipeline")
    sub = parser.add_subparsers(dest="command", required=True)
    sub.add_parser("audit", help="Inspect curation registry and detect collisions")
    sub.add_parser("candidates", help="Generate candidate review report")
    fetch_p = sub.add_parser("fetch", help="Fetch raw source responses into data/raw/")
    fetch_p.add_argument("--pilot", action="store_true", help="Fetch approved pilot entities only")
    sub.add_parser("normalize", help="Normalize pilot records (verified dry-run)")
    val_p = sub.add_parser("validate", help="Run all schema, provenance, relationship, and image validations")
    val_p.add_argument("--dir", type=Path, default=None, help="Explicit snapshot directory to validate (e.g. data/d2_pilot)")
    sub.add_parser("report", help="Generate corpus, missing-data, and attribution reports")
    sub.add_parser("build", help="Generate validated static JSON files in data/generated/")

    args = parser.parse_args(argv)
    config = PipelineConfig()

    if args.command == "audit":
        return cmd_audit(config)
    if args.command == "candidates":
        return cmd_candidates(config)
    if args.command == "fetch":
        return cmd_fetch(config, pilot=args.pilot)
    if args.command == "normalize":
        return cmd_validate(config)
    if args.command == "validate":
        return cmd_validate(config, target_dir=args.dir)
    if args.command == "report":
        return cmd_report(config)
    if args.command == "build":
        return cmd_build(config)
    return 1


if __name__ == "__main__":
    sys.exit(main())
