import io
import pytest
import openpyxl
from app.core.database import get_db
from app.models.groundwater import GroundwaterCategory
from app.services.groundwater_service import groundwater_service
from app.services.location_service import location_service
from app.services.ingestion_service import ingestion_service
from app.services.ai_service import ai_service
from app.api.v1.groundwater import init_groundwater_db

@pytest.fixture(scope="module", autouse=True)
def setup_database():
    """Ensure database is connected and seeded before running intelligence tests."""
    db = get_db()
    init_groundwater_db(db)
    return db

# -------------------------------------------------------------
# 1. MongoDB Connection and Index Verification
# -------------------------------------------------------------
def test_mongodb_connection_and_indexes(setup_database):
    db = setup_database
    assert db is not None
    assert "ingres_ai" in db.name
    
    # Verify collections
    collections = db.list_collection_names()
    assert "groundwater_data" in collections
    assert "dataset_imports" in collections

    # Verify indexes
    indexes = list(db.groundwater_data.list_indexes())
    index_names = [idx["name"] for idx in indexes]
    assert any("state" in name for name in index_names)
    assert any("station_code" in name for name in index_names)

# -------------------------------------------------------------
# 2. Dataset Import & Deduplication Tests
# -------------------------------------------------------------
def test_csv_dataset_import_and_deduplication(setup_database):
    db = setup_database
    csv_payload = """State,District,City,Station_Name,Station_Code,Latitude,Longitude,Pre_Monsoon_mbgl,Post_Monsoon_mbgl,Stage_of_Extraction_Pct,Category,Year,Observation_Date
Madhya Pradesh,Indore,Indore,Rau Technology Park Well,CGWB-MP-IND99,22.6500,75.8200,16.5,11.2,102.4,Over-Exploited,2024,2024-05-15
"""
    # 1. First Ingestion: should import
    res1 = ingestion_service.ingest_csv(csv_payload, db, default_source="Test Automated CGWB CSV Ingest")
    assert res1.success is True
    assert res1.total_rows == 1
    assert res1.imported_count >= 1 or res1.updated_count >= 1

    # Verify record in MongoDB
    doc = db.groundwater_data.find_one({"station_code": "CGWB-MP-IND99"})
    assert doc is not None
    assert doc["city"] == "Indore"
    assert doc["water_level_unit"] == "m bgl"
    assert doc["verification_status"] == "VERIFIED"

    # 2. Re-ingestion: should deduplicate (0 new imports)
    res2 = ingestion_service.ingest_csv(csv_payload, db, default_source="Test Deduplication")
    assert res2.success is True
    assert res2.imported_count == 0  # Deduplicated cleanly!

def test_json_dataset_import(setup_database):
    db = setup_database
    json_data = [
        {
            "state": "Gujarat",
            "district": "Gandhinagar",
            "city": "Gandhinagar",
            "station_name": "Gandhinagar Sector 10 Well",
            "station_code": "CGWB-GJ-GND01",
            "latitude": 23.2156,
            "longitude": 72.6369,
            "pre_monsoon_mbgl": 18.5,
            "post_monsoon_mbgl": 14.2,
            "stage_of_extraction_pct": 79.5,
            "category": "Semi-Critical",
            "year": 2024,
            "observation_date": "2024-05-18",
        }
    ]
    res = ingestion_service.ingest_json(json_data, db, default_source="Test JSON Ingestion")
    assert res.success is True
    assert res.total_rows == 1

def test_excel_dataset_import(setup_database):
    db = setup_database
    wb = openpyxl.Workbook()
    ws = wb.active
    ws.append(["State", "District", "City", "Station_Name", "Station_Code", "Pre_Monsoon_mbgl", "Post_Monsoon_mbgl", "Stage_of_Extraction_Pct", "Category", "Year"])
    ws.append(["Kerala", "Kochi", "Kochi", "Kochi Marine Drive Aquifer", "CGWB-KL-KCH01", 4.2, 1.8, 38.5, "Safe", 2024])

    buf = io.BytesIO()
    wb.save(buf)
    excel_bytes = buf.getvalue()

    res = ingestion_service.ingest_excel(excel_bytes, db, default_source="Test Excel Ingestion")
    assert res.success is True
    assert res.total_rows == 1

def test_invalid_dataset_rejection(setup_database):
    db = setup_database
    # Missing required state
    csv_bad = """City,Station_Name,Year\nIndore,Bad Well,2024\n"""
    res = ingestion_service.ingest_csv(csv_bad, db, default_source="Bad Data Test")
    assert res.failed_count == 1
    assert any("Missing required field" in e for e in res.errors)

# -------------------------------------------------------------
# 3. Dynamic Location Database Retrieval across Multiple Indian Cities
# -------------------------------------------------------------
@pytest.mark.parametrize("city_query,expected_city,expected_state", [
    ("What is the groundwater status of Indore?", "Indore", "Madhya Pradesh"),
    ("Water level in Bhopal", "Bhopal", "Madhya Pradesh"),
    ("Groundwater condition of Ujjain", "Ujjain", "Madhya Pradesh"),
    ("Groundwater level in Delhi", "Delhi", "Delhi"),
    ("Show groundwater data for Jaipur", "Jaipur", "Rajasthan"),
    ("Groundwater status in Mumbai", "Mumbai", "Maharashtra"),
    ("Water condition in Pune", "Pune", "Maharashtra"),
    ("Groundwater status of Lucknow", "Lucknow", "Uttar Pradesh"),
    ("Groundwater situation in Patna", "Patna", "Bihar"),
    ("Water level in Bengaluru", "Bengaluru", "Karnataka"),
    ("Groundwater observations for Chennai", "Chennai", "Tamil Nadu"),
    ("Groundwater levels in Hyderabad", "Hyderabad", "Telangana"),
    ("Groundwater status of Kolkata", "Kolkata", "West Bengal"),
])
@pytest.mark.asyncio
async def test_multi_city_database_retrieval(city_query, expected_city, expected_state, setup_database):
    db = setup_database
    ans, cites, follow = await ai_service.generate_response(city_query, [], "en", db=db)
    
    assert expected_city.lower() in ans.lower()
    assert expected_state.lower() in ans.lower()
    assert "mbgl" in ans.lower()
    assert "cgwb" in ans.lower()
    assert len(cites) > 0

# -------------------------------------------------------------
# 4. District and State Level Database Retrieval
# -------------------------------------------------------------
@pytest.mark.asyncio
async def test_state_level_retrieval(setup_database):
    db = setup_database
    # State: Rajasthan (Over-exploited)
    ans_rj, cites_rj, _ = await ai_service.generate_response("What is the groundwater situation in Rajasthan?", [], "en", db=db)
    assert "rajasthan" in ans_rj.lower()
    assert "151" in ans_rj or "over-exploited" in ans_rj.lower()
    assert len(cites_rj) > 0

    # State: Madhya Pradesh (Safe overall)
    ans_mp, cites_mp, _ = await ai_service.generate_response("Groundwater assessment of Madhya Pradesh", [], "en", db=db)
    assert "madhya pradesh" in ans_mp.lower()
    assert "56.5" in ans_mp or "safe" in ans_mp.lower()

# -------------------------------------------------------------
# 5. Comparative Location Queries
# -------------------------------------------------------------
@pytest.mark.asyncio
async def test_location_comparison_indore_vs_ujjain(setup_database):
    db = setup_database
    query = "Compare groundwater levels in Indore and Ujjain."
    ans, cites, follow_ups = await ai_service.generate_response(query, [], "en", db=db)
    
    assert "comparison" in ans.lower() or "vs" in ans.lower()
    assert "indore" in ans.lower()
    assert "ujjain" in ans.lower()
    assert "mbgl" in ans.lower()
    assert "extraction" in ans.lower()
    assert len(cites) > 0
    assert "indore vs ujjain" in cites[0].title.lower()

@pytest.mark.asyncio
async def test_location_comparison_punjab_vs_rajasthan(setup_database):
    db = setup_database
    query = "Compare Punjab and Rajasthan groundwater extraction"
    ans, cites, _ = await ai_service.generate_response(query, [], "en", db=db)
    
    assert "punjab" in ans.lower()
    assert "rajasthan" in ans.lower()
    assert "%" in ans

@pytest.mark.asyncio
async def test_location_comparison_hindi(setup_database):
    db = setup_database
    query = "इंदौर और उज्जैन के भूजल की तुलना करें"
    ans, cites, _ = await ai_service.generate_response(query, [], "hi", db=db)
    
    assert "इंदौर" in ans
    assert "उज्जैन" in ans
    assert "तुलना" in ans
    assert "mbgl" in ans

# -------------------------------------------------------------
# 6. Dynamic Historical Trend Analysis
# -------------------------------------------------------------
@pytest.mark.asyncio
async def test_historical_trends_with_multi_year_data(setup_database):
    db = setup_database
    query = "Show historical groundwater trends in Jaipur."
    ans, cites, _ = await ai_service.generate_response(query, [], "en", db=db)
    
    assert "jaipur" in ans.lower()
    assert "2020" in ans
    assert "2024" in ans
    assert "mbgl" in ans
    assert "trend" in ans.lower()
    assert len(cites) > 0

@pytest.mark.asyncio
async def test_historical_trends_with_single_year_insufficient_data(setup_database):
    db = setup_database
    # Agatti has only 1 observation year
    trend = groundwater_service.get_location_trends("Agatti", db)
    assert trend.has_sufficient_data is False
    assert trend.overall_trend == "INSUFFICIENT_DATA"
    assert "insufficient" in trend.trend_description.lower() or "single-year" in trend.trend_description.lower()

# -------------------------------------------------------------
# 7. Missing-Data & Unknown Location Handling
# -------------------------------------------------------------
@pytest.mark.asyncio
async def test_unknown_location_no_data_handling(setup_database):
    db = setup_database
    query = "What is the groundwater level in Atlantis City?"
    ans, cites, _ = await ai_service.generate_response(query, [], "en", db=db)
    
    assert "no verified" in ans.lower() or "not found" in ans.lower()
    assert "atlantis" in ans.lower()
    assert len(cites) == 0  # Strict zero-hallucination policy!

@pytest.mark.asyncio
async def test_unknown_location_hindi_no_data(setup_database):
    db = setup_database
    query = "शम्भाला में भूजल स्तर कितना है?"
    ans, cites, _ = await ai_service.generate_response(query, [], "hi", db=db)
    
    assert "अनुपलब्ध" in ans or "रिकॉर्ड नहीं मिले" in ans
    assert len(cites) == 0

# -------------------------------------------------------------
# 8. Multilingual Queries (Hindi / Hinglish / English)
# -------------------------------------------------------------
@pytest.mark.asyncio
async def test_hindi_location_query(setup_database):
    db = setup_database
    query = "इंदौर में भूजल स्तर कितना है?"
    ans, cites, _ = await ai_service.generate_response(query, [], "hi", db=db)
    
    assert "इंदौर" in ans
    assert "प्री-मानसून" in ans or "mbgl" in ans
    assert len(cites) > 0

@pytest.mark.asyncio
async def test_hinglish_location_query(setup_database):
    db = setup_database
    query = "Indore mein groundwater level kya hai?"
    ans, cites, _ = await ai_service.generate_response(query, [], "en", db=db)
    
    assert "indore" in ans.lower()
    assert "mbgl" in ans.lower()
    assert len(cites) > 0
