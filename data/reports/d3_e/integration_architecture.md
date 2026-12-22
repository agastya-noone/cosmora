# COSMORA D3-E — Integration Architecture

## Single Source of Truth
- Created typed read-only adapter: **`src/data/d2eDataset.ts`** importing directly from the immutable approved `data/d2_e/` snapshot (`cards.json`, `edges.json`, `sources.json`, `image_manifest.json`, `rejected_edges.json`, `journeys.json`) and `data/generated/decks.json`.
- `src/features/universe/UniverseExplorer.tsx` now mounts `new UniverseController(d2eDataset, ...)`.
- `src/features/universe/journeyData.ts` re-exports from `src/data/d2eDataset.ts` so there are **zero duplicate JSON imports or conflicting sources of truth**.
- **Rollback path**: Change the single dataset import in `UniverseExplorer.tsx` back to `cosmoraDataset` (`src/data/cosmoraData.ts`, preserved intact).
- Zero changes to `data/d2_e/`, `data/generated/`, the landing page, or `src/core/` purity.
