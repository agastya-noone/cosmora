# COSMORA D3-B — Guided Journey Runtime Architecture

- **Data source**: Read-only static bundle imports from `data/d2_e/{cards,edges,sources,journeys}.json` inside `src/features/universe/journeyData.ts` (zero live external API calls; zero mutations to `data/d2_*` or `data/generated/`).
- **UI**: `GuidedJourneyDrawer.tsx` integrated into the existing `UniverseExplorer.tsx` and `UniverseNavigation.tsx` — single Three.js renderer, single scene, zero duplicate canvases.
- **Routing**: Extends existing hash routing in `src/App.tsx` to support `#universe/journey/<id>` alongside `#universe` (browser back/forward + refresh preserved).
- **Branch safety**: Multi-branch journeys (Journey 1 & Journey 3) never silently auto-select a branch; the user explicitly chooses a scientific pathway.
- **Status clarity**: `verified`, `proposed`, and `illustrative` transition badges are visually distinct; `rejected` edges (`edge-pluto-saturn`) are strictly excluded.
