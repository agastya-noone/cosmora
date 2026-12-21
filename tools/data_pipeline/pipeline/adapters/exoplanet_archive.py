"""NASA Exoplanet Archive TAP adapter (ps and pscomppars tables)."""

from __future__ import annotations

from typing import Any
from ..models import FactRecord
from ..normalization.facts import make_fact
from ..normalization.units import safe_float
from .base import AdapterError, BaseAdapter


class ExoplanetArchiveAdapter(BaseAdapter):
    adapter_name = "exoplanet_archive"

    def fetch_planet(self, planet_name: str, table: str = "pscomppars", use_cache: bool = True) -> dict[str, Any] | None:
        if table not in {"ps", "pscomppars"}:
            raise ValueError(f"Unsupported Exoplanet Archive table: {table!r}")
        safe_name = planet_name.replace("'", "''")
        query = (
            f"select pl_name, hostname, pl_rade, pl_bmasse, pl_orbper, "
            f"discoverymethod, disc_year, disc_refname "
            f"from {table} where pl_name = '{safe_name}'"
        )
        payload = self.fetch_json(
            self.config.endpoints.exoplanet_tap,
            params={"query": query, "format": "json"},
            use_cache=use_cache,
        )
        if not isinstance(payload, list):
            raise AdapterError("Exoplanet Archive TAP returned non-list JSON")
        return payload[0] if payload else None

    def normalize_facts(self, row: dict[str, Any], source_id: str, table: str = "pscomppars") -> list[FactRecord]:
        ref = row.get("disc_refname")
        note = "Composite table (pscomppars); verify per-parameter citations." if table == "pscomppars" else None
        return [
            make_fact("host_star", row.get("hostname"), source_id=source_id, original_source_field=f"{table}.hostname", reference_id=ref, note=note),
            make_fact("planet_radius", safe_float(row.get("pl_rade")), unit="R_earth", source_id=source_id, original_source_field=f"{table}.pl_rade", reference_id=ref, note=note),
            make_fact("planet_mass", safe_float(row.get("pl_bmasse")), unit="M_earth", source_id=source_id, original_source_field=f"{table}.pl_bmasse", reference_id=ref, note=note),
            make_fact("orbital_period", safe_float(row.get("pl_orbper")), unit="days", source_id=source_id, original_source_field=f"{table}.pl_orbper", reference_id=ref, note=note),
            make_fact("discovery_method", row.get("discoverymethod"), source_id=source_id, original_source_field=f"{table}.discoverymethod", reference_id=ref, fact_kind="historical", note=note),
            make_fact("discovery_year", row.get("disc_year"), unit="years", source_id=source_id, original_source_field=f"{table}.disc_year", reference_id=ref, fact_kind="historical", note=note),
        ]
