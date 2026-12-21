"""Controlled D1.2 live pilot verification script.

Tests repaired SIMBAD mirrors (capabilities + GET/POST), Wikidata endpoints,
NASA Images query normalization & credit extraction, Gaia DR3 cross-match
against actual retrieved coordinates, and all 13 local WebP assets.
"""

from __future__ import annotations

import json
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from .adapters.exoplanet_archive import ExoplanetArchiveAdapter
from .adapters.gaia_archive import GaiaArchiveAdapter
from .adapters.nasa_images import NasaImagesAdapter
from .adapters.simbad import SimbadAdapter
from .adapters.wikidata import WikidataAdapter
from .cli import read_webp_dimensions
from .config import PipelineConfig
from .normalization.crossmatch import angular_separation_arcsec, validate_crossmatch


def main() -> int:
    config = PipelineConfig(request_timeout_s=8.0, max_retries=0)
    report: dict[str, Any] = {
        "executedAt": datetime.now(timezone.utc).isoformat(),
        "simbadCapabilities": [],
        "simbadQueries": [],
        "wikidataResults": [],
        "nasaImages": [],
        "gaiaCrossMatch": {},
        "artworkAudit": [],
    }

    # 1. SIMBAD capabilities & mirror GET/POST test
    simbad = SimbadAdapter(config)
    working_mirrors: list[str] = []
    for mirror in config.endpoints.simbad_mirrors:
        ok, code, snippet = simbad.check_capabilities(mirror)
        print(f"[SIMBAD cap] {mirror} -> {code}", flush=True)
        report["simbadCapabilities"].append(
            {"mirror": mirror, "ok": ok, "statusCode": code, "snippet": snippet[:120]}
        )
        if ok:
            working_mirrors.append(mirror)

    if working_mirrors:
        simbad_config = config.model_copy(
            update={
                "endpoints": config.endpoints.model_copy(
                    update={"simbad_tap": working_mirrors[0], "simbad_mirrors": working_mirrors}
                )
            }
        )
        simbad_fast = SimbadAdapter(simbad_config)
        for ident in ["Sagittarius A*", "TRAPPIST-1", "M16"]:
            try:
                row = simbad_fast.fetch_object(ident, use_cache=False)
                print(f"[SIMBAD q] {ident} -> {'ok' if row else 'empty'}", flush=True)
                report["simbadQueries"].append(
                    {"identifier": ident, "status": "ok" if row else "empty", "data": row, "error": None}
                )
            except Exception as exc:
                print(f"[SIMBAD q] {ident} -> failed", flush=True)
                report["simbadQueries"].append(
                    {"identifier": ident, "status": "failed", "data": None, "error": f"{type(exc).__name__}: {exc}"}
                )
    else:
        print("[SIMBAD] No mirror returned HTTP 200 on /capabilities; skipping query loop.", flush=True)

    # 2. Wikidata SPARQL mirror test (no personal contact hardcoded)
    wiki = WikidataAdapter(config)
    sparql = (
        'SELECT ?item ?itemLabel WHERE { '
        'VALUES ?name { "Voyager 1"@en } '
        '?item rdfs:label ?name . '
        'SERVICE wikibase:label { bd:serviceParam wikibase:language "en". } '
        '} LIMIT 2'
    )
    try:
        payload, endpoint = wiki.run_sparql(sparql, use_cache=False)
        report["wikidataResults"].append(
            {"status": "ok", "endpoint": endpoint, "bindings": payload.get("results", {}).get("bindings", []), "error": None}
        )
    except Exception as exc:
        report["wikidataResults"].append(
            {"status": "failed", "endpoint": None, "bindings": [], "error": f"{type(exc).__name__}: {exc}"}
        )

    # 3. NASA Images query normalization & credit extraction test
    nasa = NasaImagesAdapter(config)
    for q in ["Sagittarius A*", "Pillars of Creation", "TRAPPIST-1", "Voyager 1", "Saturn"]:
        try:
            items = nasa.search_images(q, page_size=2, use_cache=False)
            report["nasaImages"].append(
                {
                    "originalQuery": q,
                    "status": "ok" if items else "empty",
                    "count": len(items),
                    "searchQueryUsed": items[0]["searchQueryUsed"] if items else None,
                    "extractedCredits": [
                        {"nasaId": i["nasaId"], "extractedCredit": i["extractedCredit"], "copyrightNotice": i["copyrightNotice"]}
                        for i in items
                    ],
                    "error": None,
                }
            )
        except Exception as exc:
            report["nasaImages"].append(
                {"originalQuery": q, "status": "failed", "count": 0, "error": f"{type(exc).__name__}: {exc}"}
            )

    # 4. Gaia cross-match validation using real Exoplanet Archive TRAPPIST-1 coords
    exo = ExoplanetArchiveAdapter(config)
    gaia = GaiaArchiveAdapter(config)
    trappist_ref_ra: float | None = None
    trappist_ref_dec: float | None = None
    try:
        rows = exo.fetch_json(
            config.endpoints.exoplanet_tap,
            params={
                "query": "select hostname, ra, dec from pscomppars where pl_name = 'TRAPPIST-1 e'",
                "format": "json",
            },
            use_cache=False,
        )
        if rows and isinstance(rows, list):
            trappist_ref_ra = rows[0].get("ra")
            trappist_ref_dec = rows[0].get("dec")
    except Exception:
        pass

    gaia_candidate = None
    try:
        gaia_candidate = gaia.fetch_source("2635476595221154048", use_cache=False)
    except Exception:
        pass

    if trappist_ref_ra is not None and trappist_ref_dec is not None and gaia_candidate:
        sep = angular_separation_arcsec(
            float(trappist_ref_ra),
            float(trappist_ref_dec),
            float(gaia_candidate["ra"]),
            float(gaia_candidate["dec"]),
        )
        xm = validate_crossmatch(
            float(trappist_ref_ra),
            float(trappist_ref_dec),
            [gaia_candidate],
            radius_arcsec=5.0,
            epoch="J2016.0",
        )
        report["gaiaCrossMatch"] = {
            "targetEntity": "TRAPPIST-1",
            "referenceSource": "NASA Exoplanet Archive (pscomppars)",
            "targetRaDeg": trappist_ref_ra,
            "targetDecDeg": trappist_ref_dec,
            "candidateSourceId": "2635476595221154048",
            "candidateRaDeg": gaia_candidate["ra"],
            "candidateDecDeg": gaia_candidate["dec"],
            "separationArcsec": round(sep, 3),
            "radiusArcsec": 5.0,
            "crossMatchStatus": xm.status,
            "reason": xm.reason,
        }
    else:
        report["gaiaCrossMatch"] = {"crossMatchStatus": "missing_coords"}

    # 5. Full 13-file WebP artwork audit
    for path in sorted(config.public_cosmos_dir.glob("*.webp")):
        w, h = read_webp_dimensions(path)
        report["artworkAudit"].append(
            {
                "file": f"public/cosmos/{path.name}",
                "bytes": path.stat().st_size,
                "width": w,
                "height": h,
                "validHeader": w > 0 and h > 0,
            }
        )

    out_path = config.reports_dir / "live_pilot_d12_results.json"
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Saved D1.2 live pilot results to {out_path}")
    print("SIMBAD capabilities:", [(c["mirror"], c["statusCode"]) for c in report["simbadCapabilities"]])
    print("SIMBAD queries:", [(q["identifier"], q["status"]) for q in report["simbadQueries"]])
    print("Wikidata:", [(w["status"], w.get("endpoint"), w.get("error", "")[:80] if w.get("error") else None) for w in report["wikidataResults"]])
    print("NASA Images:", [(n["originalQuery"], n["status"], n.get("searchQueryUsed")) for n in report["nasaImages"]])
    print("Gaia cross-match:", report["gaiaCrossMatch"].get("crossMatchStatus"), report["gaiaCrossMatch"].get("separationArcsec"), "arcsec")
    print("Artwork files audited:", len(report["artworkAudit"]))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
