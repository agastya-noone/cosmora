# COSMORA D3-F — Universe Experience Audit

## Key Refinements
1. **Dynamic bounds-based initial camera framing** (`CameraController.ts` + `UniverseRenderer.ts`): Computes actual graph bounds from all 60 node positions including halo radii (`radius * 2.2`), fits distance using both vertical and horizontal FOV, and shifts target leftward on desktop (`aspect >= 1.15`) so the leftmost nodes clear the `EXPLORE THE DECKS` panel comfortably.
2. **Prototype-label cleanup**: Removed `Prototype fixture · illustrative links`, `COSMORA · D2-E Curated`, `Graph Traversal · D2-E Snapshot`, `Loaded from D2-E snapshot`, and `Universe Explorer · V1` from user-facing UI components (verified by automated regression test).
3. **Complete `SelectedEntityPanel` IA**: Added dedicated **Artwork & Attribution** section displaying exact status (`Approved`, `Needs Review`, `Rejected`, `Procedural Emblem`), credit, license, and source page link without presenting rejected artwork as accepted imagery.
