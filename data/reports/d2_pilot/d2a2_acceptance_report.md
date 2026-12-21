# COSMORA D2-A2 — Acceptance Report

## Pilot Counts (Validated via `python -m pipeline.cli validate --dir data/d2_pilot`)
- Cards: **20**
- Edges: **17** (10 original illustrative + 7 proposed; 0 auto-verified)
- Sources: **14** (20/20 cards have at least one authoritative source)
- Image records: **20** (`0` approved, `15` needs_review, `4` rejected, `1` procedural)
- Final `entityType` vocabulary: **9 types** (includes `physical_concept`)
- Production `data/generated/` modified: **No**
- D2-B started: **No**

## Unresolved Decisions for Human Review
1. Approve or replace the **15 `needs_review` artworks** (including official CC BY 4.0 candidates `eso1907a` for `M87*` and `heic1501a` for `The Pillars of Creation`).
2. Confirm procedural emblems vs cleared portraits/concepts for the **4 `rejected` artworks** (`Albert Einstein`, `General Relativity`, `Proxima Centauri b`, `Event Horizon Telescope`).
3. Review per-parameter uncertainty columns (`ps`) before resolving the **12 disputed exoplanet facts**.
