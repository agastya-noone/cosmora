# COSMORA D3-F — Responsive & Visual Audit

- **Desktop (`lg:`)**: Full left `DeckFilterPanel` with wrapped titles, bounds-framed 60-entity 3D graph clearing the left panel, right `SelectedEntityPanel` / `GuidedJourneyDrawer` / `PullAThreadDrawer` hiding zoom bar cleanly when drawers open.
- **Tablet & Mobile (`390×844`, `430×932`, `768px`)**: Compact icon-first header (`UniverseNavigation.tsx`) preserved from D3-C2; dynamic camera centers cleanly on narrow aspects (`aspect < 1.15`); scrollable `SelectedEntityPanel` with all facts, caveats, and artwork metadata accessible.
- **Browser inspection note**: Live Chrome DevTools (`DevToolsActivePort`) was unavailable in this session; manual visual verification and live GPU FPS readout should be spot-checked locally via `pnpm dev` → `#universe`.
