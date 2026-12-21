"""COSMORA D2-A — First Curated Scientific Corpus Pilot (20 Entities).

Generates an isolated pilot snapshot in `data/d2_pilot/` and six audit reports
in `data/reports/d2_pilot/` without modifying `data/generated/`, the landing
page, the Three.js renderer, or existing pipeline modules.
"""

from __future__ import annotations

import json
import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from .adapters.exoplanet_archive import ExoplanetArchiveAdapter
from .adapters.nasa_images import NasaImagesAdapter
from .cli import PILOT_CARDS_META, PILOT_SOURCES, load_curation, write_json
from .config import PipelineConfig
from .models import (
    CardRecord,
    DatasetManifest,
    EdgeRecord,
    FactRecord,
    ImageManifestRecord,
    SourceRecord,
)
from .normalization.facts import make_fact
from .validation.provenance_validation import validate_provenance
from .validation.relationship_validation import validate_relationships
from .validation.schema_validation import validate_entities, validate_output_schema

# 20 curated entities across all 8 COSMORA decks.
SELECTED_20: list[dict[str, Any]] = [
    {"id": "cosmora:black-hole/sagittarius-a-star", "legacyId": "ent-sgr-a", "code": "BH–001", "nasaQuery": "Sagittarius A*", "rationale": "Existing pilot seed; supermassive black hole at the Milky Way centre."},
    {"id": "cosmora:black-hole/m87-star", "legacyId": "ent-m87-star", "code": "BH–002", "nasaQuery": "M87 black hole", "rationale": "First black hole shadow imaged by the Event Horizon Telescope; links directly to EHT and General Relativity."},
    {"id": "cosmora:star/neutron-stars", "legacyId": "ent-neutron-stars", "code": "ST–021", "nasaQuery": "neutron star", "rationale": "Existing pilot seed; links to gravitational waves and massive stellar collapse."},
    {"id": "cosmora:star/proxima-centauri", "legacyId": "ent-proxima-centauri", "code": "ST–002", "nasaQuery": "Proxima Centauri", "rationale": "Nearest known star to the Sun; host of Proxima Centauri b."},
    {"id": "cosmora:star/sun", "legacyId": "ent-sun", "code": "ST–001", "nasaQuery": "Sun solar corona", "rationale": "Benchmark main-sequence star; anchors Solar System and exoplanet comparisons."},
    {"id": "cosmora:exoplanet-system/trappist-1", "legacyId": "ent-trappist-1", "code": "EX–014", "nasaQuery": "TRAPPIST-1", "rationale": "Existing pilot seed; host system for TRAPPIST-1e."},
    {"id": "cosmora:exoplanet/trappist-1e", "legacyId": "ent-trappist-1e", "code": "EX–015", "exoplanetName": "TRAPPIST-1 e", "nasaQuery": "TRAPPIST-1e", "rationale": "Key temperate rocky world in the NASA Exoplanet Archive."},
    {"id": "cosmora:exoplanet/proxima-centauri-b", "legacyId": "ent-proxima-b", "code": "EX–002", "exoplanetName": "Proxima Cen b", "nasaQuery": "Proxima Centauri b", "rationale": "Nearest known exoplanet to Earth; live Exoplanet Archive record."},
    {"id": "cosmora:exoplanet/51-pegasi-b", "legacyId": "ent-51-peg-b", "code": "EX–003", "exoplanetName": "51 Peg b", "nasaQuery": "51 Pegasi b", "rationale": "First exoplanet discovered around a Sun-like star (1995)."},
    {"id": "cosmora:exoplanet/kepler-186f", "legacyId": "ent-kepler-186f", "code": "EX–004", "exoplanetName": "Kepler-186 f", "nasaQuery": "Kepler-186f", "rationale": "First Earth-size exoplanet identified in a star's habitable zone."},
    {"id": "cosmora:galaxy/the-milky-way", "legacyId": "ent-milky-way", "code": "GX–001", "nasaQuery": "Milky Way galaxy", "rationale": "Existing pilot seed; structural hub connecting galactic entities."},
    {"id": "cosmora:nebula/pillars-of-creation", "legacyId": "ent-pillars", "code": "NB–003", "nasaQuery": "Pillars of Creation", "rationale": "Existing pilot seed; iconic Eagle Nebula star-forming columns."},
    {"id": "cosmora:galaxy/andromeda", "legacyId": "ent-andromeda", "code": "GX–002", "nasaQuery": "Andromeda Galaxy", "rationale": "Nearest major spiral galaxy to the Milky Way."},
    {"id": "cosmora:planet/saturn", "legacyId": "ent-saturn", "code": "PS–006", "nasaQuery": "Saturn rings", "rationale": "Existing pilot seed; visited by Voyager 1 and host of Titan."},
    {"id": "cosmora:moon/titan", "legacyId": "ent-titan", "code": "MN–001", "nasaQuery": "Titan Saturn moon", "rationale": "Largest moon of Saturn; dense atmosphere and observed by Voyager 1."},
    {"id": "cosmora:phenomenon/gravitational-waves", "legacyId": "ent-grav-waves", "code": "CP–005", "nasaQuery": "gravitational waves", "rationale": "Existing pilot seed; links Neutron Stars and General Relativity."},
    {"id": "cosmora:mission/voyager-1", "legacyId": "ent-voyager-1", "code": "MS–007", "nasaQuery": "Voyager 1", "rationale": "Existing pilot seed; interstellar spacecraft linking Saturn and Milky Way."},
    {"id": "cosmora:mission/event-horizon-telescope", "legacyId": "ent-eht", "code": "OB–002", "nasaQuery": "Event Horizon Telescope", "rationale": "Existing pilot seed; imaged both Sagittarius A* and M87*."},
    {"id": "cosmora:law/general-relativity", "legacyId": "ent-general-relativity", "code": "PH–001", "nasaQuery": "general relativity spacetime", "rationale": "Existing pilot seed; theoretical hub for black holes and gravitational waves."},
    {"id": "cosmora:physicist/albert-einstein", "legacyId": "ent-einstein", "code": "PH–002", "nasaQuery": "Albert Einstein", "rationale": "Existing pilot seed; formulated general relativity."},
]

# Concise editorial copy (explicitly tagged editorial_description, never used as scientific citation).
NEW_EDITORIAL: dict[str, dict[str, Any]] = {
    "cosmora:black-hole/m87-star": {
        "hook": "The first black hole shadow ever captured by humanity.",
        "summary": "M87* sits at the centre of the giant elliptical galaxy Messier 87. In 2019, the Event Horizon Telescope released the first direct image of glowing plasma surrounding its event horizon shadow.",
        "importance": 0.96,
    },
    "cosmora:star/proxima-centauri": {
        "hook": "Our closest stellar neighbor beyond the Sun.",
        "summary": "Proxima Centauri is a small, cool red dwarf star in the Alpha Centauri system. It hosts at least one known temperate rocky planet, Proxima Centauri b.",
        "importance": 0.84,
    },
    "cosmora:star/sun": {
        "hook": "The living star at the heart of our Solar System.",
        "summary": "The Sun is a G-type main-sequence star whose gravity holds the Solar System together and whose light sustains life on Earth.",
        "importance": 0.95,
    },
    "cosmora:exoplanet/trappist-1e": {
        "hook": "A rocky world orbiting inside TRAPPIST-1's habitable zone.",
        "summary": "TRAPPIST-1e is one of seven Earth-sized planets orbiting the ultracool red dwarf TRAPPIST-1, studied closely for its density and potential atmosphere.",
        "importance": 0.82,
    },
    "cosmora:exoplanet/proxima-centauri-b": {
        "hook": "The nearest known exoplanet to Earth.",
        "summary": "Proxima Centauri b orbits the closest star to the Sun, making it a primary target for future atmospheric and habitability investigations.",
        "importance": 0.86,
    },
    "cosmora:exoplanet/51-pegasi-b": {
        "hook": "The hot Jupiter that launched the exoplanet era.",
        "summary": "Discovered in 1995, 51 Pegasi b was the first confirmed exoplanet found orbiting a Sun-like star, revolutionizing theories of planet formation.",
        "importance": 0.88,
    },
    "cosmora:exoplanet/kepler-186f": {
        "hook": "The first Earth-size planet found in a habitable zone.",
        "summary": "Identified using the Kepler Space Telescope's transit method, Kepler-186f orbits a cool red dwarf at a distance compatible with liquid surface water.",
        "importance": 0.8,
    },
    "cosmora:galaxy/andromeda": {
        "hook": "The closest major spiral galaxy to our own.",
        "summary": "The Andromeda Galaxy (M31) is the largest member of the Local Group and offers a panoramic outside view of spiral galaxy structure.",
        "importance": 0.9,
    },
    "cosmora:moon/titan": {
        "hook": "Saturn's hazy moon of liquid hydrocarbon lakes.",
        "summary": "Titan is the only known moon with a dense atmosphere and stable surface liquids, studied by Voyager 1 and the Cassini–Huygens mission.",
        "importance": 0.82,
    },
}

# Proposed new relationships between the 20 pilot entities (ALL kept needs_review, never auto-verified).
PROPOSED_NEW_EDGES: list[EdgeRecord] = [
    EdgeRecord(
        id="edge-m87-eht",
        source="ent-m87-star",
        target="ent-eht",
        canonicalSourceId="cosmora:black-hole/m87-star",
        canonicalTargetId="cosmora:mission/event-horizon-telescope",
        relationship="observed_by",
        description="The Event Horizon Telescope imaged the shadow of M87* (first released in 2019).",
        sourceIds=["src-eht"],
        isIllustrative=False,
        evidenceType="direct_observation",
        verificationStatus="needs_review",
    ),
    EdgeRecord(
        id="edge-trappist1e-host",
        source="ent-trappist-1e",
        target="ent-trappist-1",
        canonicalSourceId="cosmora:exoplanet/trappist-1e",
        canonicalTargetId="cosmora:exoplanet-system/trappist-1",
        relationship="orbits",
        description="TRAPPIST-1 e orbits the ultracool red dwarf star TRAPPIST-1.",
        sourceIds=["src-nasa-exoplanet-archive"],
        isIllustrative=False,
        evidenceType="published_research",
        verificationStatus="needs_review",
    ),
    EdgeRecord(
        id="edge-proximab-host",
        source="ent-proxima-b",
        target="ent-proxima-centauri",
        canonicalSourceId="cosmora:exoplanet/proxima-centauri-b",
        canonicalTargetId="cosmora:star/proxima-centauri",
        relationship="orbits",
        description="Proxima Centauri b orbits the red dwarf star Proxima Centauri.",
        sourceIds=["src-nasa-exoplanet-archive"],
        isIllustrative=False,
        evidenceType="published_research",
        verificationStatus="needs_review",
    ),
    EdgeRecord(
        id="edge-titan-saturn",
        source="ent-titan",
        target="ent-saturn",
        canonicalSourceId="cosmora:moon/titan",
        canonicalTargetId="cosmora:planet/saturn",
        relationship="orbits",
        description="Titan is the largest natural satellite orbiting Saturn.",
        sourceIds=["src-nasa-voyager"],
        isIllustrative=False,
        evidenceType="direct_observation",
        verificationStatus="needs_review",
    ),
    EdgeRecord(
        id="edge-titan-voyager",
        source="ent-titan",
        target="ent-voyager-1",
        canonicalSourceId="cosmora:moon/titan",
        canonicalTargetId="cosmora:mission/voyager-1",
        relationship="observed_by",
        description="Voyager 1 performed a close flyby of Titan in 1980.",
        sourceIds=["src-nasa-voyager"],
        isIllustrative=False,
        evidenceType="historical",
        verificationStatus="needs_review",
    ),
    EdgeRecord(
        id="edge-proxima-mw",
        source="ent-proxima-centauri",
        target="ent-milky-way",
        canonicalSourceId="cosmora:star/proxima-centauri",
        canonicalTargetId="cosmora:galaxy/the-milky-way",
        relationship="located_in",
        description="Proxima Centauri is a star within the Milky Way galaxy.",
        sourceIds=["src-cosmora-editorial"],
        isIllustrative=True,
        evidenceType="curated_context",
        verificationStatus="needs_review",
    ),
    EdgeRecord(
        id="edge-sun-mw",
        source="ent-sun",
        target="ent-milky-way",
        canonicalSourceId="cosmora:star/sun",
        canonicalTargetId="cosmora:galaxy/the-milky-way",
        relationship="located_in",
        description="The Sun orbits within the disk of the Milky Way galaxy.",
        sourceIds=["src-cosmora-editorial"],
        isIllustrative=True,
        evidenceType="curated_context",
        verificationStatus="needs_review",
    ),
]


def slug_from_canonical(canonical_id: str) -> str:
    return canonical_id.split("/", 1)[1]


def main() -> int:
    config = PipelineConfig(request_timeout_s=15.0, max_retries=1, dataset_version="1.0.0-d2a-pilot")
    decks, reg_entities, reg_rels = load_curation(config)
    reg_by_id = {e.id: e for e in reg_entities}
    pilot_meta_by_cid = {m["canonicalId"]: m for m in PILOT_CARDS_META}

    now = datetime.now(timezone.utc).isoformat()
    out_dir = config.data_dir / "d2_pilot"
    rep_dir = config.reports_dir / "d2_pilot"
    out_dir.mkdir(parents=True, exist_ok=True)
    rep_dir.mkdir(parents=True, exist_ok=True)

    sources: list[SourceRecord] = [
        *PILOT_SOURCES,
        SourceRecord(
            id="src-nasa-exoplanet-archive",
            title="NASA Exoplanet Archive (PSCompPars & PS)",
            publisher="NASA Exoplanet Science Institute / Caltech",
            url="https://exoplanetarchive.ipac.caltech.edu/",
            sourceType="archive_tap",
            accessedAt=now,
            attribution="Data retrieved from the NASA Exoplanet Archive, operated by Caltech under contract with NASA.",
        ),
        SourceRecord(
            id="src-nasa-images",
            title="NASA Image and Video Library",
            publisher="NASA",
            url="https://images.nasa.gov/",
            sourceType="image_library",
            accessedAt=now,
            attribution="Credits recorded per asset; third-party credits flagged for review.",
        ),
    ]

    exo = ExoplanetArchiveAdapter(config)
    nasa = NasaImagesAdapter(config)

    cards: list[CardRecord] = []
    images: list[ImageManifestRecord] = []
    enrichment_log: list[dict[str, Any]] = []
    exo_attempted = 0
    exo_ok = 0
    nasa_attempted = 0
    nasa_ok = 0

    for sel in SELECTED_20:
        cid = sel["id"]
        reg = reg_by_id[cid]
        legacy = pilot_meta_by_cid.get(cid)
        new_ed = NEW_EDITORIAL.get(cid, {})

        facts: list[FactRecord] = []
        source_ids: list[str] = list(legacy["sourceIds"]) if legacy else []
        external_ids: dict[str, str] = dict(reg.externalIds)
        row_log: dict[str, Any] = {
            "canonicalId": cid,
            "name": reg.name,
            "exoplanetStatus": "n/a",
            "nasaImagesStatus": "pending",
            "factsCount": 0,
        }

        summary = legacy["summary"] if legacy else new_ed.get("hook", reg.rationale)
        description = legacy["description"] if legacy else new_ed.get("summary", reg.rationale)
        importance = legacy["importance"] if legacy else new_ed.get("importance", 0.78)
        facts.append(
            make_fact(
                "summary",
                summary,
                source_id="src-cosmora-editorial",
                original_source_field="editorial.d2a",
                fact_kind="editorial_description",
                verification_status="needs_review",
            )
        )

        # Live enrichment: NASA Exoplanet Archive (pscomppars + ps) for individual exoplanets
        exo_name = sel.get("exoplanetName")
        if exo_name:
            exo_attempted += 1
            try:
                comp = exo.fetch_planet(exo_name, table="pscomppars", use_cache=True)
                ps_row = exo.fetch_planet(exo_name, table="ps", use_cache=True)
                if comp:
                    exo_ok += 1
                    row_log["exoplanetStatus"] = "ok"
                    if "src-nasa-exoplanet-archive" not in source_ids:
                        source_ids.append("src-nasa-exoplanet-archive")
                    external_ids["nasa_exoplanet_archive"] = str(comp.get("pl_name", exo_name))
                    comp_facts = exo.normalize_facts(comp, "src-nasa-exoplanet-archive", table="pscomppars")
                    # Merge conflicting ps values as alternatives rather than overwriting.
                    if ps_row:
                        ps_facts = {f.field: f for f in exo.normalize_facts(ps_row, "src-nasa-exoplanet-archive", table="ps")}
                        from .normalization.facts import merge_fact_with_alternative
                        merged: list[FactRecord] = []
                        for cf in comp_facts:
                            pf = ps_facts.get(cf.field)
                            merged.append(merge_fact_with_alternative(cf, pf) if pf else cf)
                        facts.extend(merged)
                    else:
                        facts.extend(comp_facts)
                else:
                    row_log["exoplanetStatus"] = "empty"
            except Exception as exc:
                row_log["exoplanetStatus"] = f"failed: {type(exc).__name__}"
                print(f"[Exoplanet] {exo_name} failed: {exc}", flush=True)

        # Live enrichment: NASA Images API
        nasa_attempted += 1
        try:
            hits = nasa.search_images(sel["nasaQuery"], page_size=1, use_cache=True)
            if hits:
                nasa_ok += 1
                hit = hits[0]
                row_log["nasaImagesStatus"] = f"ok ({hit['nasaId']})"
                images.append(
                    ImageManifestRecord(
                        entityId=cid,
                        category="nasa_institutional",
                        localPath=f"public/cosmos/{legacy['image']}.webp" if legacy and legacy.get("image") else "public/cosmos/galaxy.webp",
                        originalSourceUrl=hit.get("itemUrl"),
                        sourceTitle=hit.get("title") or sel["nasaQuery"],
                        creator=hit.get("extractedCredit") or hit.get("creator"),
                        copyrightHolder=hit.get("copyrightNotice"),
                        licenseId="review-required",
                        licenseUrl=None,
                        attributionText=(
                            f"Credit: {hit['extractedCredit']}"
                            if hit.get("extractedCredit")
                            else f"Source: {hit.get('creator') or 'NASA'} ({hit.get('nasaId')})"
                        ),
                        retrievedAt=now,
                        width=506,
                        height=506,
                        verificationStatus="needs_review",
                    )
                )
            else:
                row_log["nasaImagesStatus"] = "empty"
        except Exception as exc:
            row_log["nasaImagesStatus"] = f"failed: {type(exc).__name__}"

        row_log["factsCount"] = len(facts)
        enrichment_log.append(row_log)

        cards.append(
            CardRecord(
                id=sel["legacyId"],
                canonicalId=cid,
                slug=slug_from_canonical(cid),
                title=reg.name,
                code=sel["code"],
                category=reg.category,
                deckId=reg.deckId,
                description=description,
                summary=summary,
                importance=importance,
                image=legacy["image"] if legacy else None,
                sourceIds=source_ids,
                externalIds=external_ids,
                facts=facts,
                curationStatus=reg.curationStatus,
                verificationStatus="needs_review",
            )
        )

    # Combine 10 preserved illustrative prototype edges + 7 new proposed edges (ALL needs_review).
    edges: list[EdgeRecord] = []
    for rel in reg_rels:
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
                verificationStatus="needs_review",
            )
        )
    edges.extend(PROPOSED_NEW_EDGES)

    # Validate everything before writing output.
    issues: list[str] = []
    issues.extend(validate_entities(cards, decks))
    issues.extend(validate_output_schema(cards, decks, edges, sources))
    issues.extend(validate_provenance(cards, sources))
    issues.extend(validate_relationships(edges, cards, sources))

    manifest = DatasetManifest(
        datasetVersion=config.dataset_version,
        generatedAt=now,
        isPrototype=True,
        sourceSnapshotDates={
            "exoplanetArchive": now[:10],
            "nasaImages": now[:10],
            "gaiaRelease": config.endpoints.gaia_release,
        },
        entityCount=len(cards),
        verifiedEntityCount=0,
        unverifiedEntityCount=len(cards),
        relationshipCount=len(edges),
        verifiedRelationshipCount=0,
        pendingRelationshipCount=len(edges),
        artworkCount=len(images),
        validationStatus="passed" if not issues else "failed",
        notes=[
            "D2-A isolated 20-entity pilot dataset. NOT merged into data/generated/ production snapshot.",
            "All 20 entities and 17 relationships remain needs_review awaiting human editorial verification.",
            "SIMBAD TAP upstream returned 404/timeouts in D1.2; Wikidata requires COSMORA_CONTACT env var.",
        ],
    )

    write_json(out_dir / "cards.json", [c.model_dump() for c in cards])
    write_json(out_dir / "edges.json", [e.model_dump() for e in edges])
    write_json(out_dir / "sources.json", [s.model_dump() for s in sources])
    write_json(out_dir / "image_manifest.json", [i.model_dump() for i in images])
    write_json(out_dir / "manifest.json", manifest.model_dump())

    # Generate all 6 required reports in data/reports/d2_pilot/
    sel_lines = [
        "# COSMORA D2-A — Entity Selection (20 Entities)",
        "",
        "| # | Code | Entity | Deck | Canonical ID | Selection Rationale |",
        "| ---: | --- | --- | --- | --- | --- |",
    ]
    for i, sel in enumerate(SELECTED_20, 1):
        reg = reg_by_id[sel["id"]]
        sel_lines.append(f"| {i} | `{sel['code']}` | {reg.name} | `{reg.deckId}` | `{sel['id']}` | {sel['rationale']} |")
    (rep_dir / "entity_selection.md").write_text("\n".join(sel_lines) + "\n", encoding="utf-8")

    enr_lines = [
        "# COSMORA D2-A — Scientific Enrichment Log",
        "",
        f"- NASA Exoplanet Archive: **{exo_ok}/{exo_attempted}** succeeded",
        f"- NASA Images API: **{nasa_ok}/{nasa_attempted}** succeeded",
        "- SIMBAD TAP: skipped (upstream 404/timeout documented in D1.2)",
        "- Wikidata SPARQL: skipped (`COSMORA_CONTACT` unset, HTTP 403 documented in D1.2)",
        "",
        "| Entity | Exoplanet Archive | NASA Images | Fact Records |",
        "| --- | --- | --- | ---: |",
    ]
    for row in enrichment_log:
        enr_lines.append(f"| {row['name']} | {row['exoplanetStatus']} | {row['nasaImagesStatus']} | {row['factsCount']} |")
    (rep_dir / "scientific_enrichment.md").write_text("\n".join(enr_lines) + "\n", encoding="utf-8")

    total_facts = sum(len(c.facts) for c in cards)
    disputed_facts = sum(1 for c in cards for f in c.facts if f.verificationStatus == "disputed")
    unavail_facts = sum(1 for c in cards for f in c.facts if f.verificationStatus == "unavailable")
    fv_lines = [
        "# COSMORA D2-A — Fact Verification Summary",
        "",
        f"- Total fact records: **{total_facts}**",
        f"- Verified facts: **0** (none auto-promoted)",
        f"- Needs review: **{total_facts - disputed_facts - unavail_facts}**",
        f"- Disputed (`pscomppars` vs `ps` alternatives preserved): **{disputed_facts}**",
        f"- Unavailable (null preserved): **{unavail_facts}**",
        "",
    ]
    (rep_dir / "fact_verification.md").write_text("\n".join(fv_lines), encoding="utf-8")

    rel_lines = [
        "# COSMORA D2-A — Relationship Review",
        "",
        f"- Total relationships: **{len(edges)}** (10 preserved illustrative + {len(PROPOSED_NEW_EDGES)} new proposed)",
        "- Verified relationships: **0**",
        f"- Pending human review: **{len(edges)}**",
        "",
        "| Edge ID | Source | Target | Type | Evidence | Status |",
        "| --- | --- | --- | --- | --- | --- |",
    ]
    for e in edges:
        rel_lines.append(f"| `{e.id}` | `{e.source}` | `{e.target}` | `{e.relationship}` | `{e.evidenceType}` | `{e.verificationStatus}` |")
    (rep_dir / "relationship_review.md").write_text("\n".join(rel_lines) + "\n", encoding="utf-8")

    art_lines = [
        "# COSMORA D2-A — Artwork Review",
        "",
        f"- NASA Images candidates retrieved: **{len(images)}** / {len(SELECTED_20)}",
        "- Approved/verified artwork: **0** (all remain `needs_review`)",
        "",
        "| Entity ID | Title | NASA Item | Extracted Creator/Credit | Status |",
        "| --- | --- | --- | --- | --- |",
    ]
    for img in images:
        art_lines.append(f"| `{img.entityId}` | {img.sourceTitle} | {img.originalSourceUrl or '—'} | {img.creator or '—'} | `{img.verificationStatus}` |")
    (rep_dir / "artwork_review.md").write_text("\n".join(art_lines) + "\n", encoding="utf-8")

    no_src = [c.canonicalId for c in cards if not c.sourceIds]
    md_lines = [
        "# COSMORA D2-A — Missing Data Report",
        "",
        f"- Cards with empty `sourceIds`: **{len(no_src)}** ({', '.join(f'`{x}`' for x in no_src) if no_src else 'None'})",
        f"- Entities missing live NASA Images result: **{len(SELECTED_20) - len(images)}**",
        f"- Entities without verified external catalogue IDs: **{sum(1 for c in cards if not c.externalIds)}** / {len(cards)}",
        "- Gaia DR3 positional cross-match remains gated pending SIMBAD / reference coordinates.",
        f"- Validation issues: **{len(issues)}**",
    ]
    if issues:
        md_lines.extend(f"  - {i}" for i in issues)
    (rep_dir / "missing_data.md").write_text("\n".join(md_lines) + "\n", encoding="utf-8")

    print(f"D2-A pilot built: {len(cards)} cards, {len(edges)} edges, {total_facts} facts ({disputed_facts} disputed), {len(images)} image records")
    print(f"Exoplanet Archive: {exo_ok}/{exo_attempted} | NASA Images: {nasa_ok}/{nasa_attempted} | Validation issues: {len(issues)}")
    for i in issues:
        print(f"  [ISSUE] {i}")
    return 1 if issues else 0


if __name__ == "__main__":
    sys.exit(main())
