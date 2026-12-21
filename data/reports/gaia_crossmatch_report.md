# COSMORA D1.2 — Gaia DR3 Cross-Match Validation Report

## Summary
Candidate Gaia DR3 source **`2635476595221154048`** (retrieved during the D1.1 sky-box query around `TRAPPIST-1`) is **NOT assigned** to `cosmora:exoplanet-system/trappist-1`.

| Field | Value |
| --- | --- |
| Target Entity | `TRAPPIST-1` (`cosmora:exoplanet-system/trappist-1`) |
| Candidate Gaia DR3 Source | `2635476595221154048` |
| Candidate RA / Dec (ICRS) | `346.64483165195367°`, `-5.074898425312689°` |
| Candidate Photometry | `phot_g_mean_mag = 21.487818 mag` |
| Parallax / Error / Proper Motion / RUWE | `null` |
| Cross-Match Radius | `5.0"` |
| Coordinate Epoch | `J2016.0` |
| D1.2 Live Cross-Match Status | `missing_coords` (Exoplanet Archive reference query returned no row within 8s probe timeout) |

## Enforcement Implemented
- Added `pipeline/normalization/crossmatch.py` with great-circle Haversine `angular_separation_arcsec()` and `validate_crossmatch()`.
- Rejects candidates outside `radius_arcsec`.
- Flags multiple candidates within `radius_arcsec` as `ambiguous` (`selected = None`) for manual human review.
- Refuses to assign any Gaia source based solely on a broad sky-box query.
- Offline unit tests verify exact `0"`, `3600"` (1° dec), single match, ambiguous double match, and broad sky-box rejection (`> 100"` separation).
