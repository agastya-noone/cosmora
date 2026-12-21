"""Regression tests for the permanent NASA Exoplanet Archive ps default_flag=1 rule."""

from __future__ import annotations

from pathlib import Path

import httpx

from pipeline.adapters.exoplanet_archive import ExoplanetArchiveAdapter
from pipeline.config import PipelineConfig


def test_ps_default_query_enforces_default_flag_in_sql(tmp_path: Path) -> None:
    seen_queries: list[str] = []

    def handler(request: httpx.Request) -> httpx.Response:
        q = request.url.params.get("query", "")
        seen_queries.append(q)
        return httpx.Response(
            200,
            json=[
                {
                    "pl_name": "TRAPPIST-1 e",
                    "hostname": "TRAPPIST-1",
                    "pl_rade": 0.92,
                    "pl_bmasse": 0.692,
                    "pl_orbper": 6.101013,
                    "default_flag": 1,
                    "pl_refname": "Agol et al. 2021",
                }
            ],
        )

    config = PipelineConfig(repo_root=tmp_path)
    with httpx.Client(transport=httpx.MockTransport(handler)) as client:
        exo = ExoplanetArchiveAdapter(config, client=client)
        row = exo.fetch_planet("TRAPPIST-1 e", table="ps", use_cache=False)

    assert len(seen_queries) == 1
    assert "from ps where" in seen_queries[0]
    assert "default_flag = 1" in seen_queries[0]
    assert row is not None
    assert row["_provenance"]["table"] == "ps"
    assert row["_provenance"]["includeAlternates"] is False
    assert row["_provenance"]["defaultFlag"] == 1


def test_ps_explicit_alternates_query_retrieves_non_default_rows(tmp_path: Path) -> None:
    seen_queries: list[str] = []

    def handler(request: httpx.Request) -> httpx.Response:
        seen_queries.append(request.url.params.get("query", ""))
        return httpx.Response(
            200,
            json=[
                {"pl_name": "TRAPPIST-1 e", "default_flag": 1, "pl_rade": 0.92},
                {"pl_name": "TRAPPIST-1 e", "default_flag": 0, "pl_rade": 0.918},
            ],
        )

    config = PipelineConfig(repo_root=tmp_path)
    with httpx.Client(transport=httpx.MockTransport(handler)) as client:
        exo = ExoplanetArchiveAdapter(config, client=client)
        rows = exo.fetch_planet_solutions("TRAPPIST-1 e", use_cache=False)

    assert "default_flag = 1" not in seen_queries[0]
    assert len(rows) == 2
    assert rows[1]["default_flag"] == 0
    assert rows[1]["_provenance"]["includeAlternates"] is True


def test_pscomppars_query_does_not_add_default_flag(tmp_path: Path) -> None:
    config = PipelineConfig(repo_root=tmp_path)
    exo = ExoplanetArchiveAdapter(config)
    query = exo.build_planet_query("TRAPPIST-1 e", table="pscomppars")
    assert "from pscomppars where" in query
    assert "default_flag" not in query


def test_missing_or_null_default_flag_handled_safely() -> None:
    config = PipelineConfig()
    exo = ExoplanetArchiveAdapter(config)
    facts = exo.normalize_facts(
        {"hostname": "TestStar", "pl_rade": 1.1, "default_flag": None},
        source_id="src-exo",
        table="ps",
    )
    rade_fact = next(f for f in facts if f.field == "planet_radius")
    assert rade_fact.verificationStatus == "needs_review"
    assert "alternate/non-default or unset" in (rade_fact.note or "")
