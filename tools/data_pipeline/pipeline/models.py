"""Strongly typed Pydantic models matching COSMORA's frontend schema with provenance extensions."""

from __future__ import annotations

from typing import Any, Literal
from pydantic import BaseModel, Field

CurationStatus = Literal["proposed", "approved", "rejected"]
VerificationStatus = Literal["unverified", "needs_review", "verified"]
ArtworkStatus = Literal["needs_review", "rejected", "approved", "procedural"]
EntityType = Literal[
    "astronomical_object",
    "physical_concept",
    "scientific_law",
    "instrument",
    "mission",
    "person",
    "astronomical_structure",
    "celestial_system",
    "phenomenon",
]
FactVerificationStatus = Literal["verified", "needs_review", "disputed", "unavailable"]
FactKind = Literal[
    "observational_measurement",
    "derived_quantity",
    "published_theoretical",
    "historical",
    "editorial_description",
]
EvidenceType = Literal[
    "direct_observation",
    "published_research",
    "historical",
    "theoretical",
    "curated_context",
]
RelationshipType = Literal[
    "observed_by",
    "located_in",
    "orbits",
    "discovered_by",
    "part_of",
    "powered_by",
    "predicted_by",
    "explained_by",
    "associated_with",
]
SourceType = Literal[
    "archive_tap",
    "catalogue",
    "observatory",
    "agency",
    "knowledge_graph",
    "image_library",
    "publication",
    "editorial",
]
ImageCategory = Literal[
    "nasa_institutional",
    "wikimedia_commons",
    "approved_third_party",
    "procedural_emblem",
]


class SourceRecord(BaseModel):
    id: str
    title: str
    publisher: str
    url: str
    sourceType: SourceType = "editorial"
    accessedAt: str | None = None
    publishedAt: str | None = None
    version: str | None = None
    doi: str | None = None
    bibcode: str | None = None
    license: str | None = None
    attribution: str | None = None


class FactRecord(BaseModel):
    field: str
    value: Any = None
    unit: str | None = None
    sourceId: str
    originalSourceField: str | None = None
    referenceId: str | None = None
    factKind: FactKind = "observational_measurement"
    verificationStatus: FactVerificationStatus = "needs_review"
    alternatives: list[dict[str, Any]] = Field(default_factory=list)
    note: str | None = None


class ClusterCoords(BaseModel):
    x: float
    y: float
    z: float


class ClusterConfig(BaseModel):
    center: ClusterCoords
    spread: ClusterCoords
    tilt: float = 0.0


class DeckRecord(BaseModel):
    id: str
    number: str
    slug: str
    title: str
    color: str
    description: str
    cluster: ClusterConfig


class CardRecord(BaseModel):
    """Backward-compatible with src/data/types.ts Card interface."""

    id: str
    canonicalId: str | None = None
    slug: str
    title: str
    code: str
    category: str
    deckId: str
    description: str
    summary: str
    importance: float = Field(ge=0.2, le=1.0)
    image: str | None = None
    sourceIds: list[str] = Field(default_factory=list)
    externalIds: dict[str, str] = Field(default_factory=dict)
    facts: list[FactRecord] = Field(default_factory=list)
    curationStatus: CurationStatus = "approved"
    verificationStatus: VerificationStatus = "needs_review"
    entityType: EntityType | None = None


class EdgeRecord(BaseModel):
    """Backward-compatible with src/data/types.ts Edge interface."""

    id: str
    source: str
    target: str
    canonicalSourceId: str | None = None
    canonicalTargetId: str | None = None
    relationship: str
    description: str
    sourceIds: list[str] = Field(default_factory=list)
    isIllustrative: bool = False
    evidenceType: EvidenceType = "curated_context"
    verificationStatus: VerificationStatus = "needs_review"


class ImageManifestRecord(BaseModel):
    entityId: str
    category: ImageCategory
    localPath: str
    originalSourceUrl: str | None = None
    sourceTitle: str
    creator: str | None = None
    copyrightHolder: str | None = None
    licenseId: str
    licenseUrl: str | None = None
    attributionText: str
    retrievedAt: str | None = None
    width: int = Field(ge=0)
    height: int = Field(ge=0)
    verificationStatus: VerificationStatus = "needs_review"
    artworkStatus: ArtworkStatus | None = None
    reviewNote: str | None = None


class RegistryEntity(BaseModel):
    id: str
    legacyId: str | None = None
    name: str
    deckId: str
    category: str
    rationale: str
    aliases: list[str] = Field(default_factory=list)
    externalIds: dict[str, str] = Field(default_factory=dict)
    curationStatus: CurationStatus = "proposed"
    verificationStatus: VerificationStatus = "unverified"


class RegistryRelationship(BaseModel):
    id: str
    sourceId: str
    targetId: str
    legacySourceId: str | None = None
    legacyTargetId: str | None = None
    relationshipType: RelationshipType
    explanation: str
    supportingSourceIds: list[str] = Field(default_factory=list)
    evidenceType: EvidenceType = "curated_context"
    verificationStatus: VerificationStatus = "needs_review"
    isIllustrative: bool = True


class DatasetManifest(BaseModel):
    datasetVersion: str
    generatedAt: str
    isPrototype: bool = True
    sourceSnapshotDates: dict[str, str] = Field(default_factory=dict)
    entityCount: int
    verifiedEntityCount: int
    unverifiedEntityCount: int
    relationshipCount: int
    verifiedRelationshipCount: int
    pendingRelationshipCount: int
    artworkCount: int
    validationStatus: Literal["passed", "failed"]
    notes: list[str] = Field(default_factory=list)
