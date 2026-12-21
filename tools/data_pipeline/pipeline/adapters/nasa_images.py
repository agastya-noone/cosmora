"""NASA Image and Video Library API adapter with query normalization & credit extraction."""

from __future__ import annotations

import re
from typing import Any
from .base import AdapterError, BaseAdapter

CREDIT_PATTERN = re.compile(
    r"(?:Image\s+)?Credit[s]?\s*:\s*([^<\n\r]+?)(?:\s+Read more:|\s+NASA image use policy\.|$)",
    re.IGNORECASE,
)


def normalize_search_queries(original_query: str) -> list[str]:
    """Produces ordered search query variants: original first, then punctuation-normalized fallback."""
    queries: list[str] = []
    trimmed = original_query.strip()
    if trimmed:
        queries.append(trimmed)

    sanitized = trimmed.replace("*", "").replace("–", " ").replace("—", " ")
    sanitized = re.sub(r"[^\w\s-]", " ", sanitized)
    sanitized = re.sub(r"\s+", " ", sanitized).strip()
    if sanitized and sanitized not in queries:
        queries.append(sanitized)

    return queries


def extract_credit_from_description(description: str | None) -> str | None:
    """Extracts inline credit statements (e.g., 'Credit: ESO/M. Kornmesser') separately from copyright."""
    if not description:
        return None
    match = CREDIT_PATTERN.search(description)
    if not match:
        return None
    credit = re.sub(r"<[^>]+>", "", match.group(1)).strip(" .;")
    return credit or None


class NasaImagesAdapter(BaseAdapter):
    adapter_name = "nasa_images"

    def search_images(
        self,
        query: str,
        page_size: int = 5,
        use_cache: bool = True,
        alternate_queries: list[str] | None = None,
    ) -> list[dict[str, Any]]:
        candidates = normalize_search_queries(query)
        for alt in alternate_queries or []:
            for variant in normalize_search_queries(alt):
                if variant not in candidates:
                    candidates.append(variant)

        for candidate in candidates:
            payload = self.fetch_json(
                self.config.endpoints.nasa_images,
                params={"q": candidate, "media_type": "image", "page_size": str(page_size)},
                use_cache=use_cache,
            )
            if not isinstance(payload, dict) or "collection" not in payload:
                raise AdapterError("NASA Images API returned unexpected JSON structure")
            items = payload["collection"].get("items", [])
            if not items:
                continue

            results: list[dict[str, Any]] = []
            for item in items:
                data_list = item.get("data") or []
                if not data_list:
                    continue
                data = data_list[0]
                links = item.get("links") or []
                preview_url = links[0].get("href") if links else None
                nasa_id = data.get("nasa_id")
                description = data.get("description")
                extracted_credit = extract_credit_from_description(description)
                copyright_notice = data.get("copyright")
                results.append(
                    {
                        "nasaId": nasa_id,
                        "title": data.get("title"),
                        "description": description,
                        "creator": data.get("photographer") or data.get("secondary_creator") or data.get("center"),
                        "extractedCredit": extracted_credit,
                        "copyrightNotice": copyright_notice,
                        "mediaType": data.get("media_type"),
                        "dateCreated": data.get("date_created"),
                        "assetUrl": preview_url,
                        "itemUrl": f"https://images.nasa.gov/details/{nasa_id}" if nasa_id else None,
                        "originalQuery": query,
                        "searchQueryUsed": candidate,
                        "requiresLicenseReview": True,
                        "requiresThirdPartyReview": bool(copyright_notice) or bool(
                            extracted_credit and "eso" in extracted_credit.lower()
                        ),
                    }
                )
            return results

        return []
