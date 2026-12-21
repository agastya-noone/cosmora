# COSMORA D1.1 — Live Source Audit

Executed at: `2026-12-21T22:16:27.371864+00:00`
Raw probe data: `data/reports/live_pilot_results.json`

| Source | Attempted | Successful | Failed | Adapter status |
| --- | ---: | ---: | ---: | --- |
| NASA Exoplanet Archive (`pscomppars`, `ps`) | 2 | 2 | 0 | **LIVE VERIFIED** |
| Gaia DR3 (`gaiadr3.gaia_source`) | 2 | 2 | 0 | **LIVE VERIFIED** |
| SIMBAD TAP | 3 | 0 | 3 | **FAILED (HTTP 404)** |
| NASA Images API (`images-api.nasa.gov`) | 5 | 4 | 0 | **LIVE VERIFIED** (1 empty query: `Sagittarius A*`) |
| Wikidata SPARQL (`query.wikidata.org`) | 1 | 0 | 1 | **FAILED (HTTP 403)** |

## Notes on Failed / Empty Queries

- **SIMBAD TAP (`404 Not Found`)**: All three GET queries (`Sagittarius A*`, `TRAPPIST-1`, `M16`) returned HTTP 404 against `https://simbad.cds.unistra.fr/simbad/sim-tap/sync`. Requires upstream endpoint / HTTP method verification (`POST` vs `GET` or alternate CDS mirror) before D2.
- **Wikidata SPARQL (`403 Forbidden`)**: Wikimedia's User-Agent policy blocks requests without a contact URL or email address. Update `PipelineConfig.user_agent` before retrying.
- **NASA Images API (`Sagittarius A*`, empty)**: Returned HTTP 200 with 0 items, likely due to the trailing `*` character in the search query. Other 4 queries (`TRAPPIST-1`, `Voyager 1`, `Pillars of Creation`, `Saturn`) returned live results in ~480–502ms.
