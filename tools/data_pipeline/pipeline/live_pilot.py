"""Controlled D1.1 live-data pilot probe for the 5 COSMORA source adapters.

Writes real raw responses to data/raw/ and a structured JSON summary to
data/reports/live_pilot_results.json. Never fabricates data on failure.
"""

from __future__ import annotations

import json
import time
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import httpx

from .adapters.exoplanet_archive import ExoplanetArchiveAdapter
from .adapters.gaia_archive import GaiaArchiveAdapter
from .adapters.nasa_images import NasaImagesAdapter
from .adapters.simbad import SimbadAdapter
from .adapters.wikidata import WikidataAdapter
from .config import PipelineConfig


def record_probe(
    source: str,
    target: str,
    fn,
) -> dict[str, Any]:
    started = time.monotonic()
    try:
        data = fn()
        elapsed_ms = round((time.monotonic() - started) * 1000, 1)
        return {
            "source": source,
            "target": target,
            "status": "ok" if data else "empty",
            "elapsedMs": elapsed_ms,
            "resultCount": len(data) if isinstance(data, list) else (1 if data else 0),
            "sample": data,
            "error": None,
        }
    except Exception as exc:
        elapsed_ms = round((time.monotonic() - started) * 1000, 1)
        return {
            "source": source,
            "target": target,
            "status": "failed",
            "elapsedMs": elapsed_ms,
            "resultCount": 0,
            "sample": None,
            "error": f"{type(exc).__name__}: {exc}",
        }


def main() -> int:
    config = PipelineConfig()
    results: list[dict[str, Any]] = []

    # 1. NASA Exoplanet Archive (TRAPPIST-1 system / TRAPPIST-1 e)
    exo = ExoplanetArchiveAdapter(config)
    results.append(record_probe("exoplanet_archive", "TRAPPIST-1 e (pscomppars)", lambda: exo.fetch_planet("TRAPPIST-1 e", table="pscomppars", use_cache=False)))
    results.append(record_probe("exoplanet_archive", "TRAPPIST-1 e (ps)", lambda: exo.fetch_planet("TRAPPIST-1 e", table="ps", use_cache=False)))

    # 2. Gaia DR3 (ADQL query in TRAPPIST-1 sky box, then feed returned source_id to GaiaArchiveAdapter)
    gaia = GaiaArchiveAdapter(config)
    def probe_gaia_tap() -> dict[str, Any] | None:
        query = (
            "SELECT TOP 1 source_id, ra, dec, parallax, parallax_error, pmra, pmdec, "
            "phot_g_mean_mag, ruwe "
            "FROM gaiadr3.gaia_source "
            "WHERE ra BETWEEN 346.60 AND 346.65 AND dec BETWEEN -5.08 AND -5.02"
        )
        payload = gaia.fetch_json(
            config.endpoints.gaia_tap,
            params={"REQUEST": "doQuery", "LANG": "ADQL", "FORMAT": "json", "QUERY": query},
            use_cache=False,
        )
        rows = payload.get("data", [])
        if not rows:
            return None
        cols = [c["name"] for c in payload["metadata"]]
        first = dict(zip(cols, rows[0]))
        return first

    gaia_probe = record_probe("gaia_archive", "gaiadr3.gaia_source sky box (TRAPPIST-1 region)", probe_gaia_tap)
    results.append(gaia_probe)
    if gaia_probe["status"] == "ok" and gaia_probe["sample"] and gaia_probe["sample"].get("source_id") is not None:
        sid = str(gaia_probe["sample"]["source_id"])
        results.append(record_probe("gaia_archive", f"fetch_source({sid})", lambda: gaia.fetch_source(sid, use_cache=False)))

    # 3. SIMBAD TAP
    simbad = SimbadAdapter(config)
    for ident in ["Sagittarius A*", "TRAPPIST-1", "M16"]:
        results.append(record_probe("simbad", ident, lambda i=ident: simbad.fetch_object(i, use_cache=False)))

    # 4. NASA Images API
    nasa = NasaImagesAdapter(config)
    for query in ["Sagittarius A*", "TRAPPIST-1", "Voyager 1", "Pillars of Creation", "Saturn"]:
        results.append(record_probe("nasa_images", query, lambda q=query: nasa.search_images(q, page_size=2, use_cache=False)))

    # 5. Wikidata SPARQL (conservative label lookup, no guessed QIDs)
    wiki = WikidataAdapter(config)
    def probe_wikidata() -> dict[str, Any]:
        sparql = (
            'SELECT ?item ?itemLabel ?itemDescription WHERE { '
            'VALUES ?name { "Voyager 1"@en "Albert Einstein"@en } '
            '?item rdfs:label ?name . '
            'SERVICE wikibase:label { bd:serviceParam wikibase:language "en". } '
            '} LIMIT 4'
        )
        return wiki.fetch_json(
            config.endpoints.wikidata_sparql,
            params={"query": sparql, "format": "json"},
            headers={"Accept": "application/sparql-results+json"},
            use_cache=False,
        )

    results.append(record_probe("wikidata", 'SPARQL label check ("Voyager 1", "Albert Einstein")', probe_wikidata))

    out_path = config.reports_dir / "live_pilot_results.json"
    out_path.parent.mkdir(parents=True, exist_ok=True)
    summary = {
        "executedAt": datetime.now(timezone.utc).isoformat(),
        "results": results,
    }
    out_path.write_text(json.dumps(summary, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    print(f"Live pilot completed. Results saved to {out_path}")
    for r in results:
        print(f"  [{r['status'].upper():6}] {r['source']:18} | {r['target']} | {r['elapsedMs']}ms | err={r['error']}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
