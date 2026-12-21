"""Wikidata SPARQL adapter with configurable User-Agent, mirror endpoints, and HTTP 429/403/503 handling."""

from __future__ import annotations

import time
from typing import Any

import httpx
from .base import AdapterError, BaseAdapter


class WikidataRateLimitError(AdapterError):
    """Raised when Wikidata returns HTTP 429 with optional Retry-After."""


class WikidataAccessError(AdapterError):
    """Raised when Wikidata returns HTTP 403 or 503."""


class WikidataAdapter(BaseAdapter):
    adapter_name = "wikidata"

    def __init__(self, config, client: httpx.Client | None = None) -> None:
        super().__init__(config, client=client, min_interval_s=config.wikidata_min_interval_s)

    def _endpoints(self) -> list[str]:
        seen: list[str] = []
        for url in [self.config.endpoints.wikidata_sparql, *self.config.endpoints.wikidata_mirrors]:
            if url not in seen:
                seen.append(url)
        return seen

    def build_headers(self) -> dict[str, str]:
        return {
            "User-Agent": self.config.user_agent,
            "Accept": "application/sparql-results+json",
        }

    def run_sparql(self, sparql: str, use_cache: bool = True) -> tuple[dict[str, Any], str]:
        cache_key = f"wikidata::{sparql.strip()}"
        if use_cache:
            cached = self._read_cache(cache_key)
            if cached is not None:
                return cached["payload"], cached.get("url", self.config.endpoints.wikidata_sparql)

        owns_client = self._client is None
        client = self._client or httpx.Client(timeout=self.config.request_timeout_s)
        headers = self.build_headers()
        errors: list[str] = []

        try:
            for endpoint in self._endpoints():
                try:
                    self._respect_pacing()
                    resp = client.get(endpoint, params={"query": sparql, "format": "json"}, headers=headers)
                    self._last_request_ts = time.monotonic()

                    if resp.status_code == 429:
                        retry_after = resp.headers.get("Retry-After")
                        raise WikidataRateLimitError(
                            f"{endpoint} returned HTTP 429 (Retry-After={retry_after!r})"
                        )
                    if resp.status_code == 403:
                        raise WikidataAccessError(
                            f"{endpoint} returned HTTP 403 Forbidden. Set COSMORA_CONTACT (project URL/email) in User-Agent."
                        )
                    if resp.status_code == 503:
                        raise WikidataAccessError(f"{endpoint} returned HTTP 503 Service Unavailable")
                    if resp.status_code != 200:
                        raise AdapterError(f"{endpoint} returned HTTP {resp.status_code}")

                    payload = resp.json()
                    if not isinstance(payload, dict) or "results" not in payload:
                        raise AdapterError(f"{endpoint} returned unexpected SPARQL JSON structure")

                    if use_cache:
                        self._write_cache(cache_key, endpoint, payload)
                    return payload, endpoint
                except (httpx.HTTPError, ValueError, AdapterError) as exc:
                    errors.append(f"{endpoint}: {exc}")
        finally:
            if owns_client:
                client.close()

        raise AdapterError("All Wikidata SPARQL endpoints failed: " + " | ".join(errors))

    def fetch_entity_by_qid(self, qid: str, use_cache: bool = True) -> dict[str, Any] | None:
        cleaned = qid.strip().upper()
        if not (cleaned.startswith("Q") and cleaned[1:].isdigit()):
            raise ValueError(f"Invalid Wikidata QID: {qid!r}")
        sparql = f"""
        SELECT ?item ?itemLabel ?itemDescription WHERE {{
          BIND(wd:{cleaned} AS ?item)
          SERVICE wikibase:label {{ bd:serviceParam wikibase:language "en". }}
        }} LIMIT 1
        """
        payload, endpoint = self.run_sparql(sparql, use_cache=use_cache)
        bindings = payload["results"].get("bindings", [])
        if not bindings:
            return None
        row = bindings[0]
        return {
            "qid": cleaned,
            "label": row.get("itemLabel", {}).get("value"),
            "description": row.get("itemDescription", {}).get("value"),
            "url": f"https://www.wikidata.org/wiki/{cleaned}",
            "_provenance": {"endpoint": endpoint},
        }
