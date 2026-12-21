"""Spherical cross-match validation for astronomical coordinates (e.g. Gaia DR3 vs reference coords)."""

from __future__ import annotations

import math
from dataclasses import dataclass, field


def angular_separation_arcsec(ra1_deg: float, dec1_deg: float, ra2_deg: float, dec2_deg: float) -> float:
    """Computes great-circle angular separation between two ICRS coordinates in arcseconds (Haversine)."""
    r_ra1 = math.radians(ra1_deg)
    r_dec1 = math.radians(dec1_deg)
    r_ra2 = math.radians(ra2_deg)
    r_dec2 = math.radians(dec2_deg)

    d_ra = r_ra2 - r_ra1
    d_dec = r_dec2 - r_dec1

    sin_half_dec = math.sin(d_dec * 0.5)
    sin_half_ra = math.sin(d_ra * 0.5)
    a = sin_half_dec * sin_half_dec + math.cos(r_dec1) * math.cos(r_dec2) * sin_half_ra * sin_half_ra
    a = min(1.0, max(0.0, a))
    angle_rad = 2.0 * math.asin(math.sqrt(a))
    return math.degrees(angle_rad) * 3600.0


@dataclass
class CrossMatchCandidate:
    source_id: str
    ra_deg: float
    dec_deg: float
    separation_arcsec: float
    epoch: str | None = None
    ra_error_mas: float | None = None
    dec_error_mas: float | None = None


@dataclass
class CrossMatchResult:
    status: str  # "matched" | "ambiguous" | "rejected" | "missing_coords"
    selected: CrossMatchCandidate | None = None
    candidates_within_radius: list[CrossMatchCandidate] = field(default_factory=list)
    radius_arcsec: float = 0.0
    reason: str = ""


def validate_crossmatch(
    target_ra_deg: float | None,
    target_dec_deg: float | None,
    candidates: list[dict],
    radius_arcsec: float = 5.0,
    epoch: str | None = "J2016.0",
) -> CrossMatchResult:
    """Validates candidate Gaia/catalogue sources against a target coordinate.

    Never assigns a source from a broad sky-box query without checking angular separation.
    Flags multiple candidates within `radius_arcsec` as 'ambiguous' for human review.
    """
    if target_ra_deg is None or target_dec_deg is None:
        return CrossMatchResult(
            status="missing_coords",
            radius_arcsec=radius_arcsec,
            reason="Target entity lacks reference coordinates for positional cross-match.",
        )

    matched: list[CrossMatchCandidate] = []
    for cand in candidates:
        c_ra = cand.get("ra")
        c_dec = cand.get("dec")
        sid = cand.get("source_id")
        if c_ra is None or c_dec is None or sid is None:
            continue
        sep = angular_separation_arcsec(float(target_ra_deg), float(target_dec_deg), float(c_ra), float(c_dec))
        if sep <= radius_arcsec:
            matched.append(
                CrossMatchCandidate(
                    source_id=str(sid),
                    ra_deg=float(c_ra),
                    dec_deg=float(c_dec),
                    separation_arcsec=round(sep, 4),
                    epoch=epoch,
                    ra_error_mas=cand.get("ra_error"),
                    dec_error_mas=cand.get("dec_error"),
                )
            )

    matched.sort(key=lambda c: c.separation_arcsec)

    if len(matched) == 0:
        return CrossMatchResult(
            status="rejected",
            radius_arcsec=radius_arcsec,
            reason=f"No candidates found within {radius_arcsec}\" matching radius.",
        )
    if len(matched) == 1:
        return CrossMatchResult(
            status="matched",
            selected=matched[0],
            candidates_within_radius=matched,
            radius_arcsec=radius_arcsec,
            reason=f"Single candidate within {radius_arcsec}\" (sep={matched[0].separation_arcsec}\").",
        )
    return CrossMatchResult(
        status="ambiguous",
        selected=None,
        candidates_within_radius=matched,
        radius_arcsec=radius_arcsec,
        reason=f"{len(matched)} candidates fall within {radius_arcsec}\"; requires manual review.",
    )
