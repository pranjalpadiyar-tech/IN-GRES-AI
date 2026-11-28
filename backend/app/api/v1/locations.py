import re
from typing import List, Optional, Dict, Any
from fastapi import APIRouter, Depends, Query, HTTPException, status
from pydantic import BaseModel, Field
from app.core.database import get_db
from app.services.groundwater_service import STATE_METRICS, SEED_STATIONS

router = APIRouter(prefix="/locations", tags=["India Geographical Locations"])

class LocationSearchResult(BaseModel):
    location_code: str
    location_name: str
    location_name_local: Optional[str] = None
    location_type: str
    country: str = "India"
    state_code: Optional[str] = None
    state_name: Optional[str] = None
    district_code: Optional[str] = None
    district_name: Optional[str] = None
    subdistrict_code: Optional[str] = None
    subdistrict_name: Optional[str] = None
    block_code: Optional[str] = None
    block_name: Optional[str] = None
    village_code: Optional[str] = None
    village_name: Optional[str] = None
    pincode: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    population: Optional[int] = None
    source: Optional[str] = None
    disambiguation: Optional[str] = None

class LocationSearchResponse(BaseModel):
    total: int
    query: str
    results: List[LocationSearchResult]

class StateOption(BaseModel):
    state_code: str
    state_name: str
    location_type: str
    census_2011_code: Optional[str] = None
    district_count: int = 0

class DistrictOption(BaseModel):
    district_code: str
    district_name: str
    state_code: Optional[str] = None
    state_name: str
    census_2011_code: Optional[str] = None

class HierarchyNode(BaseModel):
    level: str
    code: str
    name: str

class LocationHierarchyResponse(BaseModel):
    target: LocationSearchResult
    hierarchy: List[HierarchyNode]

@router.get("/search", response_model=LocationSearchResponse)
def search_locations(
    q: str = Query(..., min_length=1, description="Location search query (Name, Pincode, or Code)"),
    type: Optional[str] = Query(None, description="Location type filter (state, district, subdistrict, block, city, town, village, locality)"),
    state: Optional[str] = Query(None, description="Filter by State Name"),
    district: Optional[str] = Query(None, description="Filter by District Name"),
    limit: int = Query(20, ge=1, le=100),
    offset: int = Query(0, ge=0),
    db = Depends(get_db)
):
    """
    Intelligent location search with autocomplete, prefix prioritization,
    duplicate name disambiguation, and multi-lingual support.
    """
    clean_q = q.strip()
    lower_q = clean_q.lower()
    if db is None:
        results = []
        seen = set()
        for s in SEED_STATIONS:
            name = s.get("city") or s.get("district") or s.get("station_name") or ""
            d_name = s.get("district") or ""
            s_name = s.get("state") or ""
            if (lower_q in name.lower() or lower_q in d_name.lower() or lower_q in s_name.lower()):
                key = (d_name.lower(), s_name.lower())
                if key not in seen:
                    seen.add(key)
                    results.append(LocationSearchResult(
                        location_code=f"SEED_{abs(hash(key)) % 100000}",
                        location_name=d_name or name,
                        location_type="district",
                        country="India",
                        state_name=s_name,
                        district_name=d_name,
                    ))
        return LocationSearchResponse(total=len(results), query=clean_q, results=results[:limit])
    
    query: Dict[str, Any] = {"is_active": True}
    
    if type and type != "all":
        query["location_type"] = type.lower()
    if state and state != "All":
        query["state_name"] = {"$regex": f"^{re.escape(state)}$", "$options": "i"}
    if district and district != "All":
        query["district_name"] = {"$regex": f"^{re.escape(district)}$", "$options": "i"}
        
    # Search logic:
    # 1. Official location code or pincode
    raw_results = []
    seen_ids = set()

    type_priority = {
        "state": 1, "union_territory": 1,
        "district": 2,
        "city": 3, "town": 4,
        "subdistrict": 5,
        "block": 6,
        "village": 7, "gram_panchayat": 8, "locality": 9, "panchayat_samiti": 8
    }

    if clean_q.upper().startswith(("ST_", "DT_", "SD_", "BLK_", "ULB_", "CITY_", "PIN_", "VIL_", "RLB_")):
        query["location_code"] = {"$regex": f"^{re.escape(clean_q.upper())}", "$options": "i"}
        total = db.india_locations.count_documents(query)
        raw_results = list(db.india_locations.find(query).skip(offset).limit(limit))
    elif clean_q.isdigit() and len(clean_q) == 6:
        query["pincode"] = clean_q
        total = db.india_locations.count_documents(query)
        raw_results = list(db.india_locations.find(query).skip(offset).limit(limit))
    else:
        # Pass 1: Exact matches
        exact_query = {**query, "$or": [
            {"location_name_lower": lower_q},
            {"location_name_local": clean_q}
        ]}
        for doc in db.india_locations.find(exact_query).limit(limit):
            if doc["_id"] not in seen_ids:
                seen_ids.add(doc["_id"])
                raw_results.append(doc)

        # Pass 2: Prefix matches (^query)
        if len(raw_results) < limit:
            prefix_query = {**query, "_id": {"$nin": list(seen_ids)}, "$or": [
                {"location_name_lower": {"$regex": f"^{re.escape(lower_q)}", "$options": "i"}},
                {"location_name_local": {"$regex": f"^{re.escape(clean_q)}", "$options": "i"}}
            ]}
            for doc in db.india_locations.find(prefix_query).limit(limit - len(raw_results)):
                if doc["_id"] not in seen_ids:
                    seen_ids.add(doc["_id"])
                    raw_results.append(doc)

        # Pass 3: Substring matches if still needed and query has >= 4 characters
        if len(raw_results) < limit and len(lower_q) >= 4:
            sub_query = {**query, "_id": {"$nin": list(seen_ids)}, "$or": [
                {"location_name_lower": {"$regex": re.escape(lower_q), "$options": "i"}},
                {"location_name_local": {"$regex": re.escape(clean_q), "$options": "i"}}
            ]}
            for doc in db.india_locations.find(sub_query).limit(limit - len(raw_results)):
                if doc["_id"] not in seen_ids:
                    seen_ids.add(doc["_id"])
                    raw_results.append(doc)

        total = len(seen_ids)
        # Sort results: exact match first, then tier priority, then alphabet
        raw_results.sort(key=lambda d: (
            0 if d.get("location_name_lower") == lower_q else 1,
            type_priority.get(d.get("location_type"), 10),
            d.get("location_name", "")
        ))
    
    # Disambiguation logic
    name_counts = {}
    for doc in raw_results:
        nm = doc.get("location_name", "")
        name_counts[nm] = name_counts.get(nm, 0) + 1
        
    results = []
    for doc in raw_results:
        nm = doc.get("location_name", "")
        st = doc.get("state_name", "")
        dt = doc.get("district_name", "")
        disamb = None
        if name_counts.get(nm, 0) > 1 or doc.get("location_type") in ("city", "town", "subdistrict", "village"):
            parts = []
            if dt: parts.append(dt)
            if st and st != dt: parts.append(st)
            if parts:
                disamb = ", ".join(parts)
                
        results.append(LocationSearchResult(
            location_code=doc.get("location_code", ""),
            location_name=doc.get("location_name", ""),
            location_name_local=doc.get("location_name_local"),
            location_type=doc.get("location_type", "unknown"),
            country=doc.get("country", "India"),
            state_code=doc.get("state_code"),
            state_name=doc.get("state_name"),
            district_code=doc.get("district_code"),
            district_name=doc.get("district_name"),
            subdistrict_code=doc.get("subdistrict_code"),
            subdistrict_name=doc.get("subdistrict_name"),
            block_code=doc.get("block_code"),
            block_name=doc.get("block_name"),
            village_code=doc.get("village_code"),
            village_name=doc.get("village_name"),
            pincode=doc.get("pincode"),
            latitude=doc.get("latitude"),
            longitude=doc.get("longitude"),
            population=doc.get("population"),
            source=doc.get("source"),
            disambiguation=disamb,
        ))
        
    return LocationSearchResponse(
        total=total,
        query=q,
        results=results
    )

@router.get("/states", response_model=List[StateOption])
def list_states(db = Depends(get_db)):
    """Retrieve all 36 Indian States and Union Territories with district counts."""
    states = []
    if db is not None:
        try:
            cursor = db.india_locations.find(
                {"location_type": {"$in": ["state", "union_territory"]}}
            ).sort("location_name", 1)
            
            for doc in cursor:
                st_name = doc.get("state_name")
                dist_count = db.india_locations.count_documents({
                    "location_type": "district",
                    "state_name": st_name
                })
                states.append(StateOption(
                    state_code=doc.get("state_code", ""),
                    state_name=st_name,
                    location_type=doc.get("location_type", "state"),
                    census_2011_code=doc.get("census_2011_code"),
                    district_count=dist_count
                ))
        except Exception:
            pass

    if not states:
        for m in STATE_METRICS:
            total_units = (
                getattr(m, "safe_units", 0) +
                getattr(m, "semi_critical_units", 0) +
                getattr(m, "critical_units", 0) +
                getattr(m, "over_exploited_units", 0)
            )
            states.append(StateOption(
                state_code="",
                state_name=m.state,
                location_type="state",
                district_count=total_units or 10
            ))
    return states

@router.get("/districts", response_model=List[DistrictOption])
def list_districts(
    state_name: Optional[str] = Query(None, description="Filter by State Name"),
    state_code: Optional[str] = Query(None, description="Filter by State Code"),
    db = Depends(get_db)
):
    """Retrieve official districts for a state or nationwide."""
    query: Dict[str, Any] = {"location_type": "district"}
    if state_name and state_name != "All":
        query["state_name"] = {"$regex": f"^{re.escape(state_name)}$", "$options": "i"}
    elif state_code:
        query["state_code"] = state_code
        
    districts = []
    if db is not None:
        try:
            cursor = db.india_locations.find(query).sort("district_name", 1)
            for doc in cursor:
                districts.append(DistrictOption(
                    district_code=doc.get("district_code", ""),
                    district_name=doc.get("district_name", doc.get("location_name", "")),
                    state_code=doc.get("state_code"),
                    state_name=doc.get("state_name", ""),
                    census_2011_code=doc.get("census_2011_code"),
                ))
        except Exception:
            pass

    if not districts:
        seen = set()
        for s in SEED_STATIONS:
            s_state = s.get("state", "")
            s_dist = s.get("district", "")
            if not s_dist:
                continue
            if state_name and state_name != "All" and s_state.lower() != state_name.lower():
                continue
            key = (s_dist.lower(), s_state.lower())
            if key not in seen:
                seen.add(key)
                districts.append(DistrictOption(
                    district_code=str(abs(hash(s_dist)))[:6],
                    district_name=s_dist,
                    state_name=s_state,
                ))
    return districts

@router.get("/subdistricts")
def list_subdistricts(
    district_name: Optional[str] = Query(None, description="Filter by District Name"),
    state_name: Optional[str] = Query(None, description="Filter by State Name"),
    limit: int = Query(200, ge=1, le=1000),
    db = Depends(get_db)
):
    """Retrieve sub-districts / tehsils / talukas / mandals."""
    query: Dict[str, Any] = {"location_type": "subdistrict"}
    if district_name and district_name != "All":
        query["district_name"] = {"$regex": f"^{re.escape(district_name)}$", "$options": "i"}
    if state_name and state_name != "All":
        query["state_name"] = {"$regex": f"^{re.escape(state_name)}$", "$options": "i"}
        
    subdistricts = []
    if db is not None:
        try:
            cursor = db.india_locations.find(query).sort("location_name", 1).limit(limit)
            for doc in cursor:
                subdistricts.append({
                    "subdistrict_code": doc.get("subdistrict_code", ""),
                    "subdistrict_name": doc.get("location_name", ""),
                    "district_name": doc.get("district_name", ""),
                    "state_name": doc.get("state_name", ""),
                })
        except Exception:
            pass
    return {"count": len(subdistricts), "subdistricts": subdistricts}

@router.get("/blocks")
def list_blocks(
    district_name: Optional[str] = Query(None, description="Filter by District Name"),
    state_name: Optional[str] = Query(None, description="Filter by State Name"),
    limit: int = Query(200, ge=1, le=1000),
    db = Depends(get_db)
):
    """Retrieve Community Development Blocks for a district or state."""
    query: Dict[str, Any] = {"location_type": "block"}
    if district_name and district_name != "All":
        query["district_name"] = {"$regex": f"^{re.escape(district_name)}$", "$options": "i"}
    if state_name and state_name != "All":
        query["state_name"] = {"$regex": f"^{re.escape(state_name)}$", "$options": "i"}
        
    blocks = []
    if db is not None:
        try:
            cursor = db.india_locations.find(query).sort("location_name", 1).limit(limit)
            for doc in cursor:
                blocks.append({
                    "block_code": doc.get("block_code", ""),
                    "block_name": doc.get("location_name", ""),
                    "district_name": doc.get("district_name", ""),
                    "state_name": doc.get("state_name", ""),
                })
        except Exception:
            pass
    return {"count": len(blocks), "blocks": blocks}

@router.get("/cities")
def list_cities(
    state_name: Optional[str] = Query(None, description="Filter by State Name"),
    district_name: Optional[str] = Query(None, description="Filter by District Name"),
    limit: int = Query(200, ge=1, le=1000),
    db = Depends(get_db)
):
    """Retrieve cities, towns, and urban local bodies."""
    query: Dict[str, Any] = {"location_type": {"$in": ["city", "town"]}}
    if state_name and state_name != "All":
        query["state_name"] = {"$regex": f"^{re.escape(state_name)}$", "$options": "i"}
    if district_name and district_name != "All":
        query["district_name"] = {"$regex": f"^{re.escape(district_name)}$", "$options": "i"}
        
    cities = []
    if db is not None:
        try:
            cursor = db.india_locations.find(query).sort("location_name", 1).limit(limit)
            for doc in cursor:
                cities.append({
                    "location_code": doc.get("location_code", ""),
                    "name": doc.get("location_name", ""),
                    "type": doc.get("location_type", ""),
                    "state": doc.get("state_name", ""),
                    "district": doc.get("district_name", ""),
                    "latitude": doc.get("latitude"),
                    "longitude": doc.get("longitude"),
                    "population": doc.get("population"),
                })
        except Exception:
            pass

    if not cities:
        seen_cities = set()
        for s in SEED_STATIONS:
            c = s.get("city") or s.get("area")
            st = s.get("state", "")
            dt = s.get("district", "")
            if not c:
                continue
            if state_name and state_name != "All" and st.lower() != state_name.lower():
                continue
            if district_name and district_name != "All" and dt.lower() != district_name.lower():
                continue
            if c.lower() not in seen_cities:
                seen_cities.add(c.lower())
                cities.append({
                    "location_code": f"SEED_{abs(hash(c)) % 100000}",
                    "name": c,
                    "type": "city",
                    "state": st,
                    "district": dt,
                    "latitude": s.get("latitude"),
                    "longitude": s.get("longitude"),
                    "population": None,
                })
    return {"count": len(cities), "cities": cities}

@router.get("/hierarchy/{location_code}", response_model=LocationHierarchyResponse)
def get_location_hierarchy(location_code: str, db = Depends(get_db)):
    """Retrieve the full administrative hierarchy tree for any Indian location."""
    if db is None:
        raise HTTPException(status_code=404, detail="Location database is operating in offline mode.")
    target = db.india_locations.find_one({"location_code": location_code})
    if not target:
        raise HTTPException(status_code=404, detail=f"Location with code '{location_code}' not found.")
        
    hierarchy = [HierarchyNode(level="country", code="IN", name="India")]
    
    st_name = target.get("state_name")
    st_code = target.get("state_code")
    if st_name:
        hierarchy.append(HierarchyNode(level="state", code=f"ST_{st_code}" if st_code else "ST", name=st_name))
        
    dt_name = target.get("district_name")
    dt_code = target.get("district_code")
    if dt_name:
        hierarchy.append(HierarchyNode(level="district", code=f"DT_{dt_code}" if dt_code else "DT", name=dt_name))
        
    sd_name = target.get("subdistrict_name")
    sd_code = target.get("subdistrict_code")
    if sd_name:
        hierarchy.append(HierarchyNode(level="subdistrict", code=f"SD_{sd_code}" if sd_code else "SD", name=sd_name))
        
    blk_name = target.get("block_name")
    blk_code = target.get("block_code")
    if blk_name:
        hierarchy.append(HierarchyNode(level="block", code=f"BLK_{blk_code}" if blk_code else "BLK", name=blk_name))
        
    loc_type = target.get("location_type")
    if loc_type in ("village", "locality", "city", "town"):
        hierarchy.append(HierarchyNode(level=loc_type, code=target.get("location_code"), name=target.get("location_name")))
        
    target_result = LocationSearchResult(
        location_code=target.get("location_code", ""),
        location_name=target.get("location_name", ""),
        location_name_local=target.get("location_name_local"),
        location_type=target.get("location_type", "unknown"),
        country="India",
        state_code=target.get("state_code"),
        state_name=target.get("state_name"),
        district_code=target.get("district_code"),
        district_name=target.get("district_name"),
        subdistrict_code=target.get("subdistrict_code"),
        subdistrict_name=target.get("subdistrict_name"),
        block_code=target.get("block_code"),
        block_name=target.get("block_name"),
        village_code=target.get("village_code"),
        village_name=target.get("village_name"),
        pincode=target.get("pincode"),
        latitude=target.get("latitude"),
        longitude=target.get("longitude"),
        population=target.get("population"),
        source=target.get("source"),
    )
    
    return LocationHierarchyResponse(target=target_result, hierarchy=hierarchy)

@router.get("/groundwater/{location_name}")
def resolve_location_groundwater(location_name: str, db = Depends(get_db)):
    """
    Resolve any Indian geographical location (City, Tehsil, Block, Village, Locality)
    and match it against real CGWB observations from groundwater_data.
    """
    clean_name = location_name.strip()
    
    resolved_info = None
    target_state = None
    target_district = None
    stations_data = []

    if db is not None:
        try:
            # 1. Resolve location in master geographical database
            loc_doc = db.india_locations.find_one({
                "$or": [
                    {"location_name_lower": clean_name.lower()},
                    {"location_name_local": clean_name},
                    {"location_code": clean_name.upper()},
                    {"pincode": clean_name}
                ]
            })
            
            if loc_doc:
                target_state = loc_doc.get("state_name")
                target_district = loc_doc.get("district_name")
                resolved_info = {
                    "location_code": loc_doc.get("location_code"),
                    "location_name": loc_doc.get("location_name"),
                    "location_type": loc_doc.get("location_type"),
                    "state_name": target_state,
                    "district_name": target_district,
                    "subdistrict_name": loc_doc.get("subdistrict_name"),
                    "pincode": loc_doc.get("pincode"),
                    "coordinates": loc_doc.get("coordinates"),
                }
            
            # 2. Query groundwater_data
            gw_query: Dict[str, Any] = {}
            if target_district:
                gw_query = {
                    "$or": [
                        {"city": {"$regex": f"^{re.escape(clean_name)}$", "$options": "i"}},
                        {"area": {"$regex": re.escape(clean_name), "$options": "i"}},
                        {"district": {"$regex": f"^{re.escape(target_district)}$", "$options": "i"}},
                    ]
                }
            else:
                gw_query = {
                    "$or": [
                        {"city": {"$regex": f"^{re.escape(clean_name)}$", "$options": "i"}},
                        {"area": {"$regex": re.escape(clean_name), "$options": "i"}},
                        {"district": {"$regex": f"^{re.escape(clean_name)}$", "$options": "i"}},
                        {"state": {"$regex": f"^{re.escape(clean_name)}$", "$options": "i"}},
                    ]
                }
                
            observations = list(db.groundwater_data.find(gw_query).limit(100))
            
            for obs in observations:
                stations_data.append({
                    "station_code": obs.get("station_code") or obs.get("station_id"),
                    "station_name": obs.get("station_name"),
                    "city": obs.get("city") or obs.get("district"),
                    "district": obs.get("district"),
                    "state": obs.get("state"),
                    "pre_monsoon_mbgl": obs.get("pre_monsoon_mbgl") or obs.get("groundwater_depth"),
                    "post_monsoon_mbgl": obs.get("post_monsoon_mbgl"),
                    "fluctuation_mbgl": obs.get("fluctuation_mbgl"),
                    "stage_of_extraction_pct": obs.get("stage_of_extraction_pct"),
                    "category": obs.get("category"),
                    "latitude": obs.get("latitude"),
                    "longitude": obs.get("longitude"),
                })
        except Exception:
            pass

    # If DB was None or returned no stations, search in SEED_STATIONS
    if not stations_data:
        cn_lower = clean_name.lower()
        for s in SEED_STATIONS:
            s_name = (s.get("station_name") or "").lower()
            s_city = (s.get("city") or "").lower()
            s_area = (s.get("area") or "").lower()
            s_dist = (s.get("district") or "").lower()
            s_state = (s.get("state") or "").lower()
            
            if (cn_lower in s_name or cn_lower == s_city or cn_lower in s_area or 
                cn_lower == s_dist or cn_lower == s_state):
                stations_data.append({
                    "station_code": s.get("station_code") or s.get("station_id"),
                    "station_name": s.get("station_name"),
                    "city": s.get("city") or s.get("district"),
                    "district": s.get("district"),
                    "state": s.get("state"),
                    "pre_monsoon_mbgl": s.get("pre_monsoon_mbgl") or s.get("groundwater_depth"),
                    "post_monsoon_mbgl": s.get("post_monsoon_mbgl"),
                    "fluctuation_mbgl": s.get("fluctuation_mbgl"),
                    "stage_of_extraction_pct": s.get("stage_of_extraction_pct"),
                    "category": s.get("category"),
                    "latitude": s.get("latitude"),
                    "longitude": s.get("longitude"),
                })
                if not resolved_info:
                    resolved_info = {
                        "location_code": f"SEED_{s.get('district')}",
                        "location_name": clean_name.capitalize(),
                        "location_type": "seed_match",
                        "state_name": s.get("state"),
                        "district_name": s.get("district"),
                        "subdistrict_name": None,
                        "pincode": None,
                        "coordinates": [s.get("longitude"), s.get("latitude")] if s.get("longitude") else None,
                    }

    has_exact = any(clean_name.lower() in (s["station_name"] or "").lower() or clean_name.lower() == (s["city"] or "").lower() for s in stations_data)
    
    return {
        "query": clean_name,
        "resolved_geographic_entity": resolved_info,
        "has_groundwater_data": len(stations_data) > 0,
        "exact_match_found": has_exact,
        "parent_fallback_used": len(stations_data) > 0 and not has_exact,
        "station_count": len(stations_data),
        "observations": stations_data[:10],
    }
