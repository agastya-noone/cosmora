# COSMORA D2-D — Relationship Adjudication Report

- Total relationships adjudicated: **84**
- Active edges retained in `data/d2_d/edges.json`: **83**
  - `illustrative`: **12**
  - `proposed`: **71**
  - `verified`: **0** *(none auto-promoted)*
- Explicitly **`rejected`**: **1** *(preserved in `data/d2_d/rejected_edges.json`)*

## Explicit Rejection Recorded (2026-12-22)
- **`edge-pluto-saturn`** (`ent-pluto` → `ent-saturn`, `associated_with`)
  - Reason: *Thematic similarity alone ('outer Solar System architectural zones') is not sufficient scientific evidence for a relationship.*
  - Preserved in audit trail: **Yes** (`data/d2_d/rejected_edges.json`).

## High-Priority Proposed Candidates Ready for Human Sign-Off
- `edge-m87-eht`: `ent-m87-star` → `ent-eht` (`observed_by`, `src-eht-m87-2019`)
- `edge-trappist1e-host`: `ent-trappist-1e` → `ent-trappist-1` (`orbits`, `src-nasa-exoplanet-archive`)
- `edge-proximab-host`: `ent-proxima-b` → `ent-proxima-centauri` (`orbits`, `src-nasa-exoplanet-archive`)
- `edge-titan-saturn`: `ent-titan` → `ent-saturn` (`orbits`, `src-nasa-voyager`)
- `edge-europa-jupiter`: `ent-europa` → `ent-jupiter` (`orbits`, `src-nasa-europa`)
- `edge-enceladus-saturn`: `ent-enceladus` → `ent-saturn` (`orbits`, `src-nasa-enceladus`)
- `edge-gw150914-ligo`: `ent-gw150914` → `ent-ligo` (`observed_by`, `src-ligo-gw`)
