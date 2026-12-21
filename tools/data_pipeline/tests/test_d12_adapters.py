"""Offline D1.2 regression tests for SIMBAD, Wikidata, NASA Images, Gaia cross-match, and artwork."""

from __future__ import annotations

from pathlib import Path

import httpx
import pytest

from pipeline.adapters.base import AdapterError
from pipeline.adapters.nasa_images import (
    NasaImagesAdapter,
    extract_credit_from_description,
    normalize_search_queries,
)
from pipeline.adapters.simbad import SimbadAdapter
from pipeline.adapters.wikidata import WikidataAdapter
from pipeline.cli import read_webp_dimensions
from pipeline.config import PipelineConfig, PipelineEndpoints, default_user_agent
from pipeline.models import ImageManifestRecord
from pipeline.normalization.crossmatch import angular_separation_arcsec, validate_crossmatch
from pipeline.validation.image_validation import validate_images


def test_simbad_mirror_fallback_and_post(tmp_path: Path) -> None:
    calls: list[tuple[str, str]] = []

    def handler(request: httpx.Request) -> httpx.Response:
        calls.append((request.method, str(request.url).split("?")[0]))
        if "mirror1" in str(request.url):
            return httpx.Response(404, text="not found")
        if request.method == "GET" and "mirror2" in str(request.url):
            return httpx.Response(405, text="method not allowed")
        return httpx.Response(
            200,
            json={
                "metadata": [{"name": "main_id"}, {"name": "otype"}, {"name": "ra"}, {"name": "dec"}, {"name": "sp_type"}],
                "data": [["NAME Sgr A*", "BH", 266.4168, -29.0078, None]],
            },
        )

    config = PipelineConfig(
        repo_root=tmp_path,
        endpoints=PipelineEndpoints(
            simbad_tap="https://mirror1.example/sim-tap",
            simbad_mirrors=["https://mirror1.example/sim-tap", "https://mirror2.example/sim-tap"],
        ),
    )
    with httpx.Client(transport=httpx.MockTransport(handler)) as client:
        simbad = SimbadAdapter(config, client=client)
        row = simbad.fetch_object("Sagittarius A*", use_cache=False)

    assert row is not None
    assert row["main_id"] == "NAME Sgr A*"
    assert row["_provenance"]["method"] == "POST"
    assert "mirror2.example" in row["_provenance"]["endpoint"]
    assert len(calls) >= 3


def test_simbad_empty_result_returns_none(tmp_path: Path) -> None:
    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(
            200,
            json={"metadata": [{"name": "main_id"}], "data": []},
        )

    config = PipelineConfig(
        repo_root=tmp_path,
        endpoints=PipelineEndpoints(simbad_tap="https://m1.example/sim-tap", simbad_mirrors=[]),
    )
    with httpx.Client(transport=httpx.MockTransport(handler)) as client:
        simbad = SimbadAdapter(config, client=client)
        assert simbad.fetch_object("NonExistentObj", use_cache=False) is None


def test_wikidata_user_agent_and_endpoint_selection(monkeypatch: pytest.MonkeyPatch, tmp_path: Path) -> None:
    monkeypatch.setenv("COSMORA_CONTACT", "https://github.com/example/cosmora")
    ua = default_user_agent()
    assert "COSMORA-DataPipeline" in ua
    assert "https://github.com/example/cosmora" in ua

    seen_urls: list[str] = []

    def handler(request: httpx.Request) -> httpx.Response:
        seen_urls.append(str(request.url))
        assert request.headers.get("User-Agent") == ua
        assert request.headers.get("Accept") == "application/sparql-results+json"
        if "query.wikidata.org" in str(request.url):
            return httpx.Response(403, text="Forbidden")
        return httpx.Response(
            200,
            json={"results": {"bindings": [{"itemLabel": {"value": "Voyager 1"}}]}},
        )

    config = PipelineConfig(
        repo_root=tmp_path,
        user_agent=ua,
        wikidata_min_interval_s=0.0,
    )
    with httpx.Client(transport=httpx.MockTransport(handler)) as client:
        wiki = WikidataAdapter(config, client=client)
        entity = wiki.fetch_entity_by_qid("Q48470", use_cache=False)

    assert entity is not None
    assert entity["label"] == "Voyager 1"
    assert "query-next.wikidata.org" in entity["_provenance"]["endpoint"]
    assert len(seen_urls) == 2


def test_wikidata_429_and_403_handling(tmp_path: Path) -> None:
    def handler_429(request: httpx.Request) -> httpx.Response:
        return httpx.Response(429, headers={"Retry-After": "120"}, text="Too Many Requests")

    config = PipelineConfig(
        repo_root=tmp_path,
        wikidata_min_interval_s=0.0,
        endpoints=PipelineEndpoints(
            wikidata_sparql="https://w.example/sparql",
            wikidata_mirrors=[],
        ),
    )
    with httpx.Client(transport=httpx.MockTransport(handler_429)) as client:
        wiki = WikidataAdapter(config, client=client)
        with pytest.raises(AdapterError) as exc:
            wiki.run_sparql("SELECT * WHERE { ?s ?p ?o } LIMIT 1", use_cache=False)
        assert "429" in str(exc.value)
        assert "Retry-After='120'" in str(exc.value)

    def handler_403(request: httpx.Request) -> httpx.Response:
        return httpx.Response(403, text="Forbidden")

    with httpx.Client(transport=httpx.MockTransport(handler_403)) as client:
        wiki = WikidataAdapter(config, client=client)
        with pytest.raises(AdapterError) as exc:
            wiki.run_sparql("SELECT * WHERE { ?s ?p ?o } LIMIT 1", use_cache=False)
        assert "403" in str(exc.value)
        assert "COSMORA_CONTACT" in str(exc.value)


def test_nasa_query_normalization_and_credit_extraction(tmp_path: Path) -> None:
    assert normalize_search_queries("Sagittarius A*") == ["Sagittarius A*", "Sagittarius A"]
    credit = extract_credit_from_description(
        "Three-dimensional structure. Credit: ESO/M. Kornmesser Read more: https://example.org"
    )
    assert credit == "ESO/M. Kornmesser"

    def handler(request: httpx.Request) -> httpx.Response:
        q = request.url.params.get("q")
        if q == "Sagittarius A*":
            return httpx.Response(200, json={"collection": {"items": []}})
        return httpx.Response(
            200,
            json={
                "collection": {
                    "items": [
                        {
                            "data": [
                                {
                                    "nasa_id": "TEST-1",
                                    "title": "Sagittarius A Region",
                                    "description": "View of centre. Credit: NASA/JPL-Caltech",
                                    "media_type": "image",
                                }
                            ],
                            "links": [{"href": "https://images-assets.nasa.gov/test.jpg"}],
                        }
                    ]
                }
            },
        )

    config = PipelineConfig(repo_root=tmp_path)
    with httpx.Client(transport=httpx.MockTransport(handler)) as client:
        nasa = NasaImagesAdapter(config, client=client)
        results = nasa.search_images("Sagittarius A*", page_size=2, use_cache=False)

    assert len(results) == 1
    assert results[0]["originalQuery"] == "Sagittarius A*"
    assert results[0]["searchQueryUsed"] == "Sagittarius A"
    assert results[0]["extractedCredit"] == "NASA/JPL-Caltech"
    assert results[0]["requiresLicenseReview"] is True


def test_gaia_angular_separation_and_ambiguous_crossmatch() -> None:
    assert angular_separation_arcsec(10.0, 20.0, 10.0, 20.0) == pytest.approx(0.0, abs=1e-6)
    # 1 degree in declination = 3600 arcseconds.
    assert angular_separation_arcsec(0.0, 0.0, 0.0, 1.0) == pytest.approx(3600.0, abs=1e-3)

    # Single match within radius.
    res_ok = validate_crossmatch(
        346.6223,
        -5.0414,
        [{"source_id": "A", "ra": 346.6224, "dec": -5.0414}],
        radius_arcsec=5.0,
    )
    assert res_ok.status == "matched"
    assert res_ok.selected is not None
    assert res_ok.selected.source_id == "A"

    # Ambiguous when two sources fall inside radius.
    res_amb = validate_crossmatch(
        346.6223,
        -5.0414,
        [
            {"source_id": "A", "ra": 346.6224, "dec": -5.0414},
            {"source_id": "B", "ra": 346.6223, "dec": -5.0412},
        ],
        radius_arcsec=5.0,
    )
    assert res_amb.status == "ambiguous"
    assert res_amb.selected is None
    assert len(res_amb.candidates_within_radius) == 2

    # Rejected when source is far away (e.g. broad sky-box false match).
    res_far = validate_crossmatch(
        346.6223,
        -5.0414,
        [{"source_id": "2635476595221154048", "ra": 346.6448, "dec": -5.0749}],
        radius_arcsec=5.0,
    )
    assert res_far.status == "rejected"
    assert res_far.selected is None
    assert angular_separation_arcsec(346.6223, -5.0414, 346.6448, -5.0749) > 100.0


def test_artwork_attribution_validation_on_real_local_webp() -> None:
    config = PipelineConfig()
    webp_files = sorted(config.public_cosmos_dir.glob("*.webp"))
    assert len(webp_files) == 13
    for f in webp_files:
        w, h = read_webp_dimensions(f)
        assert w > 0 and h > 0, f"Invalid WebP dimensions for {f.name}"

    rec = ImageManifestRecord(
        entityId="cosmora:test/ok",
        category="procedural_emblem",
        localPath="public/cosmos/galaxy.webp",
        sourceTitle="Galaxy",
        licenseId="review-required",
        attributionText="Pending license confirmation",
        width=1536,
        height=1024,
        verificationStatus="needs_review",
    )
    assert validate_images([rec], config.repo_root) == []
