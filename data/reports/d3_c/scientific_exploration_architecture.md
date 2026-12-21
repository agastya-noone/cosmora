# COSMORA D3-C — Scientific Exploration Architecture

- **Single renderer & graph core**: Reuses the existing `UniverseRenderer`, `UniverseController`, `findShortestPath()`, and read-only `data/d2_e/` snapshot (`d2eIndex`) — zero duplicate graph engines or WebGL contexts.
- **Selection ownership (`SelectionOwner`)**: Tracks `'none' | 'user' | 'journey' | 'thread'` inside `UniverseController.ts`.
  - **OB-002 fixed**: Closing a journey (`×`, `Escape`, route navigation, or Back/Forward) calls `releaseOwnedSelection('journey', true)` and resets camera without wiping unrelated `'user'` exploration.
  - **Snapshot-only handling**: Selecting an entity present in the 60-entity D2-E snapshot but absent from the 11-node 3D renderer never calls `focusEntity()` on a missing node; it clears any previous selection owned by that flow and resets the camera to the neutral overview.
- **Mutually exclusive exploration drawers**: `SelectedEntityPanel`, `GuidedJourneyDrawer`, and `PullAThreadDrawer` never stack or collide over the 3D scene.
