# COSMORA D2-A1 — Final Relationship Review (17 Edges)

- **10 preserved original illustrative edges**: kept strictly separate and marked `isIllustrative: true`, `verificationStatus: "needs_review"`.
- **7 proposed D2-A edges**: `verificationStatus: "needs_review"` (none auto-promoted to `verified`).

## Group A: Original Illustrative Edges (10)
| Edge ID | Source → Target | Type | Evidence | Supporting Source | Status |
| --- | --- | --- | --- | --- | --- |
| `edge-sgr-eht` | `ent-sgr-a` → `ent-eht` | `observed_by` | `curated_context` | `src-eht` | `needs_review` (illustrative) |
| `edge-eht-gr` | `ent-eht` → `ent-general-relativity` | `associated_with` | `curated_context` | `src-eht` | `needs_review` (illustrative) |
| `edge-gr-einstein` | `ent-general-relativity` → `ent-einstein` | `discovered_by` | `historical` | `src-einstein-1915` *(added in D2-A1)* | `needs_review` (illustrative) |
| `edge-neutron-gw` | `ent-neutron-stars` → `ent-grav-waves` | `associated_with` | `curated_context` | `src-ligo-gw` | `needs_review` (illustrative) |
| `edge-gw-gr` | `ent-grav-waves` → `ent-general-relativity` | `predicted_by` | `theoretical` | `src-ligo-gw` | `needs_review` (illustrative) |
| `edge-saturn-voyager` | `ent-saturn` → `ent-voyager-1` | `observed_by` | `historical` | `src-nasa-voyager` | `needs_review` (illustrative) |
| `edge-voyager-mw` | `ent-voyager-1` → `ent-milky-way` | `located_in` | `curated_context` | `src-nasa-voyager` | `needs_review` (illustrative) |
| `edge-mw-sgr` | `ent-milky-way` → `ent-sgr-a` | `part_of` | `curated_context` | `src-eht` | `needs_review` (illustrative) |
| `edge-mw-pillars` | `ent-milky-way` → `ent-pillars` | `part_of` | `curated_context` | `src-esa-pillars` | `needs_review` (illustrative) |
| `edge-mw-trappist` | `ent-milky-way` → `ent-trappist-1` | `part_of` | `curated_context` | `src-nasa-trappist` | `needs_review` (illustrative) |

## Group B: Proposed D2-A Edges (7)
| Edge ID | Source → Target | Type | Evidence | Supporting Source | Status |
| --- | --- | --- | --- | --- | --- |
| `edge-m87-eht` | `ent-m87-star` → `ent-eht` | `observed_by` | `direct_observation` | `src-eht-m87-2019` *(updated)* | `needs_review` |
| `edge-trappist1e-host` | `ent-trappist-1e` → `ent-trappist-1` | `orbits` | `published_research` | `src-nasa-exoplanet-archive` | `needs_review` |
| `edge-proximab-host` | `ent-proxima-b` → `ent-proxima-centauri` | `orbits` | `published_research` | `src-nasa-exoplanet-archive` | `needs_review` |
| `edge-titan-saturn` | `ent-titan` → `ent-saturn` | `orbits` | `direct_observation` | `src-nasa-voyager` | `needs_review` |
| `edge-titan-voyager` | `ent-titan` → `ent-voyager-1` | `observed_by` | `historical` | `src-nasa-voyager` | `needs_review` |
| `edge-proxima-mw` | `ent-proxima-centauri` → `ent-milky-way` | `located_in` | `curated_context` | `src-cosmora-editorial` | `needs_review` (illustrative) |
| `edge-sun-mw` | `ent-sun` → `ent-milky-way` | `located_in` | `curated_context` | `src-cosmora-editorial` | `needs_review` (illustrative) |
