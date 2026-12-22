# COSMORA D3-G2-F1 — Contextual Discovery Hint Collision Fix

Date: 2026-12-22
Status: Implemented & automated checks passed; **live browser visual verification pending manual inspection** (Chrome DevTools remote debugging unavailable in this environment).

## Root Cause

In `ContextualDiscoveryHint.tsx`, the hint (`max-w-[460px]`) used `mx-auto` across the full width of `<main>`, ignoring the open right-side `SelectedEntityPanel` (`360px` wide) and the desktop left-side `DeckFilterPanel` (`272px` wide). When an entity was selected, the `FOLLOW A CONNECTION` hint centered across the full viewport and its right edge slightly overlapped the left edge of `SelectedEntityPanel`.

## Exact File Changed

- [ContextualDiscoveryHint.tsx](file:///c:/Users/AGASTYA/OneDrive/Desktop/COSMORA/src/features/universe/components/ContextualDiscoveryHint.tsx)
  - Wrapped the hint in a `pointer-events-none hidden w-full sm:flex` container.
  - When `hasSelectedEntity` is `true`, applied `sm:pr-[376px] lg:pl-[288px]` (reserving `360px` + `16px` gap on the right for `SelectedEntityPanel`, and `272px` + `16px` gap on the left at `lg:` for `DeckFilterPanel`), so `mx-auto` centers the hint strictly within the remaining free viewport space.
  - When `hasSelectedEntity` is `false`, no extra padding is applied, preserving exact bottom-center positioning.
  - On narrow mobile viewports (`< 640px`), the hint remains hidden (`hidden sm:flex`) so it never crowds mobile controls or the mobile `SelectedEntityPanel`.
  - Preserved hint sequence, dismissal (`×`), `role="status"` / `aria-live="polite"`, keyboard focus, and reduced-motion behavior.

No changes were made to:
- 3D renderer, graph layout, or `SelectedEntityPanel` dimensions
- Discovery semantics or hint progression
- Search, Pull a Thread, or Guided Journeys
- `data/d2_e/` or `data/generated/`

## Responsive Clearance Math

- `1440px` desktop (both panels open): `1400 - 288 - 376 = 736px` free band → `460px` hint centered with `138px` side margin.
- `1280px` desktop (both panels open): `1240 - 288 - 376 = 576px` free band → `460px` hint centered with `58px` side margin.
- `1024px` (`lg:`) (both panels open): `984 - 288 - 376 = 320px` free band → hint wraps cleanly inside `320px` with `16px` gap from both panels.
- `768px` (`sm:`–`md:`, right panel only): `728 - 376 = 352px` free band → hint sits cleanly left of `SelectedEntityPanel`.
- `< 640px` (mobile): hint hidden (`hidden sm:flex`), zero overlap.

## Automated Verification Results

- `pnpm test`: **PASSED** (`9` test files, `47` tests passed in `508ms`).
- `pnpm exec tsc --noEmit`: **PASSED** (exit code `0`, `0` errors).
- `pnpm run build`: **PASSED** (`vite build` in `620ms`):
  - `dist/assets/index-BXurB1B3.css` — `60.37 kB` (gzip `11.23 kB`)
  - `dist/assets/index-BJTXtaAz.js` — `233.41 kB` (gzip `72.92 kB`)
  - `dist/assets/UniverseExplorer-Dk_xRssa.js` — `830.60 kB` (gzip `186.52 kB`)

## Live Browser Verification

> **Not executed** in this environment because Chrome DevTools remote debugging (`DevToolsActivePort`) is unavailable.

Please manually confirm at `http://localhost:8443/#universe`:
- Hint with no entity selected (bottom-center).
- Hint with `SelectedEntityPanel` open at `1024px`, `1280px`, and `1440px` (zero overlap with either panel).
- Hint disappearing after expanding or following a connection.
- Panel closing and reopening (hint smoothly returns to bottom-center when closed).
- Mobile (`390×844`): hint hidden and no overlapping controls.
