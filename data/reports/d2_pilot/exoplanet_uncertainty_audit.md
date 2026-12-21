# COSMORA D2-A3 — Exoplanet Uncertainty Audit

Retrieved live at: `2026-12-21T22:41:33.430149+00:00`
Raw JSON: `data/reports/d2_pilot/exoplanet_uncertainties_raw.json`

All 12 previously flagged disputed facts were audited against NASA Exoplanet Archive `ps` (`default_flag = 1`) and `pscomppars`. **No existing values in `data/d2_pilot/cards.json` were silently overwritten.**

## Summary by Planet

### 1. `TRAPPIST-1 e`
- `ps` (`default_flag=1`) ref: **Agol et al. 2021** (`2021PSJ.....2....1A`)
- `pscomppars` discovery ref: **Gillon et al. 2017** (`2017Natur.542..456G`)
- Notice: D2-A queried `ps` without `default_flag=1` and picked up an earlier published row (`0.918`, `0.62`, `6.099615`).

| Parameter | `ps_default` (Agol 2021) | `pscomppars` | Earlier D2-A `ps` row | Diagnosis | Recommendation |
| --- | --- | --- | --- | --- | --- |
| `planet_radius` | `0.92 +0.013/-0.012 R_earth` | `0.92 +0.013/-0.012 R_earth` | `0.918 R_earth` | Different published solution | Recommend `0.92 (+0.013/-0.012)` (Agol 2021) upon human approval |
| `planet_mass` | `0.692 ± 0.022 M_earth` | `0.692 ± 0.022 M_earth` | `0.62 M_earth` | Different published solution | Recommend `0.692 ± 0.022` (Agol 2021) upon human approval |
| `orbital_period` | `6.101013 ± 0.000035 d` | `6.101013 ± 0.000035 d` | `6.099615 d` | Different published solution | Recommend `6.101013 ± 0.000035 d` (Agol 2021) upon human approval |

### 2. `Proxima Cen b`
- `ps` (`default_flag=1`) ref: **Suárez Mascareño et al. 2025** (`2025A&A...700A..11M`)
- `pscomppars` discovery ref: **Anglada-Escudé et al. 2016** (`2016Natur.536..437A`)

| Parameter | `ps_default` | `pscomppars` | Earlier D2-A `ps` row | Diagnosis | Recommendation |
| --- | --- | --- | --- | --- | --- |
| `planet_radius` | `null` | `1.02 R_earth` (no err) | `null` | **Missing uncertainty / model-derived** in composite table | Do **not** display as measured radius; keep `unresolved` / mark estimated |
| `planet_mass` | `1.055 ± 0.055 M_earth` | `1.055 ± 0.055 M_earth` | `1.07 M_earth` | Different published solution | Pending human choice (`1.055 ± 0.055` default vs `1.07` earlier) |
| `orbital_period` | `11.18465 ± 0.00053 d` | `11.18465 ± 0.00053 d` | `11.1868 d` | Different published solution | Pending human choice (`11.18465 ± 0.00053 d`) |

### 3. `51 Peg b`
- `ps` (`default_flag=1`) ref: **Cont et al. 2026** (`2026A&A...710A.345C`)
- `pscomppars` discovery ref: **Mayor & Queloz 1995** (`1995Natur.378..355M`)

| Parameter | `ps_default` | `pscomppars` | Earlier D2-A `ps` row | Diagnosis | Recommendation |
| --- | --- | --- | --- | --- | --- |
| `planet_radius` | `null` | `14.1 R_earth` (no err) | `null` | **Missing uncertainty / model-derived** in composite table | Do **not** display as measured radius; keep `unresolved` |
| `planet_mass` | `193.875 +19.070/-15.891 M_earth` | `193.875 +19.070/-15.891 M_earth` | `150.009 M_earth` | Different published solution (`m` vs `m sin i` convention) | Pending human review of Cont et al. 2026 vs Mayor & Queloz 1995 |
| `orbital_period` | `4.2307966 ± 2.7e-6 d` | `4.2307966 ± 2.7e-6 d` | `4.230785 d` | Different published solution | Pending human choice |

### 4. `Kepler-186 f`
- `ps` (`default_flag=1`) ref: **Torres et al. 2015** (`2015ApJ...800...99T`)
- `pscomppars` discovery ref: **Quintana et al. 2014** (`2014Sci...344..277Q`)

| Parameter | `ps_default` | `pscomppars` | Earlier D2-A `ps` row | Diagnosis | Recommendation |
| --- | --- | --- | --- | --- | --- |
| `planet_radius` | `1.17 ± 0.08 R_earth` | `1.17 ± 0.08 R_earth` | `null` | Resolved match across `ps_default` & `pscomppars` | Recommend `1.17 ± 0.08 R_earth` (Torres 2015) upon human approval |
| `planet_mass` | `null` | `1.71 M_earth` (no err) | `null` | **Missing uncertainty / model-derived** in composite table | Do **not** display as measured mass; keep `unresolved` |
| `orbital_period` | `129.9441 +0.0013/-0.0012 d` | `129.9441 +0.0013/-0.0012 d` | `129.942511215 d` | Different published solution | Recommend `129.9441 (+0.0013/-0.0012) d` upon human approval |

## Rollup
- Disputed facts examined: **12 / 12**
- Clearly explained by older `ps` row without `default_flag=1`: **9 / 12**
- Model-derived composite values lacking uncertainties (`null` in `ps_default`): **3 / 12** (`Proxima Cen b` radius, `51 Peg b` radius, `Kepler-186 f` mass)
- Automatically changed in `cards.json`: **0 / 12** (all remain pending human decision)
