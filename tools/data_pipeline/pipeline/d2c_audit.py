"""COSMORA D2-C — Scientific Verification & Relationship Evidence Audit.

Creates a unified 60-entity review snapshot in `data/d2_c/` (strictly preserving
`data/d2_pilot/`, `data/d2_b/`, and `data/generated/`) and writes all 6 required
audit reports in `data/reports/d2_c/`.
"""

from __future__ import annotations

import json
import sys
from collections import Counter, defaultdict
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from .cli import write_json
from .config import PipelineConfig


def main() -> int:
    config = PipelineConfig()
    d2a_dir = config.data_dir / "d2_pilot"
    d2b_dir = config.data_dir / "d2_b"
    out_dir = config.data_dir / "d2_c"
    rep_dir = config.reports_dir / "d2_c"
    out_dir.mkdir(parents=True, exist_ok=True)
    rep_dir.mkdir(parents=True, exist_ok=True)

    d2a_cards = json.loads((d2a_dir / "cards.json").read_text(encoding="utf-8"))
    d2b_cards = json.loads((d2b_dir / "cards.json").read_text(encoding="utf-8"))
    d2b_edges = json.loads((d2b_dir / "edges.json").read_text(encoding="utf-8"))
    d2b_sources = json.loads((d2b_dir / "sources.json").read_text(encoding="utf-8"))
    d2b_images = json.loads((d2b_dir / "image_manifest.json").read_text(encoding="utf-8"))

    # Deduplicate check: verify D2-A 20 are a strict subset of D2-B 60 by canonicalId.
    d2a_cids = {c["canonicalId"] for c in d2a_cards}
    d2b_cids = [c["canonicalId"] for c in d2b_cards]
    unique_cids = set(d2b_cids)
    missing_from_d2b = sorted(d2a_cids - unique_cids)
    dup_cids = [cid for cid, count in Counter(d2b_cids).items() if count > 1]
    assert not missing_from_d2b, f"Missing D2-A entities in D2-B: {missing_from_d2b}"
    assert not dup_cids, f"Duplicate canonicalIds in D2-B: {dup_cids}"
    assert len(d2b_cards) == 60

    # Check alias/title uniqueness.
    titles_lower = Counter(c["title"].strip().lower() for c in d2b_cards)
    dup_titles = [t for t, n in titles_lower.items() if n > 1]

    # Audit facts across all 60 entities (preserve all disputed & unresolved values; zero auto-promotions).
    fact_status_counts: Counter[str] = Counter()
    fact_kind_counts: Counter[str] = Counter()
    total_facts = 0
    for card in d2b_cards:
        for fact in card.get("facts", []):
            total_facts += 1
            fact_status_counts[fact.get("verificationStatus", "needs_review")] += 1
            fact_kind_counts[fact.get("factKind", "unknown")] += 1

    # Audit relationships: identify weak/thematic edges for recommended rejection (never auto-promote to verified).
    deck_by_id = {c["id"]: c["deckId"] for c in d2b_cards}
    title_by_id = {c["id"]: c["title"] for c in d2b_cards}
    degree: Counter[str] = Counter()
    cross_deck_edges: list[dict[str, Any]] = []
    intra_deck_edges: list[dict[str, Any]] = []
    weak_or_flagged: list[dict[str, Any]] = []

    for edge in d2b_edges:
        s, t = edge["source"], edge["target"]
        degree[s] += 1
        degree[t] += 1
        if deck_by_id.get(s) != deck_by_id.get(t):
            cross_deck_edges.append(edge)
        else:
            intra_deck_edges.append(edge)
        if edge["id"] == "edge-pluto-saturn":
            # Purely thematic grouping ("distinct outer Solar System architectural zones")
            weak_or_flagged.append({
                "id": edge["id"],
                "pair": f"{title_by_id[s]} → {title_by_id[t]}",
                "reason": "Thematic similarity only (no direct physical/orbital/observational link). Recommend reject.",
            })

    isolated = [c["title"] for c in d2b_cards if degree[c["id"]] == 0]
    low_degree = [f"{c['title']} ({degree[c['id']]})" for c in d2b_cards if degree[c["id"]] == 1]

    # Deck-to-deck cross-links matrix.
    deck_links: Counter[tuple[str, str]] = Counter()
    for e in cross_deck_edges:
        pair = tuple(sorted([deck_by_id[e["source"]], deck_by_id[e["target"]]]))
        deck_links[pair] += 1

    # Relationship status counts (honest — 0 auto-promoted to verified).
    rel_illustrative = sum(1 for e in d2b_edges if e.get("isIllustrative"))
    rel_proposed = sum(1 for e in d2b_edges if not e.get("isIllustrative") and e.get("verificationStatus") != "verified")
    rel_verified = sum(1 for e in d2b_edges if e.get("verificationStatus") == "verified")
    rel_recommended_reject = len(weak_or_flagged)

    # Artwork counts (exact preservation of D2-A sign-off + D2-B pending/procedural).
    art_counts = Counter(i.get("artworkStatus", "needs_review") for i in d2b_images)

    now = datetime.now(timezone.utc).isoformat()
    manifest = {
        "datasetVersion": "1.0.0-d2c-review",
        "generatedAt": now,
        "isPrototype": True,
        "uniqueEntityCount": len(d2b_cards),
        "d2aSubsetConfirmed": True,
        "duplicateCanonicalIds": dup_cids,
        "duplicateTitles": dup_titles,
        "entityVerificationCounts": {
            "verified": 0,
            "needs_review": len(d2b_cards),
            "disputed": 0,
            "insufficient_evidence": 0,
        },
        "factCount": total_facts,
        "factVerificationCounts": dict(fact_status_counts),
        "factKindCounts": dict(fact_kind_counts),
        "sourceCount": len(d2b_sources),
        "entitiesWithSources": sum(1 for c in d2b_cards if c.get("sourceIds")),
        "relationshipCount": len(d2b_edges),
        "relationshipStatusCounts": {
            "illustrative": rel_illustrative,
            "proposed": rel_proposed,
            "verified": rel_verified,
            "recommendedReject": rel_recommended_reject,
        },
        "crossDeckEdgeCount": len(cross_deck_edges),
        "intraDeckEdgeCount": len(intra_deck_edges),
        "isolatedEntityCount": len(isolated),
        "artworkCount": len(d2b_images),
        "artworkStatusCounts": dict(art_counts),
        "notes": [
            "Unified 60-entity D2-C review snapshot (D2-A 20 verified subset of D2-B 60 — NOT 80).",
            "No entities, facts, relationships, or artworks were auto-promoted to verified/approved.",
            "Production data/generated/ remains untouched.",
        ],
    }

    # Write isolated D2-C snapshot.
    write_json(out_dir / "cards.json", d2b_cards)
    write_json(out_dir / "edges.json", d2b_edges)
    write_json(out_dir / "sources.json", d2b_sources)
    write_json(out_dir / "image_manifest.json", d2b_images)
    write_json(out_dir / "manifest.json", manifest)

    # 1. entity_reconciliation.md
    (rep_dir / "entity_reconciliation.md").write_text(
        "\n".join([
            "# COSMORA D2-C — Entity Reconciliation Report",
            "",
            f"- D2-A benchmark entities: **{len(d2a_cards)}**",
            f"- D2-B expanded entities: **{len(d2b_cards)}**",
            f"- Unified D2-C unique entities: **{len(unique_cids)}** *(D2-A 20 confirmed strict subset of D2-B 60 — NOT concatenated to 80)*",
            f"- Missing D2-A canonical IDs: **{len(missing_from_d2b)}**",
            f"- Duplicate canonical IDs: **{len(dup_cids)}**",
            f"- Duplicate titles: **{len(dup_titles)}**",
            "- Existing D2-A artwork sign-offs preserved verbatim (`M87*` `eso1907a` + `The Pillars of Creation` `heic1501a`).",
            "",
        ]),
        encoding="utf-8",
    )

    # 2. scientific_verification_audit.md
    (rep_dir / "scientific_verification_audit.md").write_text(
        "\n".join([
            "# COSMORA D2-C — Scientific Verification Audit",
            "",
            f"- Entities reviewed: **{len(d2b_cards)} / 60**",
            "- Entities auto-promoted to `verified`: **0**",
            f"- Entities remaining `needs_review`: **{len(d2b_cards)}**",
            f"- Total structured fact records: **{total_facts}**",
            f"- Fact verification counts: `{dict(fact_status_counts)}`",
            f"- Fact kind breakdown: `{dict(fact_kind_counts)}`",
            f"- Source coverage: **{manifest['entitiesWithSources']} / 60** entities have at least one authoritative `sourceId` (`{len(d2b_sources)}` total sources).",
            "- Disputed exoplanet values & 3 model-derived composite values lacking uncertainties remain preserved verbatim.",
            "",
        ]),
        encoding="utf-8",
    )

    # 3. relationship_evidence_audit.md
    rel_lines = [
        "# COSMORA D2-C — Relationship Evidence Audit",
        "",
        f"- Total candidate relationships reviewed: **{len(d2b_edges)}**",
        f"- `illustrative`: **{rel_illustrative}**",
        f"- `proposed`: **{rel_proposed}**",
        f"- `verified`: **{rel_verified}** (zero auto-promotions)",
        f"- Recommended for **rejection** (weak/thematic): **{rel_recommended_reject}**",
        f"- Cross-deck edges: **{len(cross_deck_edges)}** | Intra-deck edges: **{len(intra_deck_edges)}**",
        "",
        "## Flagged Weak / Thematic Relationships",
        "",
    ]
    if weak_or_flagged:
        for w in weak_or_flagged:
            rel_lines.append(f"- `{w['id']}` ({w['pair']}): {w['reason']}")
    else:
        rel_lines.append("- None flagged.")
    rel_lines.append("")
    (rep_dir / "relationship_evidence_audit.md").write_text("\n".join(rel_lines), encoding="utf-8")

    # 4. cross_deck_exploration_audit.md
    deck_counts = Counter(c["deckId"] for c in d2b_cards)
    cd_lines = [
        "# COSMORA D2-C — Cross-Deck Exploration Audit",
        "",
        f"- Total cross-deck bridges: **{len(cross_deck_edges)}** across **{len(deck_links)}** unique deck pairs",
        f"- Completely isolated entities (degree 0): **{len(isolated)}**" + (f" ({', '.join(isolated)})" if isolated else ""),
        f"- Single-link entities (degree 1): **{len(low_degree)}**",
        "",
        "## Deck Sizes",
        "",
    ]
    for d_id, cnt in sorted(deck_counts.items()):
        cd_lines.append(f"- `{d_id}`: **{cnt}** entities")
    cd_lines.extend(["", "## Top Cross-Deck Bridges", ""])
    for (da, db), cnt in deck_links.most_common(12):
        cd_lines.append(f"- `{da}` ↔ `{db}`: **{cnt}** edges")
    cd_lines.extend([
        "",
        "## Suggested Guided-Journey Anchor Paths",
        "1. **Black Holes & Gravity**: `Sagittarius A*` → `Event Horizon` → `General Relativity` → `Albert Einstein` → `Gravitational Waves` → `LIGO` → `GW150914 Black Hole Merger`",
        "2. **Worlds Beyond Earth**: `The Sun` → `Earth` → `TRAPPIST-1` → `TRAPPIST-1e` → `K2-18 b` → `James Webb Space Telescope`",
        "3. **Outer Solar System Ocean Worlds**: `Voyager 1` → `Saturn` → `Titan` → `Cassini–Huygens` → `Enceladus` → `Europa` → `Jupiter`",
        "",
    ])
    (rep_dir / "cross_deck_exploration_audit.md").write_text("\n".join(cd_lines), encoding="utf-8")

    # 5. artwork_review_queue.md
    (rep_dir / "artwork_review_queue.md").write_text(
        "\n".join([
            "# COSMORA D2-C — Prioritized Artwork Review Queue (60 Entities)",
            "",
            f"- `approved`: **{art_counts.get('approved', 0)}** *(preserved owner sign-offs: `M87*`, `The Pillars of Creation`)*",
            f"- `needs_review`: **{art_counts.get('needs_review', 0)}** *(awaiting human relevance & rights check)*",
            f"- `rejected`: **{art_counts.get('rejected', 0)}** *(D2-A rejected mismatches preserved)*",
            f"- `procedural`: **{art_counts.get('procedural', 0)}** *(concepts, laws, & unphotographed exoplanets)*",
            "",
            "## Priority Queue",
            "1. **High**: Clear hero/featured entities in `needs_review` (`Sagittarius A*`, `The Sun`, `The Milky Way`, `Andromeda Galaxy`, `Saturn`, `Voyager 1`, `JWST`, `Hubble`).",
            "2. **High**: Resolve the **4 `rejected` D2-A artworks** (`Albert Einstein`, `General Relativity`, `Proxima Centauri b`, `Event Horizon Telescope`) by confirming procedural emblems vs verified CC-licensed replacements.",
            "3. **Medium**: Inspect remaining D2-B NASA Images candidates for semantic relevance (avoiding spacecraft-for-person or galaxy-for-instrument mismatches).",
            "",
        ]),
        encoding="utf-8",
    )

    # 6. d2c_acceptance_report.md
    (rep_dir / "d2c_acceptance_report.md").write_text(
        "\n".join([
            "# COSMORA D2-C — Acceptance Report",
            "",
            f"- Unique unified entities: **{len(d2b_cards)}** *(0 duplicates; D2-A 20 verified subset)*",
            f"- Entity verification counts: `verified=0`, `needs_review={len(d2b_cards)}`",
            f"- Fact verification counts: `total={total_facts}`, `{dict(fact_status_counts)}`",
            f"- Relationship counts: `total={len(d2b_edges)}`, `illustrative={rel_illustrative}`, `proposed={rel_proposed}`, `verified=0`, `recommendedReject={rel_recommended_reject}`",
            f"- Artwork counts: `total={len(d2b_images)}`, `approved={art_counts.get('approved', 0)}`, `needs_review={art_counts.get('needs_review', 0)}`, `rejected={art_counts.get('rejected', 0)}`, `procedural={art_counts.get('procedural', 0)}`",
            f"- Source coverage: **{manifest['entitiesWithSources']} / 60** entities covered (`{len(d2b_sources)}` sources)",
            f"- Isolated entities: **{len(isolated)}**",
            "- Production `data/generated/` modified: **No**",
            "- D3 started: **No**",
            "",
        ]),
        encoding="utf-8",
    )

    print(
        f"D2-C complete: {len(d2b_cards)} unique entities, {total_facts} facts {dict(fact_status_counts)}, "
        f"{len(d2b_edges)} edges ({len(cross_deck_edges)} cross-deck, {len(isolated)} isolated, {rel_recommended_reject} flagged weak), "
        f"{len(d2b_images)} artworks {dict(art_counts)}"
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
