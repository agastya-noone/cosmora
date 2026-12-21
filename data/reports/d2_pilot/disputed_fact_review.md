# COSMORA D2-A1 — Disputed Fact Review (12 Facts)

All 12 disputed facts arise from comparing NASA Exoplanet Archive's **composite** table (`pscomppars`) against a single row from the **published-parameter** table (`ps`). **Neither value was overwritten**; both remain preserved in `data/d2_pilot/cards.json`.

## Root Cause of Divergence
1. **`pscomppars`** aggregates preferred or **model-derived** parameters (e.g., mass–radius relations) across multiple papers, which is why `pl_rade` / `pl_bmasse` are populated there even when the single `ps` row is `null`.
2. **`ps`** reflects a single published study's reported values. Where `ps` had a non-null alternative, it differs slightly due to updated orbital fits, radial-velocity baseline length, or differing host-star mass assumptions.

| Entity | Field | `pscomppars` Value | `ps` Value | Reference | Disposition |
| --- | --- | --- | --- | --- | --- |
| TRAPPIST-1e | `planet_radius` | `0.92 R_earth` | `0.918 R_earth` | `Gillon et al. 2017` (`2017Natur.542..456G`) | Keep `disputed`; inspect uncertainties |
| TRAPPIST-1e | `planet_mass` | `0.692 M_earth` | `0.62 M_earth` | `Gillon et al. 2017` (`2017Natur.542..456G`) | Keep `disputed`; inspect uncertainties |
| TRAPPIST-1e | `orbital_period` | `6.101013 d` | `6.099615 d` | `Gillon et al. 2017` (`2017Natur.542..456G`) | Keep `disputed`; inspect uncertainties |
| Proxima Centauri b | `planet_radius` | `1.02 R_earth` | `null` | `Anglada-Escudé et al. 2016` (`2016Natur.536..437A`) | Derived radius in composite only — `disputed` |
| Proxima Centauri b | `planet_mass` | `1.055 M_earth` | `1.07 M_earth` | `Anglada-Escudé et al. 2016` (`2016Natur.536..437A`) | Keep `disputed`; minimum mass (`m sin i`) check needed |
| Proxima Centauri b | `orbital_period` | `11.18465 d` | `11.1868 d` | `Anglada-Escudé et al. 2016` (`2016Natur.536..437A`) | Keep `disputed`; inspect uncertainties |
| 51 Pegasi b | `planet_radius` | `14.1 R_earth` | `null` | `Mayor & Queloz 1995` (`1995Natur.378..355M`) | Derived radius in composite only — `disputed` |
| 51 Pegasi b | `planet_mass` | `193.87532827 M_earth` | `150.009 M_earth` | `Mayor & Queloz 1995` (`1995Natur.378..355M`) | Keep `disputed`; inclination/mass convention check |
| 51 Pegasi b | `orbital_period` | `4.2307966 d` | `4.230785 d` | `Mayor & Queloz 1995` (`1995Natur.378..355M`) | Keep `disputed`; inspect uncertainties |
| Kepler-186f | `planet_radius` | `1.17 R_earth` | `null` | `Quintana et al. 2014` (`2014Sci...344..277Q`) | Missing in returned `ps` row — `disputed` |
| Kepler-186f | `planet_mass` | `1.71 M_earth` | `null` | `Quintana et al. 2014` (`2014Sci...344..277Q`) | Derived mass in composite only — `disputed` |
| Kepler-186f | `orbital_period` | `129.9441 d` | `129.942511215 d` | `Quintana et al. 2014` (`2014Sci...344..277Q`) | Keep `disputed`; inspect uncertainties |

**Summary**: 12 / 12 reviewed; **0** auto-resolved without per-parameter uncertainty columns (`pl_radeerr1/2`, `pl_bmasseerr1/2`, `pl_orbpererr1/2`) from `ps`.
