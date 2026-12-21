# COSMORA D1.1 — Adapter Implementation & Test Report

| Adapter | File | Offline Unit Tested | Live Tested | Live Result |
| --- | --- | --- | --- | --- |
| NASA Exoplanet Archive | `pipeline/adapters/exoplanet_archive.py` | Yes (mock invalid JSON) | Yes | **PASS** (2/2 HTTP 200) |
| Gaia DR3 Archive | `pipeline/adapters/gaia_archive.py` | Yes (mock invalid JSON) | Yes | **PASS** (2/2 HTTP 200) |
| SIMBAD TAP | `pipeline/adapters/simbad.py` | No dedicated mock test yet | Yes | **FAIL** (3/3 HTTP 404) |
| NASA Images API | `pipeline/adapters/nasa_images.py` | No dedicated mock test yet | Yes | **PASS** (4/5 OK, 1 empty) |
| Wikidata SPARQL | `pipeline/adapters/wikidata.py` | No dedicated mock test yet | Yes | **FAIL** (1/1 HTTP 403) |

## Key Engineering Observations
1. `ExoplanetArchiveAdapter` and `GaiaArchiveAdapter` correctly parse live TAP JSON responses and preserve nulls/provenance.
2. `NasaImagesAdapter` works reliably (~490ms) but should strip/normalize `*` in search queries and parse inline `Credit:` lines inside item descriptions.
3. `SimbadAdapter` requires endpoint/method investigation for HTTP 404 before Phase D2.
4. `WikidataAdapter` requires a compliant `User-Agent` header containing a contact URL or email per Wikimedia policy.
