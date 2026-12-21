"""COSMORA D2-E Final Adjudication — Isolated Snapshot Builder.

Records the owner's explicit 2026-12-22 approvals for the 7 priority edges,
writes the revised branching guided journeys to `data/d2_e/journeys.json`,
preserves all other 76 active edges + 1 rejected edge + all artwork counts
verbatim, and emits the 3 final D2-E reports in `data/reports/d2_e/`.

Never modifies D2-A..D2-D, `data/generated/`, or any frontend source file.
"""

from __future__ import annotations

import json
import sys
from collections import Counter
from datetime import datetime, timezone

from .cli import write_json
from .config import PipelineConfig

APPROVED_7 = {
    "edge-m87-eht": {
        "caveat": "The EHT image depicts emission from hot plasma around the black-hole shadow, not a direct photograph of the event horizon.",
        "extraSource": None,
    },
    "edge-trappist1e-host": {
        "caveat": "Orbital parameters follow ps default_flag=1 (Agol et al. 2021).",
        "extraSource": None,
    },
    "edge-proximab-host": {
        "caveat": "Orbital relationship approved; planet radius remains qualified/unresolved (null in ps_default).",
        "extraSource": None,
    },
    "edge-titan-saturn": {
        "caveat": "Supplemented Voyager mission source with dedicated NASA Science Titan page (src-nasa-titan).",
        "extraSource": "src-nasa-titan",
    },
    "edge-europa-jupiter": {
        "caveat": "Subsurface ocean remains inferred from geophysical/magnetic evidence, not directly sampled.",
        "extraSource": None,
    },
    "edge-enceladus-saturn": {
        "caveat": "None for the orbital relationship itself.",
        "extraSource": None,
    },
    "edge-gw150914-ligo": {
        "caveat": "GW150914 was originally detected by the two LIGO detectors (Hanford and Livingston); Virgo joined in later observing runs.",
        "extraSource": None,
    },
}


def main() -> int:
    config = PipelineConfig()
    d2d = config.data_dir / "d2_d"
    out_dir = config.data_dir / "d2_e"
    rep_dir = config.reports_dir / "d2_e"
    out_dir.mkdir(parents=True, exist_ok=True)
    rep_dir.mkdir(parents=True, exist_ok=True)

    cards = json.loads((d2d / "cards.json").read_text(encoding="utf-8"))
    edges = json.loads((d2d / "edges.json").read_text(encoding="utf-8"))
    rejected_edges = json.loads((d2d / "rejected_edges.json").read_text(encoding="utf-8"))
    sources = json.loads((d2d / "sources.json").read_text(encoding="utf-8"))
    images = json.loads((d2d / "image_manifest.json").read_text(encoding="utf-8"))
    source_ids_avail = {s["id"] for s in sources}

    updated_edges = []
    verified_ids: list[str] = []
    for edge in edges:
        copy = dict(edge)
        eid = copy["id"]
        if eid in APPROVED_7:
            info = APPROVED_7[eid]
            copy["verificationStatus"] = "verified"
            copy["reviewerDecision"] = "approved"
            copy["reviewedAt"] = "2026-12-22"
            copy["scientificCaveat"] = info["caveat"]
            extra = info["extraSource"]
            if extra and extra in source_ids_avail and extra not in copy["sourceIds"]:
                copy["sourceIds"] = [*copy["sourceIds"], extra]
            verified_ids.append(eid)
        updated_edges.append(copy)

    assert len(verified_ids) == 7
    illustrative_count = sum(1 for e in updated_edges if e.get("isIllustrative"))
    proposed_pending = sum(
        1 for e in updated_edges if not e.get("isIllustrative") and e.get("verificationStatus") != "verified"
    )
    verified_count = sum(1 for e in updated_edges if e.get("verificationStatus") == "verified")
    art_counts = Counter(i.get("artworkStatus", "needs_review") for i in images)

    # Revised guided journeys (isolated in data/d2_e/journeys.json).
    journeys = [
        {
            "id": "journey-stellar-to-black-holes",
            "title": "From Stellar Evolution to Black Holes",
            "status": "revised",
            "structure": "branching",
            "comparisonBaseline": {
                "entityId": "ent-sun",
                "title": "The Sun",
                "note": "Lower-mass star comparison: expected to evolve toward a white dwarf, NOT a black hole.",
            },
            "branches": [
                {
                    "id": "branch-neutron-stars",
                    "label": "Massive-Star Pathway A — Neutron Stars",
                    "entities": ["ent-betelgeuse", "ent-supernova", "ent-neutron-stars", "ent-crab-pulsar"],
                    "note": "Some massive stars collapse into neutron stars; not every massive star follows an identical pathway.",
                },
                {
                    "id": "branch-black-holes",
                    "label": "Massive-Star Pathway B — Black Holes",
                    "entities": ["ent-betelgeuse", "ent-supernova", "ent-cygnus-x-1", "ent-accretion-disk", "ent-event-horizon"],
                    "proposedTransition": "Supernovae → Cygnus X-1 marked as proposed conceptual transition requiring dedicated evidence.",
                },
            ],
            "destination": {
                "entityId": "ent-sgr-a",
                "title": "Sagittarius A*",
                "note": "Supermassive black-hole example (distinct formation scale from stellar-mass remnants).",
            },
        },
        {
            "id": "journey-exoplanet-habitability",
            "title": "From Exoplanet Discovery to Habitability Research",
            "status": "approved_with_editorial_refinement",
            "reviewedAt": "2026-12-22",
            "structure": "historical_milestone_sequence",
            "entities": [
                "ent-51-peg-b",
                "ent-hd-209458b",
                "ent-kepler-186f",
                "ent-trappist-1",
                "ent-trappist-1e",
                "ent-proxima-centauri",
                "ent-proxima-b",
                "ent-k2-18b",
                "ent-jwst",
            ],
            "editorialRules": [
                "Sequence represents historical and scientific milestones, NOT physical connections between planets.",
                "Highlight progression from detection to atmospheric characterization.",
                "Distinguish habitable-zone location from demonstrated habitability.",
                "Preserve all qualified/unresolved exoplanet measurements.",
                "Do NOT imply that JWST has confirmed life on K2-18 b.",
            ],
        },
        {
            "id": "journey-gravity-to-black-hole-observations",
            "title": "From Gravity to Modern Black-Hole Observations",
            "status": "revised",
            "structure": "two_branch",
            "note": "Gravitational-wave detection and black-hole imaging are distinct observational methods. Kilonovae removed from the GW150914 sequence.",
            "branches": [
                {
                    "id": "branch-gw-revolution",
                    "label": "Branch A — The Gravitational-Wave Revolution",
                    "entities": [
                        "ent-newton",
                        "ent-newton-gravity",
                        "ent-einstein",
                        "ent-general-relativity",
                        "ent-grav-waves",
                        "ent-ligo",
                        "ent-gw150914",
                    ],
                },
                {
                    "id": "branch-seeing-black-holes",
                    "label": "Branch B — Seeing Black Holes",
                    "entities": [
                        "ent-general-relativity",
                        "ent-eht",
                        "ent-m87-star",
                    ],
                },
            ],
            "optionalExtensionNote": "Kilonovae may be introduced separately via neutron-star merger astronomy (e.g., GW170817) once properly evidenced; no new verified edge invented.",
        },
    ]

    now = datetime.now(timezone.utc).isoformat()
    manifest = {
        "datasetVersion": "1.0.0-d2e-final",
        "generatedAt": now,
        "reviewedAt": "2026-12-22",
        "isPrototype": True,
        "entityCount": len(cards),
        "sourceCount": len(sources),
        "activeEdgeCount": len(updated_edges),
        "rejectedEdgeCount": len(rejected_edges),
        "relationshipStatusCounts": {
            "verified": verified_count,
            "illustrative": illustrative_count,
            "proposedPending": proposed_pending,
            "rejected": len(rejected_edges),
        },
        "artworkCount": len(images),
        "artworkStatusCounts": dict(art_counts),
        "journeyCount": len(journeys),
        "notes": [
            "Only the 7 explicitly approved priority edges promoted to verified (2026-12-22).",
            "Remaining 76 active relationships unchanged (12 illustrative + 64 proposed pending).",
            "Artwork statuses preserved unchanged (2 approved, 44 needs_review, 4 rejected, 10 procedural).",
            "Production data/generated/ untouched; D3 not started.",
        ],
    }

    write_json(out_dir / "cards.json", cards)
    write_json(out_dir / "edges.json", updated_edges)
    write_json(out_dir / "rejected_edges.json", rejected_edges)
    write_json(out_dir / "sources.json", sources)
    write_json(out_dir / "image_manifest.json", images)
    write_json(out_dir / "journeys.json", journeys)
    write_json(out_dir / "manifest.json", manifest)

    # 1. priority_edge_decisions.md
    d_lines = [
        "# COSMORA D2-E — Final Priority Relationship Decisions (2026-12-22)",
        "",
        f"- **Approved (`verified`)**: **{verified_count}** *(exact 7 owner-approved edges)*",
        f"- **Pending `proposed`**: **{proposed_pending}**",
        f"- **Preserved `illustrative`**: **{illustrative_count}**",
        f"- **Preserved `rejected`**: **{len(rejected_edges)}** (`edge-pluto-saturn` in `data/d2_e/rejected_edges.json`)",
        "",
        "## Approved Priority Relationships (7)",
        "",
    ]
    for eid in APPROVED_7:
        e = next(x for x in updated_edges if x["id"] == eid)
        d_lines.extend([
            f"### `{eid}` — **`verified`** (2026-12-22)",
            f"- `{e['source']}` → `{e['target']}` (`{e['relationship']}`)",
            f"- Sources: {', '.join(f'`{s}`' for s in e['sourceIds'])}",
            f"- Scientific caveat: {e['scientificCaveat']}",
            "",
        ])
    (rep_dir / "priority_edge_decisions.md").write_text("\n".join(d_lines), encoding="utf-8")

    # 2. guided_journey_final.md
    (rep_dir / "guided_journey_final.md").write_text(
        "\n".join([
            "# COSMORA D2-E — Final Guided Journey Definitions",
            "",
            "Structured JSON saved in `data/d2_e/journeys.json`.",
            "",
            "## Journey 1 — From Stellar Evolution to Black Holes (`revised`, branching)",
            "- **Comparison baseline**: `The Sun` (lower-mass star evolving toward a white dwarf, NOT a black hole).",
            "- **Branch A (Neutron Stars)**: `Betelgeuse` → `Supernovae` → `Neutron Stars` → `Crab Pulsar`.",
            "- **Branch B (Black Holes)**: `Betelgeuse` → `Supernovae` → `Cygnus X-1` *(proposed conceptual transition)* → `Accretion Disk` → `Event Horizon`.",
            "- **Destination**: `Sagittarius A*` (supermassive black-hole example).",
            "",
            "## Journey 2 — From Exoplanet Discovery to Habitability Research (`approved_with_editorial_refinement`, 2026-12-22)",
            "- **Sequence**: `51 Pegasi b` → `HD 209458 b` → `Kepler-186f` → `TRAPPIST-1` → `TRAPPIST-1e` → `Proxima Centauri` → `Proxima Centauri b` → `K2-18 b` → `James Webb Space Telescope`.",
            "- Framed as historical/scientific milestones; habitable-zone location distinguished from demonstrated habitability; unresolved exoplanet values preserved; **does NOT imply JWST confirmed life on K2-18 b**.",
            "",
            "## Journey 3 — From Gravity to Modern Black-Hole Observations (`revised`, two branches)",
            "- **Branch A — The gravitational-wave revolution**: `Isaac Newton` → `Law of Universal Gravitation` → `Albert Einstein` → `General Relativity` → `Gravitational Waves` → `LIGO` → `GW150914 Black Hole Merger`.",
            "- **Branch B — Seeing black holes**: `General Relativity` → `Event Horizon Telescope` → `M87*`.",
            "- *Kilonovae removed from the GW150914 sequence; optional future extension via GW170817.*",
            "",
        ]),
        encoding="utf-8",
    )

    # 3. d2e_final_acceptance_report.md
    (rep_dir / "d2e_final_acceptance_report.md").write_text(
        "\n".join([
            "# COSMORA D2-E — Final Acceptance Report",
            "",
            f"- Isolated snapshot: `data/d2_e/` (`data/generated/` & D2-A..D2-D untouched)",
            f"- Entities: **{len(cards)}** | Sources: **{len(sources)}**",
            f"- Relationships: **{len(updated_edges)}** active (`verified={verified_count}`, `illustrative={illustrative_count}`, `proposedPending={proposed_pending}`) + **{len(rejected_edges)}** `rejected` (`edge-pluto-saturn`)",
            f"- Journeys: **3** (Journey 1 revised branching; Journey 2 approved w/ editorial refinement; Journey 3 revised two-branch)",
            f"- Artwork (unchanged): `approved={art_counts.get('approved', 0)}`, `needs_review={art_counts.get('needs_review', 0)}`, `rejected={art_counts.get('rejected', 0)}`, `procedural={art_counts.get('procedural', 0)}`",
            "- D3 started: **No**",
            "- Merged into production: **No**",
            "",
        ]),
        encoding="utf-8",
    )

    print(
        f"D2-E final snapshot ready: {len(cards)} cards, {len(updated_edges)} active edges "
        f"(verified={verified_count}, illustrative={illustrative_count}, proposed={proposed_pending}), "
        f"{len(rejected_edges)} rejected, 3 journeys, artworks={dict(art_counts)}"
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
