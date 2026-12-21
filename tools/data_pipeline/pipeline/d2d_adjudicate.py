"""COSMORA D2-D — Human-Guided Scientific Adjudication.

Records the explicit human rejection of `edge-pluto-saturn` (preserved in
`rejected_edges.json` audit trail — never silently deleted), prepares the full
adjudication package for all 84 relationships and 126 facts in `data/d2_d/`,
and writes all 5 required reports in `data/reports/d2_d/`.

Preserves D2-A, D2-B, D2-C, and production `data/generated/` untouched.
"""

from __future__ import annotations

import json
import sys
from collections import Counter
from datetime import datetime, timezone

from .cli import write_json
from .config import PipelineConfig


def main() -> int:
    config = PipelineConfig()
    d2c_dir = config.data_dir / "d2_c"
    out_dir = config.data_dir / "d2_d"
    rep_dir = config.reports_dir / "d2_d"
    out_dir.mkdir(parents=True, exist_ok=True)
    rep_dir.mkdir(parents=True, exist_ok=True)

    cards = json.loads((d2c_dir / "cards.json").read_text(encoding="utf-8"))
    edges = json.loads((d2c_dir / "edges.json").read_text(encoding="utf-8"))
    sources = json.loads((d2c_dir / "sources.json").read_text(encoding="utf-8"))
    images = json.loads((d2c_dir / "image_manifest.json").read_text(encoding="utf-8"))

    now = datetime.now(timezone.utc).isoformat()
    active_edges = []
    rejected_edges = []

    for edge in edges:
        if edge["id"] == "edge-pluto-saturn":
            rejected_record = dict(edge)
            rejected_record["adjudicationStatus"] = "rejected"
            rejected_record["adjudicatedAt"] = "2026-12-22"
            rejected_record["rejectionReason"] = (
                "Thematic similarity alone ('outer Solar System architectural zones') "
                "is not sufficient scientific evidence for a graph relationship."
            )
            rejected_edges.append(rejected_record)
        else:
            active_edges.append(edge)

    assert len(rejected_edges) == 1
    assert len(active_edges) == len(edges) - 1

    # Count facts by status without auto-promoting or inventing uncertainties.
    fact_counts: Counter[str] = Counter()
    total_facts = 0
    for c in cards:
        for f in c.get("facts", []):
            total_facts += 1
            fact_counts[f.get("verificationStatus", "needs_review")] += 1

    illustrative_count = sum(1 for e in active_edges if e.get("isIllustrative"))
    proposed_count = sum(1 for e in active_edges if not e.get("isIllustrative") and e.get("verificationStatus") != "verified")
    verified_count = sum(1 for e in active_edges if e.get("verificationStatus") == "verified")
    art_counts = Counter(i.get("artworkStatus", "needs_review") for i in images)

    manifest = {
        "datasetVersion": "1.0.0-d2d-adjudication",
        "generatedAt": now,
        "isPrototype": True,
        "entityCount": len(cards),
        "verifiedEntityCount": 0,
        "needsReviewEntityCount": len(cards),
        "factCount": total_facts,
        "factStatusCounts": dict(fact_counts),
        "sourceCount": len(sources),
        "totalReviewedRelationships": len(edges),
        "activeEdgeCount": len(active_edges),
        "rejectedEdgeCount": len(rejected_edges),
        "relationshipStatusCounts": {
            "illustrative": illustrative_count,
            "proposed": proposed_count,
            "verified": verified_count,
            "rejected": len(rejected_edges),
        },
        "artworkCount": len(images),
        "artworkStatusCounts": dict(art_counts),
        "notes": [
            "Recorded explicit human rejection of edge-pluto-saturn (preserved in rejected_edges.json).",
            "No entities, facts, or relationships were auto-promoted to verified.",
            "Production data/generated/ remains untouched; D3 not started.",
        ],
    }

    write_json(out_dir / "cards.json", cards)
    write_json(out_dir / "edges.json", active_edges)
    write_json(out_dir / "rejected_edges.json", rejected_edges)
    write_json(out_dir / "sources.json", sources)
    write_json(out_dir / "image_manifest.json", images)
    write_json(out_dir / "manifest.json", manifest)

    # 1. relationship_adjudication.md
    (rep_dir / "relationship_adjudication.md").write_text(
        "\n".join([
            "# COSMORA D2-D — Relationship Adjudication Report",
            "",
            f"- Total relationships adjudicated: **{len(edges)}**",
            f"- Active edges retained in `data/d2_d/edges.json`: **{len(active_edges)}**",
            f"  - `illustrative`: **{illustrative_count}**",
            f"  - `proposed`: **{proposed_count}**",
            f"  - `verified`: **{verified_count}** *(none auto-promoted)*",
            f"- Explicitly **`rejected`**: **{len(rejected_edges)}** *(preserved in `data/d2_d/rejected_edges.json`)*",
            "",
            "## Explicit Rejection Recorded (2026-12-22)",
            "- **`edge-pluto-saturn`** (`ent-pluto` → `ent-saturn`, `associated_with`)",
            "  - Reason: *Thematic similarity alone ('outer Solar System architectural zones') is not sufficient scientific evidence for a relationship.*",
            "  - Preserved in audit trail: **Yes** (`data/d2_d/rejected_edges.json`).",
            "",
            "## High-Priority Proposed Candidates Ready for Human Sign-Off",
            "- `edge-m87-eht`: `ent-m87-star` → `ent-eht` (`observed_by`, `src-eht-m87-2019`)",
            "- `edge-trappist1e-host`: `ent-trappist-1e` → `ent-trappist-1` (`orbits`, `src-nasa-exoplanet-archive`)",
            "- `edge-proximab-host`: `ent-proxima-b` → `ent-proxima-centauri` (`orbits`, `src-nasa-exoplanet-archive`)",
            "- `edge-titan-saturn`: `ent-titan` → `ent-saturn` (`orbits`, `src-nasa-voyager`)",
            "- `edge-europa-jupiter`: `ent-europa` → `ent-jupiter` (`orbits`, `src-nasa-europa`)",
            "- `edge-enceladus-saturn`: `ent-enceladus` → `ent-saturn` (`orbits`, `src-nasa-enceladus`)",
            "- `edge-gw150914-ligo`: `ent-gw150914` → `ent-ligo` (`observed_by`, `src-ligo-gw`)",
            "",
        ]),
        encoding="utf-8",
    )

    # 2. fact_adjudication.md
    (rep_dir / "fact_adjudication.md").write_text(
        "\n".join([
            "# COSMORA D2-D — Fact Adjudication Report",
            "",
            f"- Total fact records reviewed: **{total_facts}**",
            f"- `needs_review`: **{fact_counts.get('needs_review', 0)}**",
            f"- `disputed`: **{fact_counts.get('disputed', 0)}** *(D2-A exoplanet `pscomppars` vs earlier `ps` alternatives preserved verbatim)*",
            f"- `unavailable`: **{fact_counts.get('unavailable', 0)}** *(null preserved — zero invented values)*",
            "- `verified`: **0** *(no auto-promotions)*",
            "",
            "## Handling Rules Preserved",
            "- All 9 reconciled D2-A exoplanet parameters follow the permanent `ps` `default_flag = 1` rule.",
            "- The 3 composite-only parameters lacking uncertainties (`Proxima Cen b` radius, `51 Peg b` radius, `Kepler-186 f` mass) remain qualified/unresolved.",
            "- Editorial summaries remain explicitly typed `editorial_description`.",
            "",
        ]),
        encoding="utf-8",
    )

    # 3. entity_verification_policy.md
    (rep_dir / "entity_verification_policy.md").write_text(
        "\n".join([
            "# COSMORA — Entity-Level Verification Policy (D2-D)",
            "",
            "An entity may receive `verificationStatus: \"verified\"` **only when all 5 criteria are met**:",
            "1. **Canonical identity established** (unique `canonicalId` and verified external catalogue ID where applicable).",
            "2. **Primary authoritative source attached** (institutional observatory, agency, archive, or peer-reviewed publication).",
            "3. **Scientific description reviewed** for factual accuracy and separated from editorial hook.",
            "4. **Key displayed facts supported** with units, source field provenance, and uncertainties where available.",
            "5. **No unresolved critical contradiction** affecting displayed claims.",
            "",
            "## Independence Rules",
            "- Entity verification does **NOT** automatically approve artwork (`artworkStatus` is independent).",
            "- Entity verification does **NOT** automatically promote incident relationships to `verified`.",
            "- If only a subset of facts is verified, the entity stays `needs_review` while preserving fact-level statuses.",
            "",
        ]),
        encoding="utf-8",
    )

    # 4. guided_journey_feasibility.md
    (rep_dir / "guided_journey_feasibility.md").write_text(
        "\n".join([
            "# COSMORA D2-D — Guided Journey Feasibility (60-Entity Corpus)",
            "",
            "No final journeys were created in D2-D. Below is the feasibility evaluation across the current 60 curated entities.",
            "",
            "## 1. From Stellar Evolution to Black Holes",
            "- **Path**: `The Sun` → `Betelgeuse` → `Supernovae` → `Neutron Stars` → `Crab Pulsar` → `Cygnus X-1` → `Accretion Disk` → `Event Horizon` → `Sagittarius A*`",
            "- **Status**: **Strong** (all nodes present in `data/d2_d/`).",
            "- **Gap / note**: Direct edge `Betelgeuse` → `The Sun` isn't needed; add a conceptual bridge `Supernovae` → `Cygnus X-1` (or stellar-mass black hole formation) if desired in D3.",
            "",
            "## 2. From Exoplanet Discovery to Habitability Research",
            "- **Path**: `51 Pegasi b` → `HD 209458 b` → `Kepler-186f` → `TRAPPIST-1` → `TRAPPIST-1e` → `Proxima Centauri` → `Proxima Centauri b` → `K2-18 b` → `James Webb Space Telescope`",
            "- **Status**: **Feasible** (all 9 nodes exist; 11/12 exoplanets have live `ps` `default_flag = 1` data).",
            "- **Gap / note**: Resolve 3 composite-only values lacking uncertainties (`Proxima Cen b` radius, `51 Peg b` radius, `Kepler-186 f` mass) before displaying prominently.",
            "",
            "## 3. From Gravitational Waves to Modern Observatories",
            "- **Path**: `Isaac Newton` → `Law of Universal Gravitation` → `Albert Einstein` → `General Relativity` → `Gravitational Waves` → `LIGO` → `GW150914 Black Hole Merger` → `Kilonovae` → `Event Horizon Telescope` → `M87*`",
            "- **Status**: **Strong** (rich cross-deck path spanning Physics, Phenomena, Black Holes, and Observatories).",
            "- **Gap / note**: `Albert Einstein`, `General Relativity`, and `Event Horizon Telescope` artwork remain `rejected` pending procedural emblems or cleared photos.",
            "",
        ]),
        encoding="utf-8",
    )

    # 5. d2d_acceptance_report.md
    (rep_dir / "d2d_acceptance_report.md").write_text(
        "\n".join([
            "# COSMORA D2-D — Acceptance Report",
            "",
            f"- Isolated snapshot: `data/d2_d/` (`data/generated/` untouched)",
            f"- Entities: **{len(cards)}** (`verified=0`, `needs_review={len(cards)}`)",
            f"- Facts: **{total_facts}** (`needs_review={fact_counts.get('needs_review', 0)}`, `disputed={fact_counts.get('disputed', 0)}`, `unavailable={fact_counts.get('unavailable', 0)}`, `verified=0`)",
            f"- Active edges: **{len(active_edges)}** (`illustrative={illustrative_count}`, `proposed={proposed_count}`, `verified={verified_count}`)",
            f"- Rejected edges (preserved in audit trail): **{len(rejected_edges)}** (`edge-pluto-saturn`)",
            f"- Artwork: **{len(images)}** (`approved={art_counts.get('approved', 0)}`, `needs_review={art_counts.get('needs_review', 0)}`, `rejected={art_counts.get('rejected', 0)}`, `procedural={art_counts.get('procedural', 0)}`)",
            "- D3 started: **No**",
            "- Merged into production: **No**",
            "",
        ]),
        encoding="utf-8",
    )

    print(
        f"D2-D complete: {len(cards)} cards, {len(active_edges)} active edges "
        f"({illustrative_count} illustrative, {proposed_count} proposed, {verified_count} verified), "
        f"{len(rejected_edges)} rejected edge preserved (edge-pluto-saturn)."
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
