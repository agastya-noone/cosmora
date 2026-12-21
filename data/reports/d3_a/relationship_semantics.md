# COSMORA D3-A — Relationship Semantics

## 4-State Lifecycle (Never Collapsed to Boolean)
1. **`verified`** — Authoritative scientific edges approved via evidence review (7 in `data/d2_e/`).
2. **`proposed`** — Candidate edges awaiting human verification (64 in `data/d2_e/`).
3. **`illustrative`** — Conceptual/editorial context edges (12 in `data/d2_e/`).
4. **`rejected`** — Explicitly rejected edges retained only in the audit trail (1 in `data/d2_e/`: `edge-pluto-saturn`).

## Traversal Modes
| Mode | `verified` | `proposed` | `illustrative` | `rejected` |
| --- | :---: | :---: | :---: | :---: |
| `verified_only` | ✅ | ❌ | ❌ | ❌ |
| `exploratory` | ✅ | ✅ | ❌ | ❌ |
| `educational` | ✅ | ❌ | ✅ | ❌ |
| `full_review` | ✅ | ✅ | ✅ | ❌ *(opt-in audit flag only)* |
