# COSMORA — D2-A Final Sign-Off Report

Sign-off date: **2026-12-22**
Reference snapshot: **`data/d2_pilot/`** (preserved as benchmark; **NOT** merged into `data/generated/`).

## Verified Counts
- **Entities**: `20` (all 8 decks; all 20 have authoritative sources)
- **Relationships**: `17` (`10` **illustrative** + `7` **proposed**; `0` auto-verified)
- **Sources**: `14`
- **Artwork records**: `20`
  - `approved`: **2** (`M87*` — `eso1907a`, CC BY 4.0; `The Pillars of Creation` — `heic1501a`, CC BY 4.0)
  - `needs_review`: **13**
  - `rejected`: **4** (`Albert Einstein`, `General Relativity`, `Proxima Centauri b`, `Event Horizon Telescope`)
  - `procedural`: **1** (`51 Pegasi b`)
- **Exoplanet facts**:
  - `9` reconciled via permanent `ps` `default_flag = 1` query rule (preserving discovery refs)
  - `3` qualified/unresolved (no uncertainties in `pscomppars`, `null` in `ps_default`): `Proxima Cen b` radius, `51 Peg b` radius, `Kepler-186 f` mass

## Permanent Adapter Fix Verified
`ExoplanetArchiveAdapter` now enforces `default_flag = 1` inside every default `ps` SQL query, supports `include_alternates=True` for alternate published solutions, and leaves `pscomppars` unmodified.
