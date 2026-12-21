# COSMORA D1.2 — Live Source Audit

Executed at: `2026-12-21T22:25:12.615561+00:00`
Raw results: `data/reports/live_pilot_d12_results.json`

| Source | Attempted | Successful | Failed | Adapter Status |
| --- | ---: | ---: | ---: | --- |
| NASA Exoplanet Archive (from D1.1) | 2 | 2 | 0 | **LIVE VERIFIED** |
| Gaia DR3 Archive (from D1.1) | 2 | 2 | 0 | **LIVE VERIFIED** (cross-match gated) |
| NASA Images API (D1.2 repaired) | 5 | 5 | 0 | **LIVE VERIFIED** (`Sagittarius A*` → `Sagittarius A` fixed) |
| SIMBAD TAP (`/capabilities`) | 3 | 0 | 3 | **BLOCKED UPSTREAM** (CDS 404, CfA ReadTimeout @ 8s, IDIA ConnectTimeout @ 8s) |
| Wikidata SPARQL (`query` & `query-next`) | 1 (2 endpoints) | 0 | 1 | **EXTERNALLY GATED (HTTP 403)** — set `COSMORA_CONTACT` env var |

## Key Observations
- **NASA Images API**: **5/5 queries returned live items.** Query normalization automatically resolved `Sagittarius A*` → `Sagittarius A` (`GSFC_20171208_Archive_e000137`, `9809529`). Inline credit extraction captured `ESO/M. Kornmesser` and `NASA, ESA, and the Hubble Heritage Team (STScI/AURA)` separately from `copyrightNotice`.
- **SIMBAD TAP**: Mirror fallback and GET/POST support are implemented and unit-tested offline. Live `/capabilities` checks at `8s` timeout yielded HTTP 404 HTML on `simbad.cds.unistra.fr`, `ReadTimeout` on `simbad.cfa.harvard.edu`, and `ConnectTimeout` on `simbad.idia.ac.za`. No empty or failed response was treated as a match.
- **Wikidata SPARQL**: Both `query.wikidata.org/sparql` and `query-next.wikidata.org/sparql` returned HTTP `403 Forbidden` when `COSMORA_CONTACT` is unset. No personal contact details were invented or hardcoded into the repository.
