# COSMORA D2-D — Guided Journey Feasibility (60-Entity Corpus)

No final journeys were created in D2-D. Below is the feasibility evaluation across the current 60 curated entities.

## 1. From Stellar Evolution to Black Holes
- **Path**: `The Sun` → `Betelgeuse` → `Supernovae` → `Neutron Stars` → `Crab Pulsar` → `Cygnus X-1` → `Accretion Disk` → `Event Horizon` → `Sagittarius A*`
- **Status**: **Strong** (all nodes present in `data/d2_d/`).
- **Gap / note**: Direct edge `Betelgeuse` → `The Sun` isn't needed; add a conceptual bridge `Supernovae` → `Cygnus X-1` (or stellar-mass black hole formation) if desired in D3.

## 2. From Exoplanet Discovery to Habitability Research
- **Path**: `51 Pegasi b` → `HD 209458 b` → `Kepler-186f` → `TRAPPIST-1` → `TRAPPIST-1e` → `Proxima Centauri` → `Proxima Centauri b` → `K2-18 b` → `James Webb Space Telescope`
- **Status**: **Feasible** (all 9 nodes exist; 11/12 exoplanets have live `ps` `default_flag = 1` data).
- **Gap / note**: Resolve 3 composite-only values lacking uncertainties (`Proxima Cen b` radius, `51 Peg b` radius, `Kepler-186 f` mass) before displaying prominently.

## 3. From Gravitational Waves to Modern Observatories
- **Path**: `Isaac Newton` → `Law of Universal Gravitation` → `Albert Einstein` → `General Relativity` → `Gravitational Waves` → `LIGO` → `GW150914 Black Hole Merger` → `Kilonovae` → `Event Horizon Telescope` → `M87*`
- **Status**: **Strong** (rich cross-deck path spanning Physics, Phenomena, Black Holes, and Observatories).
- **Gap / note**: `Albert Einstein`, `General Relativity`, and `Event Horizon Telescope` artwork remain `rejected` pending procedural emblems or cleared photos.
