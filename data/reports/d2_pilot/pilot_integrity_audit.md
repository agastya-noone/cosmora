# COSMORA D2-A2 — Pilot Integrity Audit

## Root Cause of the 20-vs-11 Validation Discrepancy
- `data/d2_pilot/cards.json` contains **20 pilot cards** (alongside `17` edges, `14` sources, and now `20` image records).
- Previously, `python -m pipeline.cli validate` hardcoded `build_pilot_records(...)`, which builds and validates the **original 11-card prototype snapshot** (`PILOT_CARDS_META`), **NOT** `data/d2_pilot/`.
- No records were silently deleted, overwritten, or filtered inside `data/d2_pilot/`.

## Repair Implemented
- Added explicit `--dir <path>` option to `python -m pipeline.cli validate` (`validate_directory()` in `tools/data_pipeline/pipeline/cli.py`).
- Default `python -m pipeline.cli validate` remains unchanged (still validates the 11-card prototype snapshot).
- Running `python -m pipeline.cli validate --dir data/d2_pilot` validates the exact isolated 20-card D2-A2 pilot.
- Added regression test `tests/test_d2a2_integrity.py::test_d2_pilot_explicit_validation_counts_20_cards`.

## Exact Input Paths & Counts
| Snapshot | Path | Cards | Edges | Sources | Image Records |
| --- | --- | ---: | ---: | ---: | ---: |
| Prototype default | `PILOT_CARDS_META` / `data/generated/` | 11 | 10 | 6 | 11 |
| **Isolated D2-A2 pilot** | **`data/d2_pilot/`** | **20** | **17** | **14** | **20** |
