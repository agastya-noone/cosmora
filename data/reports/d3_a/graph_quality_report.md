# COSMORA D3-A — Graph Quality Report (Validated Against `data/d2_e/`)

- Total entities: **60**
- Relationship status distribution: `verified = 7`, `illustrative = 12`, `proposed = 64`, `rejected = 1`
- Isolated entities in `full_review` mode: **0**
- `edge-pluto-saturn` (`rejected`) strictly excluded from all normal traversal modes.
- `verifiedDegree` tracked separately from total degree in `computeGraphAnalytics()` so illustrative edges are never mistaken for verified scientific connectivity.
