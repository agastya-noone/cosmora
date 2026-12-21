# COSMORA D2-A1 — Pilot Acceptance Report

| Criterion | Status | Actual Count |
| --- | --- | --- |
| Authoritative source coverage | **Complete** | **20 / 20** pilot entities have at least one source ID |
| Scientific facts reviewed | **Reviewed** | **44** total (`12` disputed, `0` auto-verified) |
| Disputed facts preserved | **Pass** | **12 / 12** keep both `pscomppars` & `ps` values |
| Verified external catalogue IDs | **Partial** | **4 / 20** (all 4 exoplanets via live NASA Exoplanet Archive) |
| Controlled `entityType` assigned | **Complete** | **20 / 20** inside isolated `data/d2_pilot/cards.json` |
| Relationships reviewed | **Pending approval** | **17** (`10` illustrative + `7` proposed; `0` auto-verified) |
| Artwork rights & relevance | **Needs review** | **0 / 20** approved (`4` mismatches + `1` third-party credit + `1` missing flagged) |
| Merged into production (`data/generated/`) | **No** | Production snapshot untouched |

## Recommendation
D2-A1 is ready for **human editorial approval** before starting D2-B. Do **not** auto-merge `data/d2_pilot/` into production until the 4 artwork mismatches are replaced with procedural emblems or licensed media and the 12 disputed exoplanet parameters are checked against `ps` uncertainty columns.
