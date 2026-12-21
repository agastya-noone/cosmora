"""SIMBAD TAP adapter with mirror fallback, GET/POST support, and capabilities checks."""

from __future__ import annotations

from typing import Any

import httpx
from .base import AdapterError, BaseAdapter


class SimbadAdapter(BaseAdapter):
    adapter_name = "simbad"

    def _base_mirrors(self) -> list[str]:
        seen: list[str] = []
        for url in [self.config.endpoints.simbad_tap, *self.config.endpoints.simbad_mirrors]:
            cleaned = url.rstrip("/")
            if cleaned.endswith("/sync"):
                cleaned = cleaned[:-5]
            if cleaned not in seen:
                seen.append(cleaned)
        return seen

    def check_capabilities(self, base_url: str) -> tuple[bool, int | None, str]:
        cap_url = f"{base_url.rstrip('/')}/capabilities"
        owns_client = self._client is None
        client = self._client or httpx.Client(timeout=self.config.request_timeout_s)
        try:
            resp = client.get(cap_url, headers={"User-Agent": self.config.user_agent})
            return (resp.status_code == 200, resp.status_code, resp.text[:240])
        except httpx.HTTPError as exc:
            return (False, None, f"{type(exc).__name__}: {exc}")
        finally:
            if owns_client:
                client.close()

    def _execute_tap_sync(
        self,
        client: httpx.Client,
        base_url: str,
        query: str,
        method: str,
    ) -> dict[str, Any]:
        sync_url = f"{base_url.rstrip('/')}/sync"
        params = {
            "request": "doQuery",
            "lang": "adql",
            "format": "json",
            "query": query,
        }
        headers = {"User-Agent": self.config.user_agent, "Accept": "application/json"}
        if method == "POST":
            resp = client.post(sync_url, data=params, headers=headers)
        else:
            resp = client.get(sync_url, params=params, headers=headers)

        if resp.status_code != 200:
            raise AdapterError(f"{method} {sync_url} returned HTTP {resp.status_code}: {resp.text[:160]}")

        try:
            payload = resp.json()
        except ValueError as exc:
            raise AdapterError(f"{method} {sync_url} returned non-JSON body: {exc}") from exc

        if not isinstance(payload, dict) or "data" not in payload or "metadata" not in payload:
            raise AdapterError(f"{method} {sync_url} returned unexpected TAP JSON structure")
        return payload

    def fetch_object(
        self,
        identifier: str,
        use_cache: bool = True,
        methods: tuple[str, ...] = ("GET", "POST"),
    ) -> dict[str, Any] | None:
        safe_id = identifier.replace("'", "''")
        query = (
            f"SELECT b.main_id, b.otype, b.ra, b.dec, b.sp_type "
            f"FROM basic AS b JOIN ident AS i ON i.oidref = b.oid "
            f"WHERE i.id = '{safe_id}'"
        )
        cache_key = f"simbad::{identifier}"
        if use_cache:
            cached = self._read_cache(cache_key)
            if cached is not None:
                return cached["payload"]

        owns_client = self._client is None
        client = self._client or httpx.Client(timeout=self.config.request_timeout_s)
        errors: list[str] = []

        try:
            for base_url in self._base_mirrors():
                for method in methods:
                    try:
                        payload = self._execute_tap_sync(client, base_url, query, method)
                        rows = payload.get("data") or []
                        if not rows:
                            # Valid query but zero matching rows: preserve provenance, never treat as matched entity.
                            return None
                        cols = [col["name"] for col in payload["metadata"]]
                        result = dict(zip(cols, rows[0]))
                        result["_provenance"] = {
                            "endpoint": f"{base_url}/sync",
                            "method": method,
                            "queryIdentifier": identifier,
                        }
                        if use_cache:
                            self._write_cache(cache_key, f"{base_url}/sync", result)
                        return result
                    except (httpx.HTTPError, AdapterError) as exc:
                        errors.append(f"{base_url} [{method}]: {exc}")
        finally:
            if owns_client:
                client.close()

        raise AdapterError(f"All SIMBAD mirrors failed for {identifier!r}: " + " | ".join(errors))
