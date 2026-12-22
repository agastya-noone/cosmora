# COSMORA D3-G2 — Discovery Interactions & Deck Exploration Acceptance Report

Date: 2026-12-22
Status: Implemented & all automated checks passed; **live browser verification pending manual inspection** (Chrome DevTools remote debugging unavailable in this environment).

## 1. Architecture Audit

Before modifying code, the existing Universe Explorer interaction and rendering stack were inspected:

- **`UniverseScene.ts`**: Rendered 8 deck anchor `LineLoop` rings (`opacity: 0.16` active / `0.025` inactive), the D3-G1 procedural galactic dome, and two concentric starfield shells. No raycastable deck regions or deck-hover visual emphasis existed.
- **`NodeInteraction.ts`**: Raycasted `nodeRenderer.coreMesh` once per frame inside `update()`, distinguished click vs orbit drag (`6px` threshold), and handled `pointerleave`. No deck-region picking existed.
- **`NodeRenderer.ts`**: Two `InstancedMesh` draw calls (`coreMesh`, `haloMesh`) supporting default, hovered, selected, connected neighbors, and unrelated nodes, with zero per-frame allocations. No `hoveredDeckId` emphasis existed.
- **`EdgeRenderer.ts`**: Single batched `LineSegments` draw call with curved segments distinguishing `verified`, `proposed`, and `illustrative` statuses (`rejected` excluded). No single-thread `hoveredEdgeId` highlight existed.
- **`UniverseController.ts`**: Managed `selectionOwner` (`none`, `user`, `journey`, `thread`), `hoveredId`, `selectedId`, `pathHighlightedIds`, and OB-002 cleanup. No `hoveredDeckId`, `deckHoverTooltip`, `hoveredEdgeId`, or contextual discovery flags existed.
- **`DeckFilterPanel.tsx` & `SelectedEntityPanel.tsx`**: Supported deck toggle/focus and expandable relationship inspection with direction arrows, evidence badges, caveats, and sources, but lacked hover/focus links back into the 3D scene.
- **`FirstEntryCue.tsx`**: Already handled the one-time D3-G1 orientation cue (persisted in `localStorage`).

## 2. Implementation Plan

1. Add invisible, zero-draw-cost raycast hit discs aligned with each deck ring in `UniverseScene.ts`, and emphasize the hovered deck ring (`opacity: 0.62` hovered / `0.09` other active / `0.025` inactive).
2. Extend `NodeInteraction.ts` with optional deck-region raycasting where **nodes always take priority over decks**, and clean up on `pointerleave` and active-deck changes.
3. Extend `NodeRenderer.ts` with `hoveredDeckId` emphasis (without hiding unrelated nodes) and `EdgeRenderer.ts` with `hoveredEdgeId` highlighting (strictly preserving `verified` / `proposed` / `illustrative` color semantics).
4. Add `hoveredDeckId`, `deckHoverTooltip`, `hoveredEdgeId`, and session-scoped `discoveryFlags` to `UniverseController.ts` without ever altering `selectedId`, `selectionOwner`, or camera on hover.
5. Wire hover/keyboard-focus callbacks in `DeckFilterPanel.tsx` and `SelectedEntityPanel.tsx`.
6. Create `ContextualDiscoveryHint.tsx` showing at most one sequential hint (`Explore a deck` → `Select an entity` → `Follow a connection`), never competing with `FirstEntryCue`, Search, Guided Journeys, or Pull a Thread.
7. Add focused unit tests in `src/core/__tests__/d3g2Discovery.test.ts` and verify with `pnpm test`, `tsc --noEmit`, `pnpm run build`, and Python D2-E validation.

## 3. Exact Files Changed

- [UniverseScene.ts](file:///c:/Users/AGASTYA/OneDrive/Desktop/COSMORA/src/render/UniverseScene.ts)
- [NodeInteraction.ts](file:///c:/Users/AGASTYA/OneDrive/Desktop/COSMORA/src/render/NodeInteraction.ts)
- [NodeRenderer.ts](file:///c:/Users/AGASTYA/OneDrive/Desktop/COSMORA/src/render/NodeRenderer.ts)
- [EdgeRenderer.ts](file:///c:/Users/AGASTYA/OneDrive/Desktop/COSMORA/src/render/EdgeRenderer.ts)
- [UniverseRenderer.ts](file:///c:/Users/AGASTYA/OneDrive/Desktop/COSMORA/src/render/UniverseRenderer.ts)
- [UniverseController.ts](file:///c:/Users/AGASTYA/OneDrive/Desktop/COSMORA/src/features/universe/UniverseController.ts)
- [DeckFilterPanel.tsx](file:///c:/Users/AGASTYA/OneDrive/Desktop/COSMORA/src/features/universe/components/DeckFilterPanel.tsx)
- [SelectedEntityPanel.tsx](file:///c:/Users/AGASTYA/OneDrive/Desktop/COSMORA/src/features/universe/components/SelectedEntityPanel.tsx)
- [ContextualDiscoveryHint.tsx](file:///c:/Users/AGASTYA/OneDrive/Desktop/COSMORA/src/features/universe/components/ContextualDiscoveryHint.tsx) *(new)*
- [UniverseExplorer.tsx](file:///c:/Users/AGASTYA/OneDrive/Desktop/COSMORA/src/features/universe/UniverseExplorer.tsx)
- [d3g2Discovery.test.ts](file:///c:/Users/AGASTYA/OneDrive/Desktop/COSMORA/src/core/__tests__/d3g2Discovery.test.ts) *(new)*
- [d3_g2_acceptance_report.md](file:///c:/Users/AGASTYA/OneDrive/Desktop/COSMORA/data/reports/d3_g2/d3_g2_acceptance_report.md) *(this report)*

Unchanged by design: landing page (`src/App.tsx`), navbar, D3-G1 atmosphere dome and starfield shells, `src/core/` graph engine, `CameraController.ts`, `data/d2_e/`, and `data/generated/`.

## 4. Deck Interaction Behavior

- **3D hover**: Moving the pointer over any active deck's anchor disc (when no node is directly under the cursor) emphasizes its ring (`opacity: 0.62`), softens other active rings (`0.09`), scales/brightens its member entities (`1.16×` core, brighter halo), softly de-emphasizes unrelated nodes (`0.90×`, never hidden), and shows a compact floating tooltip with deck number, entity count, and title.
- **Panel hover & keyboard focus**: Hovering or focusing a deck row in `DeckFilterPanel` triggers the exact same 3D emphasis without showing a redundant pointer-following tooltip.
- **Selection & camera**: Existing deck toggle, isolate/focus-camera (`Focus camera on <deck>`), `Show All`, and `Clear All` remain preserved. Hovering never moves the camera or alters `selectionOwner`.
- **Cleanup**: Toggling a hovered deck off, leaving the canvas, or calling `resetView()` / `clearAllDecks()` immediately clears `hoveredDeckId` and `deckHoverTooltip`.

## 5. Entity Interaction Behavior

All five visual states remain distinct inside `NodeRenderer`:
1. **Default**: Deck color, base scale (`1.0×`), subtle halo (`0.65×`).
2. **Hovered**: Blended toward lavender hover tint, `1.38×` scale, `1.25×` halo.
3. **Selected**: Blended toward starlight white, `1.48×` scale, `1.35×` halo (pulse disabled under `prefers-reduced-motion`).
4. **Connected to selected entity**: Secondary emphasis (`1.15×` scale, `1.0×` halo).
5. **Unrelated to selected entity**: Gently de-emphasized (`0.86×` scale, dimmed color/halo), **never hidden**.

Node raycasting always takes priority over deck-region raycasting.

## 6. Relationship Discovery Behavior

- Hovering or keyboard-focusing a relationship row inside `SelectedEntityPanel` highlights that exact curved thread in 3D (`hoveredEdgeId`) while retaining its underlying status tint (`verified` green, `proposed` amber, `illustrative` lavender).
- Other edges incident to the selected entity dim gently (`0.55×`) so direction (`→` / `←`) and connected endpoints are immediately traceable.
- `rejected` edges remain excluded from rendering and normal traversal.
- Clicking to expand or clicking `Focus <Entity> →` marks `followedConnection` and transitions cleanly, clearing `hoveredEdgeId` automatically.
- No underlying edge status, explanation, or caveat is modified.

## 7. Contextual Hint Behavior

- `ContextualDiscoveryHint` displays **one** compact, non-blocking hint at a time:
  1. **Explore a deck** (before a deck is toggled/focused or entity selected)
  2. **Select an entity** (after deck exploration, before user entity selection)
  3. **Follow a connection** (after an entity is selected, before a relationship is expanded or followed)
- Suppressed automatically while `FirstEntryCue`, Search, Guided Journeys, or Pull a Thread is visible.
- Dismissible via its `×` button; uses `role="status"` and `aria-live="polite"`.
- Journey/thread selections (`selectionOwner !== 'user'`) do **not** prematurely satisfy the user discovery flags.

## 8. Accessibility & Responsive Behavior

- All new deck and relationship hover highlights are mirrored to keyboard `onFocus` / `onBlur` handlers (using `contains(e.relatedTarget)` to avoid flicker while tabbing inside a row).
- Mobile users can tap nodes, toggle/focus decks, and expand/follow relationships with zero hover dependency; the desktop-only floating contextual hint is hidden on narrow screens (`hidden sm:flex`).
- `SelectedEntityPanel` on mobile now receives `onSelectEntity`, `onPullThread`, `onHoverEdge`, and `onFollowConnection` consistently with desktop.
- Reduced-motion behavior from D3-G1 (`starfield`, `node pulse`, `camera transitions`) remains fully preserved.

## 9. Performance Observations

- **New scene geometry**: 1 shared `CircleGeometry(1, 24)` + 1 shared `colorWrite: false` `MeshBasicMaterial` reused across all 8 invisible hit discs (`0` visible pixels added).
- **Draw calls**: Unchanged for visible geometry (still 1 atmosphere dome, 2 starfield layers, 8 deck rings, 1 batched `LineSegments`, 2 `InstancedMesh` node layers).
- **Per-frame allocations**: None added. `deckIds` is precomputed once in `NodeRenderer`'s constructor.
- **CPU benchmarks (from `vitest`)**:
  - Real 60-entity / 83-edge layout: `0.76 ms`.
  - 150-node / 350-edge synthetic layout: `1.24 ms`.
  - 300-node / 900-edge synthetic layout: `1.71 ms`.
- **Bundle delta**:
  - `UniverseExplorer` chunk: `822.97 kB` (`184.73 kB` gzip) → `830.49 kB` (`186.49 kB` gzip), **+1.76 kB gzip**.
  - Landing bundle (`index`): `72.91 kB` gzip → `72.92 kB` gzip (unchanged).

## 10. Automated Verification Results

- `pnpm test`: **PASSED** (`9` test files, `47` tests passed in `741ms`, including 5 new tests in `d3g2Discovery.test.ts`).
- `pnpm exec tsc --noEmit`: **PASSED** (exit code `0`, `0` errors).
- `pnpm run build`: **PASSED** (`vite build` in `748ms`).
- Python D2-E validation (`python -m pipeline.cli validate --dir data/d2_e`): **PASSED** (`8 decks, 60 cards, 83 edges, 27 sources, 60 image records`).

## 11. Live Browser Verification Results

> **Live browser verification was NOT executed.** Chrome DevTools remote debugging is unavailable in this environment (`ENOENT: DevToolsActivePort`).

Manual verification checklist at `http://localhost:8443/#universe`:
1. Hover each of the 8 deck rings in 3D space and confirm ring emphasis, member-node emphasis, compact deck tooltip (number, count, title), and clean dismissal on pointer leave.
2. Hover and Tab-focus rows in `EXPLORE THE DECKS`; confirm matching 3D ring highlights without moving the camera.
3. Toggle/focus decks and confirm `Show All` restores the complete universe.
4. Hover and click entities; confirm all 5 visual states (default, hovered, selected, connected, unrelated).
5. Hover and Tab-focus relationship rows in `SelectedEntityPanel`; confirm the corresponding curved thread highlights in 3D with its original evidence tint (`verified`/`proposed`/`illustrative`).
6. Confirm `ContextualDiscoveryHint` advances one step at a time (`Explore a deck` → `Select an entity` → `Follow a connection`), dismisses cleanly, and never appears alongside `FirstEntryCue`, Search, Guided Journeys, or Pull a Thread.
7. Confirm mobile layout (`390×844`), `prefers-reduced-motion: reduce`, and zero console errors.

## 12. Known Limitations

- Automated live browser/WebGL inspection could not run because `DevToolsActivePort` is absent in this environment.
- Existing Vite chunk-size warning for `UniverseExplorer` (`830.49 kB` minified / `186.49 kB` gzip) is unchanged and outside D3-G2 scope.
