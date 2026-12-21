"""COSMORA D2-E — Priority Relationship Review & Journey Approval Package.

Reads directly from `data/d2_d/` (never mutating D2-A..D2-D or `data/generated/`)
and emits exact, ID-referenced human decision documents in `data/reports/d2_e/`.
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

from .config import PipelineConfig

PRIORITY_IDS = [
    "edge-m87-eht",
    "edge-trappist1e-host",
    "edge-proximab-host",
    "edge-titan-saturn",
    "edge-europa-jupiter",
    "edge-enceladus-saturn",
    "edge-gw150914-ligo",
]

PRIORITY_META = {
    "edge-m87-eht": {
        "why": "Anchors the first direct visual evidence of a supermassive black hole shadow.",
        "direction": "Correct (`M87*` observed by `Event Horizon Telescope`).",
        "caveat": "Image captures glowing plasma around the shadow, not the event horizon itself.",
        "rec": "Approve",
    },
    "edge-trappist1e-host": {
        "why": "Connects a habitable-zone exoplanet directly to its red dwarf host system.",
        "direction": "Correct (`TRAPPIST-1e` orbits `TRAPPIST-1`).",
        "caveat": "Parameters follow `ps` `default_flag = 1` (`Agol et al. 2021`).",
        "rec": "Approve",
    },
    "edge-proximab-host": {
        "why": "Links the nearest known exoplanet to the nearest star beyond the Sun.",
        "direction": "Correct (`Proxima Centauri b` orbits `Proxima Centauri`).",
        "caveat": "Non-transiting RV planet; radius remains qualified/unresolved (`null` in `ps_default`).",
        "rec": "Approve",
    },
    "edge-titan-saturn": {
        "why": "Establishes the orbital architecture of Saturn's largest moon.",
        "direction": "Correct (`Titan` orbits `Saturn`).",
        "caveat": "Source is Voyager mission page; optional upgrade to NASA Science Titan page (`src-nasa-titan`).",
        "rec": "Approve",
    },
    "edge-europa-jupiter": {
        "why": "Establishes Jupiter's Galilean ocean-world system for outer Solar System journeys.",
        "direction": "Correct (`Europa` orbits `Jupiter`).",
        "caveat": "Subsurface ocean remains strongly inferred, not directly sampled.",
        "rec": "Approve",
    },
    "edge-enceladus-saturn": {
        "why": "Links Saturn to a cryovolcanic ocean world directly sampled by Cassini.",
        "direction": "Correct (`Enceladus` orbits `Saturn`).",
        "caveat": "None for orbital relationship itself.",
        "rec": "Approve",
    },
    "edge-gw150914-ligo": {
        "why": "Connects the first direct gravitational-wave detection to its observatory.",
        "direction": "Correct (`GW150914 Black Hole Merger` observed by `LIGO`).",
        "caveat": "Co-detected with Virgo in later runs; GW150914 itself was LIGO Hanford + Livingston.",
        "rec": "Approve",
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
    sources = json.loads((d2d / "sources.json").read_text(encoding="utf-8"))
    images = json.loads((d2d / "image_manifest.json").read_text(encoding="utf-8"))

    card_by_id = {c["id"]: c for c in cards}
    edge_by_id = {e["id"]: e for e in edges}
    source_by_id = {s["id"]: s for s in sources}

    # 1. priority_edge_review.md
    p_lines = [
        "# COSMORA D2-E — Seven Priority Relationship Reviews",
        "",
        "All seven decisions remain **`Pending`**. Original edge records in `data/d2_d/edges.json` are unchanged.",
        "",
    ]
    for eid in PRIORITY_IDS:
        e = edge_by_id[eid]
        s_card = card_by_id[e["source"]]
        t_card = card_by_id[e["target"]]
        meta = PRIORITY_META[eid]
        src_refs = ", ".join(
            f"`{sid}` ({source_by_id[sid]['url']})" if sid in source_by_id else f"`{sid}`"
            for sid in e["sourceIds"]
        )
        p_lines.extend([
            f"## `{eid}` — **Pending**",
            f"- **Source → Target**: `{s_card['id']}` ({s_card['title']}) → `{t_card['id']}` ({t_card['title']})",
            f"- **Relationship Type**: `{e['relationship']}`",
            f"- **Why It Matters**: {meta['why']}",
            f"- **Supporting Source**: {src_refs}",
            f"- **Specific Supporting Claim**: {e['description']}",
            f"- **Direction Check**: {meta['direction']}",
            f"- **Scientific Caveat**: {meta['caveat']}",
            f"- **Recommendation**: **{meta['rec']}**",
            "",
        ])
    (rep_dir / "priority_edge_review.md").write_text("\n".join(p_lines), encoding="utf-8")

    # 2. guided_journey_review.md
    (rep_dir / "guided_journey_review.md").write_text(
        "\n".join([
            "# COSMORA D2-E — Guided Journey Review (3 Proposed Journeys)",
            "",
            "All three journey definitions remain **`Pending`**. Final journey JSON is not emitted yet.",
            "",
            "## Journey 1 — From Stellar Evolution to Black Holes (`Pending`)",
            "- **Start → End**: `ent-sun` (The Sun) → `ent-sgr-a` (Sagittarius A*)",
            "- **Sequence**: `The Sun` → `Betelgeuse` → `Supernovae` → `Neutron Stars` → `Crab Pulsar` → `Cygnus X-1` → `Accretion Disk` → `Event Horizon` → `Sagittarius A*`",
            "- **Supporting Edges**: `edge-betelgeuse-sn`, `edge-sn-ns`, `edge-crab-pulsar-ns`, `edge-cygx1-acc`, `edge-cygx1-eh`, `edge-sgra-eh`",
            "- **Key Sources**: `src-nasa-stars`, `src-nasa-black-holes`, `src-eht`",
            "- **Weak / Missing Transitions**: Add conceptual bridge `Supernovae` → `Cygnus X-1` (stellar-mass BH formation) and distinguish the Sun (will become a white dwarf) from massive stars.",
            "- **Learning Outcome**: Understand how stellar mass determines compact remnant outcomes from white dwarfs to neutron stars and black holes.",
            "",
            "## Journey 2 — From Exoplanet Discovery to Habitability Research (`Pending`)",
            "- **Start → End**: `ent-51-peg-b` (51 Pegasi b) → `ent-jwst` (James Webb Space Telescope)",
            "- **Sequence**: `51 Pegasi b` → `HD 209458 b` → `Kepler-186f` → `TRAPPIST-1` → `TRAPPIST-1e` → `Proxima Centauri` → `Proxima Centauri b` → `K2-18 b` → `James Webb Space Telescope`",
            "- **Supporting Edges**: `edge-hd209458b-hubble`, `edge-trappist1e-host`, `edge-proximab-host`, `edge-k218b-jwst`",
            "- **Key Sources**: `src-nasa-exoplanet-archive`, `src-nasa-jwst`, `src-nasa-hubble`",
            "- **Weak / Missing Transitions**: Keep 3 model-derived composite parameters (`Proxima Cen b` radius, `51 Peg b` radius, `Kepler-186 f` mass) explicitly qualified.",
            "- **Learning Outcome**: Trace how exoplanet science progressed from hot-Jupiter detection to infrared atmospheric characterization.",
            "",
            "## Journey 3 — From Gravitational Waves to Modern Observatories (`Pending`)",
            "- **Start → End**: `ent-newton` (Isaac Newton) → `ent-m87-star` (M87*)",
            "- **Sequence**: `Isaac Newton` → `Law of Universal Gravitation` → `Albert Einstein` → `General Relativity` → `Gravitational Waves` → `LIGO` → `GW150914 Black Hole Merger` → `Kilonovae` → `Event Horizon Telescope` → `M87*`",
            "- **Supporting Edges**: `edge-newton-law`, `edge-newton-gr`, `edge-gr-einstein`, `edge-gw-gr`, `edge-ligo-gw`, `edge-gw150914-ligo`, `edge-ligo-kilonova`, `edge-m87-eht`",
            "- **Key Sources**: `src-newton-1687`, `src-einstein-1915`, `src-ligo-gw`, `src-eht-m87-2019`",
            "- **Weak / Missing Transitions**: Visual gap on `Albert Einstein`, `General Relativity`, and `Event Horizon Telescope` (currently `rejected` artwork).",
            "- **Learning Outcome**: Connect classical gravity to general relativity, gravitational-wave astronomy, and VLBI black hole imaging.",
            "",
        ]),
        encoding="utf-8",
    )

    # 3. artwork_priority_review.md
    pending_imgs = [i for i in images if i.get("artworkStatus") == "needs_review"]
    rejected_imgs = [i for i in images if i.get("artworkStatus") == "rejected"]
    approved_imgs = [i for i in images if i.get("artworkStatus") == "approved"]
    proc_imgs = [i for i in images if i.get("artworkStatus") == "procedural"]

    card_imp_by_cid = {c["canonicalId"]: c["importance"] for c in cards}
    pending_sorted = sorted(pending_imgs, key=lambda i: -card_imp_by_cid.get(i["entityId"], 0.0))

    a_lines = [
        "# COSMORA D2-E — Prioritized Artwork Review Queue",
        "",
        f"- Preserved `approved`: **{len(approved_imgs)}** (`M87*` `eso1907a`, `The Pillars of Creation` `heic1501a`)",
        f"- Preserved `procedural`: **{len(proc_imgs)}**",
        f"- **`rejected` awaiting replacement decision**: **{len(rejected_imgs)}**",
        f"- **`needs_review` prioritized by entity importance**: **{len(pending_sorted)}**",
        "",
        "## Tier 1 — Rejected D2-A Artworks (4 — Decide Procedural vs Replacement)",
        "",
        "| Entity ID | Rejected URL | Current Title | Decision |",
        "| --- | --- | --- | --- |",
    ]
    for img in rejected_imgs:
        a_lines.append(f"| `{img['entityId']}` | {img.get('originalSourceUrl') or '—'} | {img.get('sourceTitle', '')[:48]} | `Pending` |")

    a_lines.extend([
        "",
        "## Tier 2 — High-Impact Pending Artworks (Top 12 by Importance)",
        "",
        "| Entity ID | Importance | NASA Item URL | Provider / Credit | Decision |",
        "| --- | ---: | --- | --- | --- |",
    ])
    for img in pending_sorted[:12]:
        imp = card_imp_by_cid.get(img["entityId"], 0.0)
        a_lines.append(f"| `{img['entityId']}` | {imp:.2f} | {img.get('originalSourceUrl') or '—'} | {img.get('creator') or '—'} | `Pending` |")

    a_lines.extend([
        "",
        f"## Tier 3 — Remaining Pending Artworks ({max(0, len(pending_sorted) - 12)})",
        "",
    ])
    for img in pending_sorted[12:]:
        a_lines.append(f"- `{img['entityId']}` — {img.get('sourceTitle', '')[:60]} ({img.get('originalSourceUrl') or '—'}) — `Pending`")
    a_lines.append("")
    (rep_dir / "artwork_priority_review.md").write_text("\n".join(a_lines), encoding="utf-8")

    # 4. d2e_acceptance_report.md
    (rep_dir / "d2e_acceptance_report.md").write_text(
        "\n".join([
            "# COSMORA D2-E — Acceptance Report",
            "",
            f"- Priority relationships documented verbatim from D2-D: **{len(PRIORITY_IDS)} / 7** (all **`Pending`**)",
            "- Proposed guided journeys reviewed: **3 / 3** (all **`Pending`**)",
            f"- Artwork review queue organized: **{len(rejected_imgs)} rejected** + **{len(pending_sorted)} pending** (`{len(approved_imgs)} approved` & `{len(proc_imgs)} procedural` preserved)",
            "- Any approved/pending statuses modified: **No**",
            "- `data/generated/` modified: **No**",
            "- D3 started: **No**",
            "",
        ]),
        encoding="utf-8",
    )

    print(f"D2-E decision package created in {rep_dir}: 7 priority edges, 3 journeys, {len(rejected_imgs)} rejected + {len(pending_sorted)} pending artworks.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
