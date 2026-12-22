# COSMORA D3-E — 60-Entity Performance Report

- **Real 60-entity / 83-edge pure layout time**: measured in `src/core/__tests__/d3eIntegration.test.ts` (see latest Vitest stdout).
- **Static GPU draw call count**: `1` instanced node-core mesh + `1` instanced node-halo mesh + `1` batched curved `LineSegments` mesh + `1` `Points` starfield + `8` deck anchor `LineLoop` rings.
- **Browser FPS note**: Live Chrome DevTools (`DevToolsActivePort`) was unavailable in this session; GPU frame-time/FPS must be observed locally via `pnpm dev` → `#universe` (dev FPS readout is available in `UniverseControls`).
