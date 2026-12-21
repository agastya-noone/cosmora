# COSMORA D3-C — Relationship Inspection Audit

- `SelectedEntityPanel.tsx` displays (strictly when data exists, zero fabrication):
  - Entity title, deck, catalog code, controlled `entityType`.
  - Scientific description, verified external catalogue IDs, structured facts with units & `disputed` flags.
  - Connected non-rejected relationships with explicit direction (`→` / `←`), relationship type, visually distinct status badges (`verified`, `proposed`, `illustrative`), and expandable explanation, caveat, and source citations.
  - Quick **"Pull a Thread From Here →"** handoff button.
- Rejected edges (`edge-pluto-saturn`) never appear in entity relationships.
