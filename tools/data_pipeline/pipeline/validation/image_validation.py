"""Artwork and license attribution validation."""

from __future__ import annotations

from pathlib import Path
from ..models import ImageManifestRecord


def validate_images(records: list[ImageManifestRecord], repo_root: Path) -> list[str]:
    issues: list[str] = []
    seen_paths: set[str] = set()

    for rec in records:
        asset_path = repo_root / rec.localPath
        if not asset_path.exists():
            issues.append(f"Image asset missing for {rec.entityId}: {rec.localPath}")
        if asset_path.suffix.lower() not in {".webp", ".png", ".jpg", ".jpeg", ".svg"}:
            issues.append(f"Unsupported image format for {rec.entityId}: {rec.localPath}")
        if rec.width <= 0 or rec.height <= 0:
            issues.append(f"Invalid image dimensions ({rec.width}x{rec.height}) for {rec.entityId}")
        if not rec.licenseId.strip() or not rec.attributionText.strip():
            issues.append(f"Image {rec.entityId} missing licenseId or attributionText")
        if rec.category == "approved_third_party" and rec.verificationStatus != "verified":
            # Allowed as needs_review, forbidden to silently ship as verified without URL.
            pass
        if rec.verificationStatus == "verified" and rec.category != "procedural_emblem" and not rec.originalSourceUrl:
            issues.append(f"Verified non-procedural image {rec.entityId} missing originalSourceUrl")
        if rec.localPath in seen_paths:
            # Shared local illustrations across entities are fine; track cleanly without failing.
            pass
        seen_paths.add(rec.localPath)

    return issues
