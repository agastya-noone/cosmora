"""Fetches NASA Exoplanet Archive ps (default_flag=1) & pscomppars uncertainty columns for the 4 D2 pilot exoplanets."""

from __future__ import annotations

import json
from datetime import datetime, timezone
from pathlib import Path

import httpx

TAP_URL = "https://exoplanetarchive.ipac.caltech.edu/TAP/sync"
PLANETS = ["TRAPPIST-1 e", "Proxima Cen b", "51 Peg b", "Kepler-186 f"]


def main() -> int:
    out: dict = {"retrievedAt": datetime.now(timezone.utc).isoformat(), "tables": {}}
    with httpx.Client(timeout=20.0) as client:
        for p in PLANETS:
            q_ps = (
                "select pl_name, default_flag, pl_rade, pl_radeerr1, pl_radeerr2, "
                "pl_bmasse, pl_bmasseerr1, pl_bmasseerr2, "
                "pl_orbper, pl_orbpererr1, pl_orbpererr2, pl_refname "
                f"from ps where pl_name = '{p}' and default_flag = 1"
            )
            q_comp = (
                "select pl_name, pl_rade, pl_radeerr1, pl_radeerr2, "
                "pl_bmasse, pl_bmasseerr1, pl_bmasseerr2, "
                "pl_orbper, pl_orbpererr1, pl_orbpererr2, disc_refname "
                f"from pscomppars where pl_name = '{p}'"
            )
            r_ps = client.get(TAP_URL, params={"query": q_ps, "format": "json"})
            r_comp = client.get(TAP_URL, params={"query": q_comp, "format": "json"})
            r_ps.raise_for_status()
            r_comp.raise_for_status()
            out["tables"][p] = {
                "ps_default": r_ps.json(),
                "pscomppars": r_comp.json(),
            }
            print(f"{p}: ps_default={len(out['tables'][p]['ps_default'])}, pscomppars={len(out['tables'][p]['pscomppars'])}")

    dest = Path("data/reports/d2_pilot/exoplanet_uncertainties_raw.json")
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_text(json.dumps(out, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Saved {dest}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
