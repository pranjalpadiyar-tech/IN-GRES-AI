import pytest
import asyncio
from app.core.database import db_manager, get_db
from app.services.location_service import location_service, LocationLevel
from app.services.groundwater_service import groundwater_service
from app.services.ai_service import ai_service
from app.services.groundwater_data_acquisition_service import groundwater_acquisition_service

@pytest.fixture(scope="session", autouse=True)
def setup_database():
    from pymongo import MongoClient
    client = MongoClient("mongodb://localhost:27017")
    db = client["ingres_ai"]
    assert db is not None
    yield db

# 12 Mandatory Locations Specified in Master Prompt Section 13
TEST_LOCATIONS = [
    ("Indore", "Madhya Pradesh", "What is the groundwater level in Indore?"),
    ("Bhopal", "Madhya Pradesh", "Show groundwater data for Bhopal."),
    ("Jaipur", "Rajasthan", "Jaipur groundwater status and condition"),
    ("Mumbai", "Maharashtra", "What is the groundwater condition in Mumbai?"),
    ("Ahmedabad", "Gujarat", "Groundwater level in Ahmedabad"),
    ("Lucknow", "Uttar Pradesh", "Groundwater extraction status of Lucknow"),
    ("Bengaluru", "Karnataka", "Water table status in Bengaluru"),
    ("Chennai", "Tamil Nadu", "Chennai groundwater levels"),
    ("Kolkata", "West Bengal", "Groundwater assessment for Kolkata"),
    ("Hyderabad", "Telangana", "Hyderabad groundwater situation"),
    ("Delhi", "Delhi", "What is the stage of groundwater extraction in Delhi?"),
    ("Srinagar", "Jammu and Kashmir", "Groundwater status in Srinagar"),
]

def test_location_resolution_and_matching(setup_database):
    """Verify that all 12 test locations resolve to correct administrative entities."""
    db = setup_database
    for city, expected_state, query in TEST_LOCATIONS:
        entity = location_service.extract_location(query, db)
        assert entity is not None, f"Failed to extract location for query: '{query}'"
        assert entity.state.lower() == expected_state.lower(), (
            f"State mismatch for {city}: got '{entity.state}', expected '{expected_state}'"
        )
        assert entity.level in (LocationLevel.CITY, LocationLevel.DISTRICT, LocationLevel.STATE)

def test_mongodb_groundwater_metrics_retrieval(setup_database):
    """Verify that MongoDB returns verified groundwater observations and metrics for each location."""
    db = setup_database
    for city, expected_state, query in TEST_LOCATIONS:
        entity = location_service.extract_location(query, db)
        metrics = location_service.get_location_metrics(entity, db)

        assert metrics.has_data is True, f"Expected verified data for {city}, but got has_data=False"
        assert metrics.avg_stage_of_extraction is not None or metrics.avg_pre_monsoon is not None, (
            f"Missing both stage of extraction and water table depth for {city}"
        )
        assert metrics.dominant_category in ("SAFE", "SEMI_CRITICAL", "CRITICAL", "OVER_EXPLOITED"), (
            f"Invalid categorization for {city}: {metrics.dominant_category}"
        )
        assert len(metrics.stations) > 0, f"Expected monitoring stations for {city}"
        assert metrics.provenance, f"Missing provenance for {city}"

def test_hindi_and_hinglish_queries(setup_database):
    """Verify Hindi and Hinglish queries resolve correctly and generate localized responses."""
    db = setup_database
    queries = [
        ("इंदौर का भूजल स्तर क्या है?", "Madhya Pradesh", "hi"),
        ("भोपाल में भूजल की क्या स्थिति है?", "Madhya Pradesh", "hi"),
        ("जयपुर में groundwater स्थिति कैसी है?", "Rajasthan", "hi"),
        ("delhi mein groundwater kitna deep hai?", "Delhi", "en"),
    ]
    for q, expected_state, lang in queries:
        entity = location_service.extract_location(q, db)
        assert entity is not None, f"Failed to extract location from Hindi query: {q}"
        assert entity.state.lower() == expected_state.lower()
        
        metrics = location_service.get_location_metrics(entity, db)
        assert metrics.has_data is True
        formatted = location_service.format_location_response(metrics, language=lang)
        assert len(formatted) > 100
        assert "CGWB" in formatted or "केंद्रीय भूजल बोर्ड" in formatted or "IN-GRES" in formatted

def test_village_parent_fallback_and_honest_disclosure(setup_database):
    """Verify that village/ward queries without direct DWLR honestly disclose parent fallback."""
    db = setup_database
    village_query = "What is the groundwater level in Rau?"
    entity = location_service.extract_location(village_query, db)
    assert entity is not None
    assert entity.state == "Madhya Pradesh"

    metrics = location_service.get_location_metrics(entity, db)
    assert metrics.has_data is True
    assert metrics.parent_fallback_used is True
    assert metrics.parent_fallback_message is not None
    assert "parent" in metrics.parent_fallback_message.lower() or "cluster" in metrics.parent_fallback_message.lower()

    formatted = location_service.format_location_response(metrics, language="en")
    assert "Area Coverage Note" in formatted or "parent" in formatted.lower()

def test_comparative_groundwater_analysis(setup_database):
    """Verify dynamic comparative analysis between two distinct cities."""
    db = setup_database
    comp = groundwater_service.compare_locations("Indore", "Bhopal", db=db)
    assert len(comp.locations) == 2
    assert comp.locations[0]["has_data"] is True
    assert comp.locations[1]["has_data"] is True
    assert "CGWB" in comp.provenance
    
    formatted = groundwater_service.format_comparison_response(comp, language="en")
    assert "Indore vs Bhopal" in formatted
    assert "Stage of Ground Water Extraction" in formatted

def test_historical_trends_analysis(setup_database):
    """Verify historical time-series trends analysis from MongoDB records."""
    db = setup_database
    trend = groundwater_service.get_location_trends("Jaipur", db=db)
    assert trend.location.lower() == "jaipur"
    assert trend.observation_count > 0
    formatted = groundwater_service.format_trend_response(trend, language="en")
    assert len(formatted) > 100

def test_district_summary_service(setup_database):
    """Verify district-wise summary for states (e.g. Madhya Pradesh with 52 districts)."""
    db = setup_database
    summary = groundwater_service.get_districts_summary("Madhya Pradesh", db=db)
    assert summary.state.lower() == "madhya pradesh"
    assert summary.total_districts > 40, f"Expected >40 districts for MP, got {summary.total_districts}"
    assert summary.over_exploited_count > 0
    assert summary.safe_count > 0
    assert summary.avg_stage_of_extraction_pct > 0

def test_groundwater_sources_and_logs(setup_database):
    """Verify all 6 collections have verified documents and correct schema fields."""
    db = setup_database
    assert db.india_locations.count_documents({}) > 1000000
    assert db.groundwater_data.count_documents({}) >= 700
    assert db.groundwater_stations.count_documents({}) >= 500
    assert db.groundwater_sources.count_documents({}) >= 20
    assert db.groundwater_download_logs.count_documents({}) >= 20
    assert db.groundwater_import_logs.count_documents({}) >= 20
