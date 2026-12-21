# COSMORA D2-A3 — Human Approval Checklist

Allowed decision states: `Pending` | `Approved` | `Rejected` | `Deferred`.
**All decisions remain `Pending` until explicitly approved by the user.**

## A. Artwork Decisions
- [x] `Approved` (2026-12-22) — Approve **ESO/EHT `eso1907a`** (CC BY 4.0; Credit: *EHT Collaboration*) for **M87\***
- [x] `Approved` (2026-12-22) — Approve **ESA/Hubble `heic1501a`** (CC BY 4.0; Credit: *NASA, ESA/Hubble and the Hubble Heritage Team*) for **The Pillars of Creation**
- [ ] `Pending` — Confirm procedural emblems for the **4 rejected candidates** (`Albert Einstein`, `General Relativity`, `Proxima Centauri b`, `Event Horizon Telescope`)
- [ ] `Pending` — Confirm procedural emblem for **51 Pegasi b**
- [ ] `Pending` — Complete rights/relevance review for remaining **13 `needs_review`** NASA image candidates (including historical accuracy check on `PIA17995` for Gravitational Waves)

## B. Exoplanet Measurement Decisions
- [ ] `Pending` — `TRAPPIST-1 e`: adopt `ps_default` (**Agol et al. 2021**: `0.92 +0.013/-0.012 R_earth`, `0.692 ± 0.022 M_earth`, `6.101013 ± 0.000035 d`) as display values while retaining `Gillon et al. 2017`
- [ ] `Pending` — `Proxima Cen b`: keep `pl_rade = null` in measured view (do not show `1.02` composite without error); decide default mass/period (**Suárez Mascareño et al. 2025**)
- [ ] `Pending` — `51 Peg b`: keep `pl_rade = null` in measured view; review **Cont et al. 2026** vs **Mayor & Queloz 1995** mass convention (`m` vs `m sin i`)
- [ ] `Pending` — `Kepler-186 f`: adopt `1.17 ± 0.08 R_earth` & `129.9441 +0.0013/-0.0012 d` (**Torres et al. 2015**); keep `pl_bmasse = null` in measured view

## C. Remaining Source & Relationship Decisions
- [ ] `Pending` — Sign off on the **6 newly attached sources** (`src-eht-m87-2019`, `src-nasa-proxima`, `src-nasa-sun`, `src-nasa-andromeda`, `src-nasa-titan`, `src-einstein-1915`)
- [ ] `Pending` — Review **10 original illustrative edges** and **7 proposed D2-A edges** for promotion from `needs_review` to `verified`

## D. Production Merge Readiness
- [ ] `Pending` — Authorize merging `data/d2_pilot/` into `data/generated/` (currently **blocked** until A, B, and C are resolved)
- [x] `Approved` (2026-12-22) — Authorize starting **Phase D2-B** (isolated in `data/d2_b/`)
