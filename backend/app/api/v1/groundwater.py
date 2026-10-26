import csv
import io
from typing import List, Optional
from fastapi import APIRouter, Depends, Query, Response
from pymongo import UpdateOne
from app.core.database import get_db
from app.models.groundwater import (
    GroundwaterSummaryResponse,
    GroundwaterTrends,
    StateGroundwaterMetric,
    GroundwaterObservation,
    GroundwaterCategory,
)
from app.services.groundwater_service import (
    NATIONAL_SUMMARY,
    HISTORICAL_TRENDS,
    STATE_METRICS,
    SEED_STATIONS,
)

router = APIRouter(prefix="/groundwater", tags=["Groundwater Intelligence"])

def init_groundwater_db(db):
    """Seed groundwater data into MongoDB and synchronize latest stations."""
    if db.groundwater_data.count_documents({}) < len(SEED_STATIONS):
        ops = [
            UpdateOne(
                {"station_code": s["station_code"]},
                {"$set": s},
                upsert=True
            )
            for s in SEED_STATIONS
        ]
        if ops:
            db.groundwater_data.bulk_write(ops)

@router.get("/summary", response_model=GroundwaterSummaryResponse)
def get_groundwater_summary(db = Depends(get_db)):
    init_groundwater_db(db)
    return NATIONAL_SUMMARY

@router.get("/trends", response_model=GroundwaterTrends)
def get_groundwater_trends(db = Depends(get_db)):
    return HISTORICAL_TRENDS

@router.get("/states", response_model=List[StateGroundwaterMetric])
def get_state_metrics(db = Depends(get_db)):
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

    cursor = db.groundwater_data.find(query).limit(limit)
    observations = []
    for doc in cursor:
        observations.append(GroundwaterObservation(
            id=str(doc["_id"]),
            station_code=doc["station_code"],
            station_name=doc["station_name"],
            state=doc["state"],
            district=doc.get("district", ""),
            city=doc.get("city", doc.get("district", "")),
            area=doc.get("area", doc.get("station_name", "")),
            latitude=doc["latitude"],
            longitude=doc["longitude"],
            basin=doc.get("basin", "India Basin"),
            pre_monsoon_mbgl=doc["pre_monsoon_mbgl"],
            post_monsoon_mbgl=doc["post_monsoon_mbgl"],
            fluctuation_mbgl=doc["fluctuation_mbgl"],
            stage_of_extraction_pct=doc["stage_of_extraction_pct"],
            category=GroundwaterCategory(doc["category"]),
            year=doc.get("year", 2024),
            recharge_mcm=doc.get("recharge_mcm"),
            extraction_mcm=doc.get("extraction_mcm"),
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

    cursor = db.groundwater_data.find(query)
    stations = []
    for doc in cursor:
        stations.append({
            "id": str(doc["_id"]),
            "station_code": doc["station_code"],
            "station_name": doc["station_name"],
            "state": doc["state"],
            "district": doc.get("district", ""),
            "city": doc.get("city", doc.get("district", "")),
            "area": doc.get("area", doc.get("station_name", "")),
            "latitude": doc["latitude"],
            "longitude": doc["longitude"],
            "pre_monsoon_mbgl": doc["pre_monsoon_mbgl"],
            "post_monsoon_mbgl": doc["post_monsoon_mbgl"],
            "fluctuation_mbgl": doc["fluctuation_mbgl"],
            "stage_of_extraction_pct": doc["stage_of_extraction_pct"],
            "category": doc["category"],
            "basin": doc.get("basin", "India River Basin"),
            "year": doc.get("year", 2024),
        })
    return {"count": len(stations), "stations": stations}

@router.get("/export")
def export_groundwater_csv(
    state: Optional[str] = None,
    db = Depends(get_db)
):
    """Export groundwater observation stations to CSV."""
    init_groundwater_db(db)
    query: dict = {}
    if state and state != "All":
        query["state"] = {"$regex": f"^{state}$", "$options": "i"}

    cursor = db.groundwater_data.find(query)
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow([
        "Station Code", "Station Name", "State", "City/District", "Area",
        "Latitude", "Longitude", "Basin", "Pre-Monsoon (mbgl)",
        "Post-Monsoon (mbgl)", "Fluctuation (mbgl)", "Stage of Extraction (%)",
        "Category", "Year"
    ])
    for doc in cursor:
        writer.writerow([
            doc.get("station_code"),
            doc.get("station_name"),
            doc.get("state"),
            doc.get("city", doc.get("district")),
            doc.get("area", ""),
            doc.get("latitude"),
            doc.get("longitude"),
            doc.get("basin"),
            doc.get("pre_monsoon_mbgl"),
            doc.get("post_monsoon_mbgl"),
            doc.get("fluctuation_mbgl"),
            doc.get("stage_of_extraction_pct"),
            doc.get("category"),
            doc.get("year"),
        ])

    csv_data = output.getvalue()
    return Response(
        content=csv_data,
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=in_gres_groundwater_data.csv"}
    )
