"""Artwork licensing and attribution report."""

from __future__ import annotations

from ..models import ImageManifestRecord


def build_attribution_report(images: list[ImageManifestRecord]) -> str:
    lines = [
        "# COSMORA Artwork Attribution Report",
        "",
        f"Total manifest entries: **{len(images)}**",
        "",
        "| Entity | Asset Path | Category | License | Status |",
        "| --- | --- | --- | --- | --- |",
    ]
    for img in images:
        lines.append(
            f"| `{img.entityId}` | `{img.localPath}` | `{img.category}` | `{img.licenseId}` | `{img.verificationStatus}` |"
        )
    lines.append("")
    return "\n".join(lines)
