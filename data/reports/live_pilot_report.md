# COSMORA D1.1 — Live Pilot Enrichment Report

Executed at: `2026-12-21T22:16:27.371864+00:00`

## Actual Live Response Findings

### 1. NASA Exoplanet Archive (`exoplanet_archive`)
- `TRAPPIST-1 e` (`pscomppars`, `2299.3ms`): `pl_rade = 0.92 R_earth`, `pl_bmasse = 0.692 M_earth`, `pl_orbper = 6.101013 days`, `discoverymethod = Transit`, `disc_year = 2017`, `disc_refname` cites `Gillon et al. 2017` (`2017Natur.542..456G`).
- `TRAPPIST-1 e` (`ps`, `1587.2ms`): `pl_rade = 0.918 R_earth`, `pl_bmasse = 0.62 M_earth`, `pl_orbper = 6.099615 days`, same discovery reference.
- **Provenance finding**: Confirmed real numeric divergence between `pscomppars` and `ps`. Keeping `originalSourceField` per table is essential.

### 2. Gaia DR3 (`gaia_archive`)
- Sky-box query (`4638.1ms`) returned real source `2635476595221154048` (`ra = 346.64483165195367 deg`, `dec = -5.074898425312689 deg`, `phot_g_mean_mag = 21.487818 mag`).
- Direct lookup `fetch_source("2635476595221154048")` (`5809.6ms`) returned the exact same record.
- **Null-handling finding**: `parallax`, `parallax_error`, `pmra`, `pmdec`, and `ruwe` were `null` for this faint source. `GaiaArchiveAdapter` preserved every null and refused to compute a naive distance.

### 3. NASA Images API (`nasa_images`)
- `TRAPPIST-1` (`482.3ms`): Returned 2 live items (`PIA24371`, `PIA21751`, creator `NASA/JPL-Caltech`).
- `Voyager 1` (`494.2ms`): Returned 2 live items (`PIA17464`, `PIA16486`, creators `NASA/KSC`, `NASA/JPL-Caltech`).
- `Pillars of Creation` (`501.6ms`): Returned 2 live items (`GSFC_20171208_Archive_e000732`, `GSFC_20171208_Archive_e000842`).
- `Saturn` (`483.4ms`): Returned 2 live items (`PIA01973`, `PIA08206`).
- `Sagittarius A*` (`480.8ms`): Returned 0 items (`empty`).
- **Attribution finding**: Item `GSFC_20171208_Archive_e000732` had `copyrightNotice: null` yet its description text stated `Credit: ESO/M. Kornmesser`. Always inspect description credits, not only the `copyright` JSON field.

### 4. SIMBAD TAP (`simbad`)
- All 3 attempts failed with HTTP `404 Not Found`.

### 5. Wikidata SPARQL (`wikidata`)
- Query failed with HTTP `403 Forbidden` (User-Agent policy).

## Pilot Entity Verification Status
No existing pilot entities or illustrative edges were automatically promoted to `verified` in this phase.
- `verifiedEntityCount`: **0** / 11
- `verifiedRelationshipCount`: **0** / 10
