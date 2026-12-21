"""ESA Gaia Archive TAP adapter with pinned data release."""

from __future__ import annotations

from typing import Any
from ..models import FactRecord
from ..normalization.facts import make_fact
from ..normalization.units import parallax_to_distance_pc, safe_float
from .base import AdapterError, BaseAdapter


class GaiaArchiveAdapter(BaseAdapter):
    adapter_name = "gaia_archive"

    def fetch_source(self, source_id_value: str, use_cache: bool = True) -> dict[str, Any] | None:
        release = self.config.endpoints.gaia_release
        if not source_id_value.isdigit():
            raise ValueError(f"Gaia source_id must be numeric, got {source_id_value!r}")
        query = (
            f"SELECT source_id, ra, dec, parallax, parallax_error, pmra, pmdec, "
            f"phot_g_mean_mag, ruwe "
            f"FROM {release}.gaia_source WHERE source_id = {source_id_value}"
        )
        payload = self.fetch_json(
            self.config.endpoints.gaia_tap,
            params={"REQUEST": "doQuery", "LANG": "ADQL", "FORMAT": "json", "QUERY": query},
            use_cache=use_cache,
        )
        if not isinstance(payload, dict) or "data" not in payload or "metadata" not in payload:
            raise AdapterError("Gaia TAP returned unexpected JSON structure")
        rows = payload["data"]
        if not rows:
            return None
        cols = [col["name"] for col in payload["metadata"]]
        return dict(zip(cols, rows[0]))

    def normalize_facts(self, row: dict[str, Any], source_id: str) -> list[FactRecord]:
        release = self.config.endpoints.gaia_release
        plx = safe_float(row.get("parallax"))
        plx_err = safe_float(row.get("parallax_error"))
        dist_pc, dist_status = parallax_to_distance_pc(plx, plx_err)

        facts = [
            make_fact("ra", safe_float(row.get("ra")), unit="deg", source_id=source_id, original_source_field=f"{release}.ra"),
            make_fact("dec", safe_float(row.get("dec")), unit="deg", source_id=source_id, original_source_field=f"{release}.dec"),
            make_fact("parallax", plx, unit="mas", source_id=source_id, original_source_field=f"{release}.parallax"),
            make_fact("parallax_error", plx_err, unit="mas", source_id=source_id, original_source_field=f"{release}.parallax_error"),
            make_fact("pmra", safe_float(row.get("pmra")), unit="mas/yr", source_id=source_id, original_source_field=f"{release}.pmra"),
            make_fact("pmdec", safe_float(row.get("pmdec")), unit="mas/yr", source_id=source_id, original_source_field=f"{release}.pmdec"),
            make_fact("g_mean_mag", safe_float(row.get("phot_g_mean_mag")), unit="mag", source_id=source_id, original_source_field=f"{release}.phot_g_mean_mag"),
            make_fact("ruwe", safe_float(row.get("ruwe")), unit="unitless", source_id=source_id, original_source_field=f"{release}.ruwe"),
        ]
        if dist_pc is not None:
            facts.append(
                make_fact(
                    "distance_pc_naive",
                    dist_pc,
                    unit="pc",
                    source_id=source_id,
                    original_source_field=f"{release}.parallax",
                    fact_kind="derived_quantity",
                    verification_status="needs_review",
                    note=dist_status,
                )
            )
        return facts
