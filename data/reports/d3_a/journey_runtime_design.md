# COSMORA D3-A — Guided Journey Runtime Design

Modeled in `src/core/journeys.ts` (`GuidedJourneyDefinition`):
- Supports `comparisonBaseline`, ordered `entities`, branching `branches`, `destination`, `editorialRules`, and explicit `status` (`proposed`, `revised`, `approved_with_editorial_refinement`, `approved`).
- **Journey 1**: Preserves `ent-sun` white-dwarf comparison baseline, splits massive-star pathways into Neutron Stars vs Black Holes, and ends at `ent-sgr-a`.
- **Journey 2**: Retains exact 9-entity milestone sequence and all 5 editorial caveats (including non-confirmation of life on `K2-18 b`).
- **Journey 3**: Keeps Branch A (gravitational-wave revolution) and Branch B (seeing black holes) separate; `ent-kilonova` excluded from the sequence.
