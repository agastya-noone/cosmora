# COSMORA D3-C1 — Interaction Polish & Final Acceptance Report

## Files Modified
- `src/features/universe/UniverseExplorer.tsx` — Hide floating bottom-right zoom/reset bar cleanly while `GuidedJourneyDrawer` or `PullAThreadDrawer` is open (`!journeysOpen && !threadOpen`); restores automatically on close.
- `src/features/universe/journeyData.ts` — Added `TRAVERSAL_MODE_LABELS` and `formatNoPathMessage()` resolving entity display names and friendly mode labels.
- `src/features/universe/components/PullAThreadDrawer.tsx` — Replaced raw internal ID no-path text with `formatNoPathMessage(startId, endId, mode)`.
- `src/features/universe/components/SelectedEntityPanel.tsx` — Surfaced **Structured Facts & Units** (including `unavailable` and `disputed` indicators) and top-level **Scientific Caveats** independently of relationship expansion.
- `src/features/universe/components/DeckFilterPanel.tsx` — Replaced `truncate` with wrapping `break-words` and `title={deck.title}` so full deck titles (including `Physicists & Laws of the Universe`) remain readable without horizontal overflow.
- `src/core/__tests__/scientificExploration.test.ts` — Added regression test for `formatNoPathMessage()` (display names, friendly mode labels, zero leaked internal IDs, missing-entity fallback).

## Browser & Mobile Verification Note
- Live Chrome DevTools inspection (`DevToolsActivePort`) was unavailable in this session; mobile viewport rendering, DevTools console logs, and interactive clicks should be spot-checked locally via `pnpm dev` → `#universe` (suggested mobile width: `390×844`).

## Preservation Confirmed
- `data/d2_e/`, `data/d2_*`, `data/generated/`, landing page, Three.js renderer, and `src/core/` purity untouched.
- D3-D not started.
