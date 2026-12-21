"""Explicit unit normalization utilities preserving nulls and uncertainty checks."""

from __future__ import annotations

LIGHT_YEAR_PER_PARSEC = 3.261563777
ALLOWED_UNITS = {
    "deg",
    "mas",
    "mas/yr",
    "mag",
    "pc",
    "ly",
    "days",
    "years",
    "M_sun",
    "M_earth",
    "R_earth",
    "R_jup",
    "km",
    "AU",
    "K",
    "unitless",
}


def safe_float(value: object) -> float | None:
    if value is None or value == "":
        return None
    try:
        num = float(value)  # type: ignore[arg-type]
    except (TypeError, ValueError):
        return None
    if num != num:  # NaN check
        return None
    return num


def parallax_to_distance_pc(
    parallax_mas: float | None,
    parallax_error_mas: float | None = None,
    max_relative_error: float = 0.2,
) -> tuple[float | None, str]:
    """Safely converts positive, low-uncertainty parallax (mas) to parsecs.

    Returns (distance_pc, status). Refuses to convert negative, zero, missing,
    or high-uncertainty parallaxes into naive inverted distances.
    """
    if parallax_mas is None:
        return None, "unavailable"
    if parallax_mas <= 0:
        return None, "invalid_non_positive_parallax"
    if parallax_error_mas is not None and parallax_error_mas >= 0:
        rel_error = parallax_error_mas / parallax_mas
        if rel_error > max_relative_error:
            return None, "high_uncertainty_needs_bayesian_prior"
    return round(1000.0 / parallax_mas, 4), "derived_simple_inversion"


def parsecs_to_light_years(distance_pc: float | None) -> float | None:
    if distance_pc is None:
        return None
    return round(distance_pc * LIGHT_YEAR_PER_PARSEC, 4)
