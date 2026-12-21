"""Shared HTTP adapter base with configurable timeout, retries, pacing, and raw caching."""

from __future__ import annotations

import hashlib
import json
import time
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import httpx
from ..config import PipelineConfig


class AdapterError(RuntimeError):
    """Raised when an external archive returns an invalid or failed response."""


class BaseAdapter:
    adapter_name: str = "base"

    def __init__(
        self,
        config: PipelineConfig,
        client: httpx.Client | None = None,
        min_interval_s: float = 0.0,
    ) -> None:
        self.config = config
        self._client = client
        self._min_interval_s = min_interval_s
        self._last_request_ts = 0.0

    def _cache_path(self, cache_key: str) -> Path:
        digest = hashlib.sha256(cache_key.encode("utf-8")).hexdigest()[:16]
        return self.config.raw_dir / self.adapter_name / f"{digest}.json"

    def _read_cache(self, cache_key: str) -> dict[str, Any] | None:
        path = self._cache_path(cache_key)
        if not path.exists():
            return None
        try:
            data = json.loads(path.read_text(encoding="utf-8"))
            if isinstance(data, dict) and "payload" in data:
                return data
        except (OSError, json.JSONDecodeError):
            return None
        return None

    def _write_cache(self, cache_key: str, url: str, payload: Any) -> None:
        path = self._cache_path(cache_key)
        path.parent.mkdir(parents=True, exist_ok=True)
        record = {
            "adapter": self.adapter_name,
            "url": url,
            "accessedAt": datetime.now(timezone.utc).isoformat(),
            "payload": payload,
        }
        path.write_text(json.dumps(record, indent=2, ensure_ascii=False), encoding="utf-8")

    def _respect_pacing(self) -> None:
        if self._min_interval_s <= 0:
            return
        elapsed = time.monotonic() - self._last_request_ts
        if elapsed < self._min_interval_s:
            time.sleep(self._min_interval_s - elapsed)

    def fetch_json(
        self,
        url: str,
        params: dict[str, str] | None = None,
        headers: dict[str, str] | None = None,
        use_cache: bool = True,
    ) -> Any:
        cache_key = json.dumps({"url": url, "params": params or {}}, sort_keys=True)
        if use_cache:
            cached = self._read_cache(cache_key)
            if cached is not None:
                return cached["payload"]

        req_headers = {"User-Agent": self.config.user_agent, "Accept": "application/json"}
        if headers:
            req_headers.update(headers)

        owns_client = self._client is None
        client = self._client or httpx.Client(timeout=self.config.request_timeout_s)
        last_error: Exception | None = None

        try:
            for attempt in range(self.config.max_retries + 1):
                try:
                    self._respect_pacing()
                    response = client.get(url, params=params, headers=req_headers)
                    self._last_request_ts = time.monotonic()
                    response.raise_for_status()
                    payload = response.json()
                    if not isinstance(payload, (dict, list)):
                        raise AdapterError(f"{self.adapter_name}: unexpected JSON root type")
                    if use_cache:
                        self._write_cache(cache_key, url, payload)
                    return payload
                except (httpx.HTTPError, ValueError, AdapterError) as exc:
                    last_error = exc
                    if attempt < self.config.max_retries:
                        time.sleep(self.config.retry_backoff_s * (2**attempt))
        finally:
            if owns_client:
                client.close()

        raise AdapterError(f"{self.adapter_name} request failed: {last_error}")
