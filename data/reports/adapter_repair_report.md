# COSMORA D1.2 — Adapter Repair Report

| Adapter | Repairs Implemented | Offline Tests | Live Status |
| --- | --- | --- | --- |
| `SimbadAdapter` | Configurable mirror list (`cds.unistra.fr`, `cfa.harvard.edu`, `idia.ac.za`), `/capabilities` probe, `GET`+`POST` fallback, provenance tracking, strict empty-result handling | Mirror fallback, POST fallback, empty results (**PASS**) | Upstream blocked (CDS 404, CfA/IDIA timeout @ 8s) |
| `WikidataAdapter` | Env-driven `COSMORA_CONTACT` User-Agent (no hardcoded personal details), `query` + `query-next` mirror endpoints, `Retry-After` on HTTP 429, explicit 403/503 error messages | UA header, mirror fallback, 429 & 403 handling (**PASS**) | HTTP 403 until `COSMORA_CONTACT` is set |
| `NasaImagesAdapter` | Safe query normalization (`Sagittarius A*` → `Sagittarius A`), inline `Credit:` regex extractor stored separately from `copyrightNotice`, `requiresLicenseReview` kept `true` | Normalization, fallback, credit extraction (**PASS**) | **PASS (5/5 OK)** |
| `GaiaArchiveAdapter` + `crossmatch.py` | Spherical Haversine angular separation (arcsec), configurable radius, epoch & error preservation, ambiguous match flagging, sky-box false-match rejection | 0"/3600" math, match, ambiguous, rejection (**PASS**) | **PASS** (sky-box source NOT assigned) |
