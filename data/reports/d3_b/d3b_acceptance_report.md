# COSMORA D3-B — Acceptance Report

- Guided Journey discovery & player integrated into `UniverseExplorer` (`src/features/universe/components/GuidedJourneyDrawer.tsx`).
- Direct hash routing (`#universe/journey/<id>`), back/forward sync, and Escape dismissal implemented while preserving existing landing page and hash routing.
- Single Three.js renderer reused; `data/d2_*` and `data/generated/` untouched; zero live API calls added to the frontend.
- D3-B unit tests added (`src/core/__tests__/journeyRuntime.test.ts`), including explicit graph directionality and rejected-edge exclusion checks.
- D3-C not started.
