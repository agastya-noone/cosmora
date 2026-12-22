# COSMORA D3-F1-R1 — Landing Page Mobile Header Layout Correction

Date: 2026-12-22
Status: Code fix implemented & automated checks passed; **live browser verification pending manual review** (Chrome DevTools unavailable).

## Root Cause Found

The D3-F1 attempt failed live mobile verification because of a Tailwind CSS v4 utility cascade conflict on the desktop header CTA button in `src/App.tsx`:

- `outline` extends `action`, which includes `inline-flex`.
- The button combined `${outline}` with `hidden` and `lg:inline-flex`.
- In the compiled stylesheet (`dist/assets/index-BLK-f-6e.css`), both `.hidden` and `.inline-flex` have equal specificity in `@layer utilities`, and `.inline-flex` appears **after** `.hidden`:
  - `.hidden{display:none}` → offset `10868`
  - `.inline-flex{display:inline-flex}` → offset `10947`
- As a result, `display: inline-flex` overrode `display: none` at all viewport widths. The desktop `Enter Universe` button remained rendered on mobile, got clipped as `ENTER UN`, and—together with `shrink-0` on the right controls wrapper—pushed the hamburger toggle outside the viewport.

## Exact Files Changed

- [src/App.tsx](file:///c:/Users/AGASTYA/OneDrive/Desktop/COSMORA/src/App.tsx) — landing-page `<header>` only:
  - Wrapped the desktop `Enter Universe` button in `<div className="hidden lg:block">` so no `display` utility from `outline`/`action` can compete with `hidden`.
  - Replaced `shrink-0` on the right controls container with `min-w-0` (`flex min-w-0 items-center gap-1 sm:gap-3`).
  - Adjusted mobile header inner gap from `gap-3` to `gap-2 sm:gap-3 lg:gap-4`.
  - Removed redundant `hidden`, `shrink-0`, and `lg:inline-flex` classes from the inner desktop button (`className={`${outline} min-h-11 px-3 whitespace-nowrap xl:px-4`}`).
- [landing_mobile_nav_acceptance.md](file:///c:/Users/AGASTYA/OneDrive/Desktop/COSMORA/data/reports/d3_f1_r1/landing_mobile_nav_acceptance.md) — this report.

No changes were made to:
- `action` or `outline` shared utility constants
- `#mobile-nav` mobile menu or its `Enter Universe` CTA
- Hero section, background, statistics, or hero CTAs
- Universe Explorer
- `data/d2_e/` or `data/generated/`

## Responsive Breakpoint Chosen & Rationale

- **Breakpoint**: `lg:` (`1024px`, matching the existing `<nav aria-label="Main navigation" className="hidden ... lg:flex">` and hamburger `lg:hidden` breakpoint).
- **Rationale**: Keeps the single breakpoint contract for the landing-page header consistent:
  - Below `1024px`: `Wordmark` + search icon + hamburger toggle; desktop `Enter Universe` button is wrapped in `hidden lg:block` (`display: none`). Mobile users access `Enter Universe` inside the existing `#mobile-nav` menu.
  - At `1024px` and above: `Wordmark` + main desktop navigation + search icon + desktop `Enter Universe` button (`lg:block` at offset `52668`); hamburger toggle is hidden (`lg:hidden`).

## Viewport-by-Viewport Verification Results

> **Live browser verification was NOT performed.** The browser auditor could not connect to Chrome DevTools (`ENOENT: C:\Users\AGASTYA\AppData\Local\Google\Chrome\User Data\DevToolsActivePort`). No live visual assertions or console-error assertions are claimed below.

| Viewport | Status | Expected Layout | Notes |
| --- | --- | --- | --- |
| `360 × 800` | Pending manual verification | Desktop CTA hidden; logo + search + hamburger fit inside `320px` inner width; no overflow | CSS rule verified in bundle; live render not inspected |
| `390 × 844` | Pending manual verification | Desktop CTA hidden; logo + search + hamburger fit inside `350px` inner width; no overflow | CSS rule verified in bundle; live render not inspected |
| `430 × 932` | Pending manual verification | Desktop CTA hidden; logo + search + hamburger fit inside `390px` inner width; no overflow | CSS rule verified in bundle; live render not inspected |
| `768px` width | Pending manual verification | Desktop CTA hidden; hamburger visible; mobile menu opens/closes with visible `Enter Universe` CTA | CSS rule verified in bundle; live render not inspected |
| `1024px` width | Pending manual verification | Desktop nav + search + unclipped desktop `Enter Universe` CTA visible; hamburger hidden | CSS rule verified in bundle; live render not inspected |
| `1280px` width | Pending manual verification | Full approved desktop navbar preserved and aligned | CSS rule verified in bundle; live render not inspected |

## Automated Check Results

- `pnpm test`: **PASSED** (`8` test files, `42` tests passed, duration `3.67s`).
- `pnpm exec tsc --noEmit`: **PASSED** (exit code `0`, no type errors).
- `pnpm run build`: **PASSED** (`vite build` in `3.49s`):
  - `dist/index.html` — `1.13 kB` (gzip `0.52 kB`)
  - `dist/assets/index-BLK-f-6e.css` — `59.54 kB` (gzip `11.11 kB`)
  - `dist/assets/index-CnIR-w_1.js` — `233.41 kB` (gzip `72.92 kB`)
  - `dist/assets/UniverseExplorer-BVHE7uLp.js` — `817.22 kB` (gzip `183.10 kB`)
- Built CSS utility order check (`dist/assets/index-BLK-f-6e.css`):
  - `.hidden{display:none}` at byte offset `10868`
  - `.inline-flex{display:inline-flex}` at byte offset `10947` (why D3-F1 failed on the button itself)
  - `.lg\:block{display:block}` at byte offset `52668` (wrapper `<div>` now cleanly switches `none` → `block` at `lg:`)

## Remaining Limitations

- Live Chrome DevTools verification is blocked in this environment because `DevToolsActivePort` does not exist. Please manually verify the six viewports above at `http://localhost:8443/` (including opening/closing `#mobile-nav`, clicking its `Enter Universe` CTA, and checking DevTools console).
- Existing Vite chunk-size warning for `UniverseExplorer` (`817.22 kB` minified / `183.10 kB` gzip) is unchanged and outside D3-F1-R1 scope.
