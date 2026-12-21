"""Central pipeline configuration with pinned releases and replaceable endpoints."""

from __future__ import annotations

import os
from pathlib import Path
from pydantic import BaseModel, Field


def find_repo_root(start: Path | None = None) -> Path:
    current = (start or Path(__file__)).resolve()
    for parent in (current, *current.parents):
        if (parent / "package.json").exists() and (parent / "data").exists():
            return parent
    return Path.cwd().resolve()


class PipelineEndpoints(BaseModel):
    exoplanet_tap: str = "https://exoplanetarchive.ipac.caltech.edu/TAP/sync"
    gaia_tap: str = "https://gea.esac.esa.int/tap-server/tap/sync"
    gaia_release: str = "gaiadr3"
    simbad_tap: str = "https://simbad.cds.unistra.fr/simbad/sim-tap"
    simbad_mirrors: list[str] = Field(
        default_factory=lambda: [
            "https://simbad.cds.unistra.fr/simbad/sim-tap",
            "https://simbad.cfa.harvard.edu/simbad/sim-tap",
            "https://simbad.idia.ac.za/simbad/sim-tap",
        ]
    )
    nasa_images: str = "https://images-api.nasa.gov/search"
    wikidata_sparql: str = "https://query.wikidata.org/sparql"
    wikidata_mirrors: list[str] = Field(
        default_factory=lambda: [
            "https://query.wikidata.org/sparql",
            "https://query-next.wikidata.org/sparql",
        ]
    )


def default_user_agent() -> str:
    """Builds an identifiable User-Agent without hardcoding personal contact details.

    Supply COSMORA_CONTACT (project URL or email) via environment variable or config.
    """
    contact = os.environ.get("COSMORA_CONTACT", "").strip()
    if contact:
        return f"COSMORA-DataPipeline/0.2 ({contact}) httpx"
    return "COSMORA-DataPipeline/0.2 (educational astronomy atlas; contact unset)"


class PipelineConfig(BaseModel):
    repo_root: Path = Field(default_factory=find_repo_root)
    dataset_version: str = "1.0.0-d1.2"
    request_timeout_s: float = 20.0
    max_retries: int = 2
    retry_backoff_s: float = 1.0
    wikidata_min_interval_s: float = 1.5
    user_agent: str = Field(default_factory=default_user_agent)
    contact: str | None = Field(default_factory=lambda: os.environ.get("COSMORA_CONTACT") or None)
    endpoints: PipelineEndpoints = Field(default_factory=PipelineEndpoints)

    @property
    def data_dir(self) -> Path:
        return self.repo_root / "data"

    @property
    def curation_dir(self) -> Path:
        return self.data_dir / "curation"

    @property
    def raw_dir(self) -> Path:
        return self.data_dir / "raw"

    @property
    def generated_dir(self) -> Path:
        return self.data_dir / "generated"

    @property
    def reports_dir(self) -> Path:
        return self.data_dir / "reports"

    @property
    def public_cosmos_dir(self) -> Path:
        return self.repo_root / "public" / "cosmos"
