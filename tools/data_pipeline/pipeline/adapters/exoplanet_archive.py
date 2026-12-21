"""NASA Exoplanet Archive TAP adapter (ps and pscomppars tables).

Permanent D2 rule (from D2-A3 uncertainty audit):
- Every default-solution query against the `ps` table MUST include
  `default_flag = 1` in the actual TAP SQL query.
- Alternate published solutions may be retrieved explicitly by passing
  `include_alternates=True`.
- `pscomppars` is a composite table and is never modified with `default_flag = 1`.
"""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

from ..models import FactRecord
from ..normalization.facts import make_fact
from ..normalization.units import safe_float
from .base import AdapterError, BaseAdapter


class ExoplanetArchiveAdapter(BaseAdapter):
    adapter_name = "exoplanet_archive"

    def build_planet_query(
        self,
        planet_name: str,
        table: str = "pscomppars",
        *,
        include_alternates: bool = False,
        include_uncertainties: bool = True,
    ) -> str:
        """Builds the TAP ADQL/SQL query for an exoplanet.

        Applies `AND default_flag = 1` directly inside the SQL query for `ps`
        unless `include_alternates=True` is explicitly requested.
        """
        if table not in {"ps", "pscomppars"}:
            raise ValueError(f"Unsupported Exoplanet Archive table: {table!r}")
        safe_name = planet_name.replace("'", "''")
        cols = [
            "pl_name",
            "hostname",
            "pl_rade",
            "pl_bmasse",
            "pl_orbper",
            "discoverymethod",
            "disc_year",
            "disc_refname",
        ]
        if include_uncertainties:
            cols.extend(
                [
                    "pl_radeerr1",
                    "pl_radeerr2",
                    "pl_bmasseerr1",
                    "pl_bmasseerr2",
                    "pl_orbpererr1",
                    "pl_orbpererr2",
                ]
            )
        if table == "ps":
            cols.append("default_flag")
            cols.append("pl_refname")

        where = f"pl_name = '{safe_name}'"
        if table == "ps" and not include_alternates:
            where += " and default_flag = 1"
        return f"select {', '.join(cols)} from {table} where {where}"

    def fetch_planet(
        self,
        planet_name: str,
        table: str = "pscomppars",
        use_cache: bool = True,
        *,
        include_alternates: bool = False,
        include_uncertainties: bool = True,
    ) -> dict[str, Any] | None:
        query = self.build_planet_query(
            planet_name,
            table=table,
            include_alternates=include_alternates,
            include_uncertainties=include_uncertainties,
        )
        payload = self.fetch_json(
            self.config.endpoints.exoplanet_tap,
            params={"query": query, "format": "json"},
            use_cache=use_cache,
        )
        if not isinstance(payload, list):
            raise AdapterError("Exoplanet Archive TAP returned non-list JSON")
        if not payload:
            return None

        row = payload[0]
        if isinstance(row, dict):
            row = dict(row)
            row["_provenance"] = {
                "table": table,
                "query": query,
                "includeAlternates": include_alternates,
                "defaultFlag": row.get("default_flag") if table == "ps" else None,
                "retrievedAt": datetime.now(timezone.utc).isoformat(),
            }
        return row

    def fetch_planet_solutions(
        self,
        planet_name: str,
        use_cache: bool = True,
    ) -> list[dict[str, Any]]:
        """Explicitly retrieves all published `ps` rows (default + alternate solutions)."""
        query = self.build_planet_query(
            planet_name,
            table="ps",
            include_alternates=True,
            include_uncertainties=True,
        )
        payload = self.fetch_json(
            self.config.endpoints.exoplanet_tap,
            params={"query": query, "format": "json"},
            use_cache=use_cache,
        )
        if not isinstance(payload, list):
            raise AdapterError("Exoplanet Archive TAP returned non-list JSON")
        now = datetime.now(timezone.utc).isoformat()
        results: list[dict[str, Any]] = []
        for row in payload:
            if not isinstance(row, dict):
                continue
            copy = dict(row)
            copy["_provenance"] = {
                "table": "ps",
                "query": query,
                "includeAlternates": True,
                "defaultFlag": copy.get("default_flag"),
                "retrievedAt": now,
            }
            results.append(copy)
        return results

    def normalize_facts(
        self,
        row: dict[str, Any],
        source_id: str,
        table: str = "pscomppars",
    ) -> list[FactRecord]:
        ref = row.get("pl_refname") if table == "ps" and row.get("pl_refname") else row.get("disc_refname")
        if table == "pscomppars":
            note = "Composite table (pscomppars); verify per-parameter citations."
        elif row.get("default_flag") == 1:
            note = "NASA Exoplanet Archive ps table (default_flag = 1)."
        else:
            note = "NASA Exoplanet Archive ps table (alternate/non-default or unset default_flag)."

        return [
            make_fact("host_star", row.get("hostname"), source_id=source_id, original_source_field=f"{table}.hostname", reference_id=ref, note=note),
            make_fact("planet_radius", safe_float(row.get("pl_rade")), unit="R_earth", source_id=source_id, original_source_field=f"{table}.pl_rade", reference_id=ref, note=note),
            make_fact("planet_mass", safe_float(row.get("pl_bmasse")), unit="M_earth", source_id=source_id, original_source_field=f"{table}.pl_bmasse", reference_id=ref, note=note),
            make_fact("orbital_period", safe_float(row.get("pl_orbper")), unit="days", source_id=source_id, original_source_field=f"{table}.pl_orbper", reference_id=ref, note=note),
            make_fact("discovery_method", row.get("discoverymethod"), source_id=source_id, original_source_field=f"{table}.discoverymethod", reference_id=ref, fact_kind="historical", note=note),
            make_fact("discovery_year", row.get("disc_year"), unit="years", source_id=source_id, original_source_field=f"{table}.disc_year", reference_id=ref, fact_kind="historical", note=note),
        ]
