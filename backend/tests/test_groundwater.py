import pytest

def test_groundwater_summary(client):
    resp = client.get("/api/v1/groundwater/summary")
    assert resp.status_code == 200
    data = resp.json()
    assert data["total_assessment_units"] == 7098
    assert data["national_stage_of_extraction_pct"] == 59.26
    assert data["safe_pct"] > 70.0
    assert data["reporting_year"] == 2024

def test_groundwater_trends(client):
    resp = client.get("/api/v1/groundwater/trends")
    assert resp.status_code == 200
    data = resp.json()
    assert len(data["years"]) >= 7
    assert 2024 in data["years"]
    assert len(data["avg_water_levels_mbgl"]) == len(data["years"])

def test_groundwater_observations_and_filter(client):
    # Query all
    resp = client.get("/api/v1/groundwater/observations")
    assert resp.status_code == 200
    stations = resp.json()
    assert len(stations) > 0
    
    # Filter by state
    resp_mp = client.get("/api/v1/groundwater/observations?state=Madhya%20Pradesh")
    assert resp_mp.status_code == 200
    mp_stations = resp_mp.json()
    assert len(mp_stations) > 0
    for s in mp_stations:
        assert s["state"] == "Madhya Pradesh"

def test_groundwater_map_endpoint(client):
    resp = client.get("/api/v1/groundwater/map")
    assert resp.status_code == 200
    data = resp.json()
    assert data["count"] > 0
    sample_station = data["stations"][0]
    assert "latitude" in sample_station
    assert "longitude" in sample_station
    assert "category" in sample_station
    assert "pre_monsoon_mbgl" in sample_station
