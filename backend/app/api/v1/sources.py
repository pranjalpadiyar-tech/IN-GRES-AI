from typing import List, Optional
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.core.database import get_db
from app.api.deps import get_current_user_optional, require_admin, require_researcher_or_admin
from app.models.source import (
    SourceCategory,
    CredibilityTier,
    TrustedSource,
    SourceCreate,
    SourceUpdate,
)
from app.services.sources_registry import sources_registry, DEFAULT_TRUSTED_SOURCES
from app.services.source_evaluation_service import source_evaluator

router = APIRouter(prefix="/sources", tags=["Trusted Sources Registry"])

@router.get("", response_model=List[TrustedSource])
async def list_trusted_sources(
    category: Optional[SourceCategory] = None,
    tier: Optional[CredibilityTier] = None,
    topic: Optional[str] = None,
    query: Optional[str] = None,
    is_active: bool = True,
    limit: int = Query(50, ge=1, le=200),
    db = Depends(get_db),
):
    """
    Retrieve authoritative trusted groundwater and hydrology sources.
    Supports filtering by category, credibility tier, topic, or search keyword.
    """
    cat_val = category.value if category else None
    tier_val = tier.value if tier else None
    sources = sources_registry.query_sources(
        category=cat_val,
        tier=tier_val,
        topic=topic,
        query=query,
        is_active=is_active,
        limit=limit,
        db=db,
    )
    return [TrustedSource(**s) for s in sources]

@router.get("/categories")
async def get_source_categories(db = Depends(get_db)):
    """Return all 7 standard source categories with descriptions and credibility tier mapping."""
    return [
        {
            "id": SourceCategory.GOVERNMENT_INDIA.value,
            "label": "Government of India Sources",
            "tier": CredibilityTier.TIER_1_OFFICIAL_GOVT.value,
            "description": "Statutory central and state bodies (CGWB, India-WRIS, Ministry of Jal Shakti, State WRDs).",
        },
        {
            "id": SourceCategory.GOVERNMENT_INTERNATIONAL.value,
            "label": "International Government & Scientific Agencies",
            "tier": CredibilityTier.TIER_2_INTL_GOVT_ORG.value,
            "description": "Global government hydrological research bodies (USGS, NASA Earthdata, EEA).",
        },
        {
            "id": SourceCategory.INTERNATIONAL_ORG.value,
            "label": "International Intergovernmental Organizations",
            "tier": CredibilityTier.TIER_2_INTL_GOVT_ORG.value,
            "description": "United Nations and global water coordination organizations (UNESCO-IHP, FAO AQUASTAT, World Bank, WMO).",
        },
        {
            "id": SourceCategory.ACADEMIC_RESEARCH.value,
            "label": "Peer-Reviewed Journals & Academic Institutions",
            "tier": CredibilityTier.TIER_3_PEER_REVIEWED.value,
            "description": "High-impact peer-reviewed journals (Nature Water, Elsevier, Springer) and IIT/NIH research labs.",
        },
        {
            "id": SourceCategory.REPUTABLE_RESEARCH_ORG.value,
            "label": "Reputable Environmental Research Organizations",
            "tier": CredibilityTier.TIER_5_REPUTABLE_RESEARCH.value,
            "description": "Non-profit scientific research institutes (CSE India, WRI Aqueduct, TERI, IWMI).",
        },
        {
            "id": SourceCategory.REPUTABLE_NEWS.value,
            "label": "Reputable Science & Environmental News",
            "tier": CredibilityTier.TIER_6_REPUTABLE_NEWS.value,
            "description": "Verified environmental investigative journalism (Down to Earth, The Hindu Sci-Tech, Mongabay).",
        },
        {
            "id": SourceCategory.OTHER_WEB.value,
            "label": "Other Web Sources",
            "tier": CredibilityTier.TIER_7_OTHER_WEB.value,
            "description": "General web sources subject to rigorous credibility filtering and cross-verification.",
        },
    ]

@router.get("/{source_id}", response_model=TrustedSource)
async def get_trusted_source(source_id: str, db = Depends(get_db)):
    """Retrieve details of a specific trusted source by its ID."""
    src = sources_registry.get_source_by_id(source_id, db=db)
    if not src:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Source with ID '{source_id}' not found in registry.",
        )
    return TrustedSource(**src)

@router.post("", response_model=TrustedSource, status_code=status.HTTP_201_CREATED)
async def create_trusted_source(
    payload: SourceCreate,
    current_user: dict = Depends(require_researcher_or_admin),
    db = Depends(get_db),
):
    """Add a new trusted source to the registry (requires Researcher or Admin role)."""
    existing = db.trusted_sources.find_one({"id": payload.id})
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"A source with ID '{payload.id}' already exists.",
        )

    domain = payload.domain or source_evaluator.extract_domain(payload.url)
    cat, tier, trust = source_evaluator.classify_source(payload.url, domain=domain, db=db)

    new_source = {
        "id": payload.id,
        "name": payload.name,
        "url": payload.url,
        "domain": domain,
        "category": payload.category.value,
        "credibility_tier": payload.credibility_tier.value if payload.credibility_tier else tier.value,
        "trust_score": payload.trust_score if payload.trust_score is not None else trust,
        "description": payload.description,
        "is_active": payload.is_active,
        "verification_status": payload.verification_status,
        "last_crawled_at": datetime.now(timezone.utc),
        "topics": [t.lower() for t in payload.topics],
        "geographic_scope": payload.geographic_scope,
    }

    db.trusted_sources.insert_one(new_source)
    # Also update memory cache
    sources_registry._memory_sources[payload.id] = new_source.copy()

    return TrustedSource(**new_source)

@router.put("/{source_id}", response_model=TrustedSource)
async def update_trusted_source(
    source_id: str,
    payload: SourceUpdate,
    current_user: dict = Depends(require_admin),
    db = Depends(get_db),
):
    """Update an existing trusted source (requires Admin role)."""
    src = db.trusted_sources.find_one({"id": source_id})
    if not src:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Source with ID '{source_id}' not found.",
        )

    update_fields = {}
    if payload.name is not None:
        update_fields["name"] = payload.name
    if payload.url is not None:
        update_fields["url"] = payload.url
        update_fields["domain"] = source_evaluator.extract_domain(payload.url)
    if payload.category is not None:
        update_fields["category"] = payload.category.value
    if payload.credibility_tier is not None:
        update_fields["credibility_tier"] = payload.credibility_tier.value
    if payload.trust_score is not None:
        update_fields["trust_score"] = payload.trust_score
    if payload.description is not None:
        update_fields["description"] = payload.description
    if payload.is_active is not None:
        update_fields["is_active"] = payload.is_active
    if payload.verification_status is not None:
        update_fields["verification_status"] = payload.verification_status
    if payload.topics is not None:
        update_fields["topics"] = [t.lower() for t in payload.topics]
    if payload.geographic_scope is not None:
        update_fields["geographic_scope"] = payload.geographic_scope

    update_fields["last_crawled_at"] = datetime.now(timezone.utc)

    db.trusted_sources.update_one({"id": source_id}, {"$set": update_fields})
    updated = db.trusted_sources.find_one({"id": source_id})
    updated["_id"] = str(updated["_id"])
    sources_registry._memory_sources[source_id] = updated.copy()

    return TrustedSource(**updated)

@router.delete("/{source_id}", status_code=status.HTTP_200_OK)
async def delete_trusted_source(
    source_id: str,
    current_user: dict = Depends(require_admin),
    db = Depends(get_db),
):
    """Deactivate or remove a trusted source from the active registry (requires Admin role)."""
    res = db.trusted_sources.delete_one({"id": source_id})
    if res.deleted_count == 0:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Source with ID '{source_id}' not found.",
        )
    sources_registry._memory_sources.pop(source_id, None)
    return {"message": f"Source '{source_id}' successfully removed from registry.", "status": "deleted"}

@router.post("/refresh", status_code=status.HTTP_200_OK)
async def refresh_sources_registry(
    current_user: dict = Depends(require_admin),
    db = Depends(get_db),
):
    """Resynchronize the default master trusted sources catalog into MongoDB."""
    count = sources_registry.sync_to_db(db)
    return {
        "message": "Trusted sources registry synchronized successfully.",
        "total_sources": count,
        "synced_at": datetime.now(timezone.utc).isoformat(),
    }
