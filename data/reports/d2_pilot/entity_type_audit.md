# COSMORA D2-A2 — Entity Type Audit (Final Controlled Vocabulary)

## Final 9-Type Controlled Vocabulary (`pipeline.models.EntityType`)
`physical_concept` was **never removed** from the controlled vocabulary. Zero of the 20 current pilot entities happened to be classified as `physical_concept` (the closest are `General Relativity` → `scientific_law` and `Gravitational Waves` → `phenomenon`). Future Deck 01/08 concepts (e.g., *Event Horizon*, *Singularity*, *Schwarzschild Radius*) will use `physical_concept`.

- `astronomical_object` (**11**)
- `astronomical_structure` (**3**)
- `celestial_system` (**1**)
- `phenomenon` (**1**)
- `mission` (**1**)
- `instrument` (**1**)
- `scientific_law` (**1**)
- `person` (**1**)
- `physical_concept` (**0** in current 20-entity pilot — retained in schema & tests)

Enforced by `tests/test_d2a2_integrity.py::test_entity_type_controlled_vocabulary_includes_physical_concept`.
