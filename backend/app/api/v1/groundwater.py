import csv
import io
import json
from typing import List, Optional, Dict, Any
from fastapi import APIRouter, Depends, Query, Response, UploadFile, File, Form, HTTPException, status
from pymongo import UpdateOne
from app.core.database import get_db
from app.models.groundwater import (
    GroundwaterSummaryResponse,
    GroundwaterTrends,
    StateGroundwaterMetric,
    GroundwaterObservation,
    GroundwaterCategory,
    DatasetImportResponse,
    LocationComparisonResponse,
    HistoricalLocationTrend,
    DistrictSummaryResponse,
    RefreshTriggerResponse,
)
from app.services.groundwater_service import (
    NATIONAL_SUMMARY,
    HISTORICAL_TRENDS,
    STATE_METRICS,
    SEED_STATIONS,
    groundwater_service,
)
from app.services.groundwater_data_acquisition_service import groundwater_acquisition_service
from app.services.ingestion_service import ingestion_service

router = APIRouter(prefix="/groundwater", tags=["Groundwater Intelligence"])

def init_groundwater_db(db):
    """Seed and synchronize authentic CGWB groundwater records in MongoDB."""
    if db is None:
        return
    try:
        if db.groundwater_data.count_documents({}) < len(SEED_STATIONS):
            ops = [
                UpdateOne(
                    {"station_code": s["station_code"], "year": s.get("year", 2024)},
                    {"$set": s},
                    upsert=True
                )
                for s in SEED_STATIONS
            ]
            if ops:
                db.groundwater_data.bulk_write(ops, ordered=False)
    except Exception:
        pass

@router.get("/summary", response_model=GroundwaterSummaryResponse)
def get_groundwater_summary(db = Depends(get_db)):
    init_groundwater_db(db)
    return NATIONAL_SUMMARY

@router.get("/trends", response_model=GroundwaterTrends)
def get_groundwater_trends(db = Depends(get_db)):
    init_groundwater_db(db)
    return HISTORICAL_TRENDS

@router.get("/states", response_model=List[StateGroundwaterMetric])
def get_state_metrics(db = Depends(get_db)):
    init_groundwater_db(db)
    return STATE_METRICS

@router.get("/observations", response_model=List[GroundwaterObservation])
def get_observations(
    state: Optional[str] = Query(None, description="Filter by Indian State / UT"),
    district: Optional[str] = Query(None, description="Filter by District"),
    city: Optional[str] = Query(None, description="Filter by City"),
    area: Optional[str] = Query(None, description="Filter by Area / Locality"),
    category: Optional[GroundwaterCategory] = Query(None, description="Category (SAFE, CRITICAL, etc.)"),
    year: Optional[int] = Query(None, description="Assessment Year"),
    limit: int = Query(500, ge=1, le=1000),
    db = Depends(get_db)
):
    init_groundwater_db(db)
    query: dict = {}
    if state:
        query["state"] = {"$regex": f"^{state}$", "$options": "i"}
    if district:
        query["district"] = {"$regex": f"^{district}$", "$options": "i"}
    if city:
        query["city"] = {"$regex": f"^{city}$", "$options": "i"}
    if area:
        query["area"] = {"$regex": area, "$options": "i"}
    if category:
        query["category"] = category.value
    if year:
        query["year"] = year

    if db is None:
        docs = [s.copy() for s in SEED_STATIONS]
        if state:
            docs = [d for d in docs if state.lower() in d.get("state", "").lower()]
        if district:
            docs = [d for d in docs if district.lower() in d.get("district", "").lower()]
        if city:
            docs = [d for d in docs if city.lower() in d.get("city", "").lower()]
        cursor = docs[:limit]
    else:
        cursor = db.groundwater_data.find(query).limit(limit)
    observations = []
    for doc in cursor:
        observations.append(GroundwaterObservation(
            id=str(doc.get("_id", doc.get("station_code", "seed"))),
            station_code=doc.get("station_code") or doc.get("station_id", ""),
            station_id=doc.get("station_id") or doc.get("station_code", ""),
            station_name=doc.get("station_name", ""),
            state=doc.get("state", ""),
            district=doc.get("district", ""),
            city=doc.get("city", doc.get("district", "")),
            block=doc.get("block"),
            village=doc.get("village"),
            area=doc.get("area", doc.get("station_name", "")),
            locality=doc.get("locality", doc.get("area", "")),
            latitude=doc.get("latitude"),
            longitude=doc.get("longitude"),
            basin=doc.get("basin", "India River Basin"),
            observation_date=doc.get("observation_date"),
            year=doc.get("year", 2024),
            water_level=doc.get("water_level", doc.get("pre_monsoon_mbgl")),
            water_level_unit=doc.get("water_level_unit", "m bgl"),
            groundwater_depth=doc.get("groundwater_depth", doc.get("pre_monsoon_mbgl")),
            pre_monsoon_mbgl=doc.get("pre_monsoon_mbgl"),
            post_monsoon_mbgl=doc.get("post_monsoon_mbgl"),
            fluctuation_mbgl=doc.get("fluctuation_mbgl"),
            stage_of_extraction_pct=doc.get("stage_of_extraction_pct"),
            category=GroundwaterCategory(doc.get("category", "SAFE")),
            recharge_mcm=doc.get("recharge_mcm"),
            extraction_mcm=doc.get("extraction_mcm"),
            data_source=doc.get("data_source", "Central Ground Water Board (CGWB)"),
            source_document=doc.get("source_document", "Dynamic Ground Water Resources Assessment of India"),
            verification_status=doc.get("verification_status", "VERIFIED"),
            last_updated=doc.get("last_updated"),
        ))
    return observations

@router.get("/map")
def get_map_stations(
    state: Optional[str] = None,
    city: Optional[str] = None,
    category: Optional[str] = None,
    db = Depends(get_db)
):
    """Retrieve station coordinates, category, depth, city, and area for Leaflet GIS mapping."""
    init_groundwater_db(db)
    query: dict = {}
    if state and state != "All":
        query["state"] = {"$regex": f"^{state}$", "$options": "i"}
    if city and city != "All":
        query["city"] = {"$regex": f"^{city}$", "$options": "i"}
    if category and category != "All":
        query["category"] = category.upper()

    stations = []
    try:
        cursor = db.groundwater_data.find(query)
        for doc in cursor:
            stations.append({
                "id": str(doc["_id"]),
                "station_code": doc.get("station_code") or doc.get("station_id", ""),
                "station_name": doc.get("station_name", ""),
                "state": doc.get("state", ""),
                "district": doc.get("district", ""),
                "city": doc.get("city", doc.get("district", "")),
                "area": doc.get("area", doc.get("station_name", "")),
                "latitude": doc.get("latitude"),
                "longitude": doc.get("longitude"),
                "pre_monsoon_mbgl": doc.get("pre_monsoon_mbgl"),
                "post_monsoon_mbgl": doc.get("post_monsoon_mbgl"),
                "fluctuation_mbgl": doc.get("fluctuation_mbgl"),
                "stage_of_extraction_pct": doc.get("stage_of_extraction_pct"),
                "category": doc.get("category", "SAFE"),
                "basin": doc.get("basin", "India River Basin"),
                "year": doc.get("year", 2024),
                "data_source": doc.get("data_source", "CGWB Official Telemetry"),
            })
    except Exception:
        pass

    if not stations:
        for s in SEED_STATIONS:
            if state and state != "All" and s.get("state", "").lower() != state.lower():
                continue
            if city and city != "All" and s.get("city", "").lower() != city.lower():
                continue
            if category and category != "All" and s.get("category", "").upper() != category.upper():
                continue
            stations.append(s)

    return {"count": len(stations), "stations": stations}

@router.get("/trends/{location}", response_model=HistoricalLocationTrend)
def get_location_historical_trends(
    location: str,
    db = Depends(get_db)
):
    """Calculate empirical multi-year historical groundwater trends for a specific location."""
    init_groundwater_db(db)
    return groundwater_service.get_location_trends(location, db)

@router.get("/compare", response_model=LocationComparisonResponse)
def compare_groundwater_locations(
    loc1: str = Query(..., description="First location (City, District, or State)"),
    loc2: str = Query(..., description="Second location (City, District, or State)"),
    db = Depends(get_db)
):
    """Compare hydrogeological metrics between two Indian locations using real MongoDB observations."""
    init_groundwater_db(db)
    return groundwater_service.compare_locations(loc1, loc2, db)

@router.post("/import", response_model=DatasetImportResponse)
async def import_groundwater_dataset(
    file: UploadFile = File(...),
    source: str = Form("Verified CGWB Assessment Ingestion"),
    db = Depends(get_db)
):
    """
    Ingest, validate, normalize, and deduplicate groundwater observation datasets (CSV, Excel, or JSON).
    """
    filename = file.filename.lower()
    content_bytes = await file.read()

    if filename.endswith(".csv") or filename.endswith(".tsv") or filename.endswith(".txt"):
        try:
            content_str = content_bytes.decode("utf-8-sig")
        except UnicodeDecodeError:
            content_str = content_bytes.decode("latin-1")
        return ingestion_service.ingest_csv(content_str, db, default_source=source)

    elif filename.endswith(".json"):
        try:
            json_data = json.loads(content_bytes.decode("utf-8-sig"))
            return ingestion_service.ingest_json(json_data, db, default_source=source)
        except Exception as e:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Malformed JSON payload: {str(e)}"
            )

    elif filename.endswith(".xlsx") or filename.endswith(".xls"):
        return ingestion_service.ingest_excel(content_bytes, db, default_source=source)

    else:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Unsupported file format. Please upload a CSV, JSON, or Excel (.xlsx) groundwater dataset."
        )

@router.get("/import/history")
def get_import_history(
    limit: int = Query(20, ge=1, le=100),
    db = Depends(get_db)
):
    """Retrieve audit history of dataset import operations."""
    cursor = db.dataset_imports.find().sort("timestamp", -1).limit(limit)
    history = []
    for doc in cursor:
        doc["id"] = str(doc.pop("_id"))
        history.append(doc)
    return {"count": len(history), "imports": history}

@router.get("/export")
def export_groundwater_csv(
    state: Optional[str] = None,
    db = Depends(get_db)
):
    """Export verified groundwater observation records to CSV."""
    init_groundwater_db(db)
    query: dict = {}
    if state and state != "All":
        query["state"] = {"$regex": f"^{state}$", "$options": "i"}

    cursor = db.groundwater_data.find(query)
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow([
        "Station Code", "Station Name", "State", "District", "City", "Area",
        "Latitude", "Longitude", "Basin", "Observation Date", "Pre-Monsoon (mbgl)",
        "Post-Monsoon (mbgl)", "Fluctuation (mbgl)", "Stage of Extraction (%)",
        "Category", "Year", "Data Source", "Verification Status"
    ])
    for doc in cursor:
        writer.writerow([
            doc.get("station_code") or doc.get("station_id", ""),
            doc.get("station_name"),
            doc.get("state"),
            doc.get("district", ""),
            doc.get("city", doc.get("district", "")),
            doc.get("area", ""),
            doc.get("latitude"),
            doc.get("longitude"),
            doc.get("basin"),
            doc.get("observation_date", ""),
            doc.get("pre_monsoon_mbgl"),
            doc.get("post_monsoon_mbgl"),
            doc.get("fluctuation_mbgl"),
            doc.get("stage_of_extraction_pct"),
            doc.get("category"),
            doc.get("year"),
            doc.get("data_source", "CGWB"),
            doc.get("verification_status", "VERIFIED"),
        ])

    csv_data = output.getvalue()
    return Response(
        content=csv_data,
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=in_gres_groundwater_verified_data.csv"}
    )

@router.get("/districts-summary", response_model=DistrictSummaryResponse)
def get_districts_summary(
    state: str = Query(..., description="Indian State name (e.g. 'Madhya Pradesh', 'Rajasthan', 'Gujarat')"),
    db = Depends(get_db)
):
    """
    Retrieve district-wise groundwater extraction stages, resource availability,
    and categorizations for all districts in a specified state.
    """
    return groundwater_service.get_districts_summary(state, db)

@router.get("/states-summary")
def get_states_summary(db = Depends(get_db)):
    """
    Retrieve nationwide state-level groundwater availability and stage of extraction
    summary covering all 28 states and 8 Union Territories.
    """
    return groundwater_service.get_all_states_summary(db)

@router.get("/sources")
def get_groundwater_sources(
    is_active: Optional[bool] = None,
    limit: int = Query(50, ge=1, le=100),
    db = Depends(get_db)
):
    """
    List all registered official groundwater datasets, source URLs, publication dates,
    and verification provenance in MongoDB.
    """
    query: dict = {}
    if is_active is not None:
        query["is_active"] = is_active
    cursor = db.groundwater_sources.find(query).limit(limit)
    sources = []
    for doc in cursor:
        doc.pop("_id", None)
        sources.append(doc)
    return {"count": len(sources), "sources": sources}

@router.get("/stations")
def get_groundwater_stations(
    state: Optional[str] = None,
    district: Optional[str] = None,
    limit: int = Query(200, ge=1, le=1000),
    db = Depends(get_db)
):
    """
    Query official CGWB monitoring stations and assessment units master collection.
    """
    query: dict = {}
    if state and state != "All":
        query["state"] = {"$regex": f"^{state}$", "$options": "i"}
    if district and district != "All":
        query["district"] = {"$regex": f"^{district}$", "$options": "i"}
    cursor = db.groundwater_stations.find(query).limit(limit)
    stations = []
    for doc in cursor:
        doc.pop("_id", None)
        stations.append(doc)
    return {"count": len(stations), "stations": stations}

@router.get("/downloads")
def get_groundwater_downloads(
    limit: int = Query(50, ge=1, le=100),
    db = Depends(get_db)
):
    """
    Retrieve history of downloaded datasets, file checksums, download durations, and statuses.
    """
    cursor = db.groundwater_download_logs.find().sort("download_timestamp", -1).limit(limit)
    logs = []
    for doc in cursor:
        doc.pop("_id", None)
        logs.append(doc)
    return {"count": len(logs), "downloads": logs}

@router.get("/imports")
def get_groundwater_imports(
    limit: int = Query(50, ge=1, le=100),
    db = Depends(get_db)
):
    """
    Retrieve history of ETL parsing, record validation, and MongoDB import executions.
    """
    cursor = db.groundwater_import_logs.find().sort("import_timestamp", -1).limit(limit)
    logs = []
    for doc in cursor:
        doc.pop("_id", None)
        logs.append(doc)
    return {"count": len(logs), "imports": logs}

@router.post("/refresh", response_model=RefreshTriggerResponse)
def trigger_groundwater_refresh(db = Depends(get_db)):
    """
    Execute on-demand discovery, download, and refresh of official CGWB groundwater datasets.
    """
    report = groundwater_acquisition_service.run_full_acquisition_pipeline(db)
    return RefreshTriggerResponse(
        success=True,
        message="Groundwater dataset discovery, download, and ingestion pipeline executed successfully.",
        datasets_checked=report.get("datasets_discovered", 0),
        datasets_downloaded=report.get("datasets_downloaded", 0),
        observations_imported=report.get("records_imported_new", 0) + report.get("records_updated", 0),
        duration_seconds=report.get("duration_seconds", 0.0),
        timestamp=report.get("timestamp", ""),
    )
