# COSMORA D3-F — Entity Information Architecture (`SelectedEntityPanel.tsx`)

1. **Entity Overview**: Name, deck badge, catalog code, controlled `entityType`, scientific description, and verified catalogue IDs (when present).
2. **Scientific Facts & Units**: Structured values, units, explicit `disputed` / `unavailable` labels, and count of alternative published values preserved in provenance.
3. **Scientific Caveats**: Top-level independent callout summarizing relationship caveats and disputed measurements.
4. **Artwork & Attribution**: Independent status badge (`2` approved, `44` needs_review, `4` rejected, `10` procedural), credit, license, and original source URL. Rejected candidates display a clear notice and are never presented as accepted imagery.
5. **Relationships & Pull a Thread**: Directed non-rejected relationship list with expandable explanation/caveats/sources and one-click **"Pull a Thread From Here →"** handoff.
