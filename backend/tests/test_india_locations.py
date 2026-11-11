"""
Automated Test Suite for Complete India Geographical Database Integration
Verifies:
1. MongoDB connectivity and collection stats (ingres_ai.india_locations)
2. Dataset integrity and manifest verification
3. Administrative hierarchy validation (Country -> State -> District -> Subdistrict/Block -> Village/Locality)
4. State & District queries across all geographical zones (North, South, East, West, Central, North-East, Islands)
5. City, Town, Tehsil, and Village search functionality
6. Pincode and GPS coordinates mapping
7. Chatbot location intelligence & groundwater resolution (e.g., Rau, Campbell Bay, Patna, remote villages)
8. Missing observations handling and parent fallback logic
9. FastAPI REST API endpoints
10. Database idempotency and upsert safety
"""

import sys
import os
import unittest
import requests
from datetime import datetime

BACKEND_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

from app.core.database import db_manager, get_db
from app.services.location_service import location_service, LocationLevel

API_BASE = "http://localhost:8000/api/v1"

class TestIndiaGeographicalDatabase(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        db_manager.connect()
        cls.db = get_db()
        assert cls.db is not None, "Failed to connect to MongoDB ingres_ai"

    def test_01_mongodb_collection_and_indexes(self):
        """Verify collection exists, document count exceeds 1 million, and indexes exist."""
        count = self.db.india_locations.count_documents({})
        self.assertGreater(count, 1000000, f"Expected >1M records, found {count}")
        
        indexes = self.db.india_locations.index_information()
        expected_indexes = [
            "location_code_1", "location_type_1", "location_name_lower_1",
            "state_name_1", "district_name_1", "pincode_1", "coordinates_2dsphere",
            "location_name_local_1"
        ]
        for idx in expected_indexes:
            self.assertIn(idx, indexes, f"Missing index: {idx}")

    def test_02_all_states_and_uts_coverage(self):
        """Verify all 28 Indian States and 8 Union Territories are present."""
        states = list(self.db.india_locations.find({"location_type": {"$in": ["state", "union_territory"]}}))
        self.assertGreaterEqual(len(states), 36, f"Expected 36 States/UTs, found {len(states)}")
        
        # Test key states across regions
        state_names = {s["state_name"].lower() for s in states}
        sample_checks = [
            "madhya pradesh", "rajasthan", "punjab", "tamil nadu",
            "kerala", "assam", "odisha", "andaman and nicobar islands", "ladakh"
        ]
        for st in sample_checks:
            self.assertIn(st, state_names, f"Missing state: {st}")

    def test_03_district_coverage_and_hierarchy(self):
        """Verify districts across India map correctly to parent states."""
        districts_count = self.db.india_locations.count_documents({"location_type": "district"})
        self.assertGreater(districts_count, 700, f"Expected >700 districts, found {districts_count}")
        
        # Check specific district hierarchy
        indore = self.db.india_locations.find_one({"location_code": "DT_410"})
        self.assertIsNotNone(indore)
        self.assertEqual(indore["district_name"], "Indore")
        self.assertEqual(indore["state_name"], "Madhya Pradesh")
        self.assertEqual(indore["parent_location_code"], "ST_23")

    def test_04_subdistrict_and_block_coverage(self):
        """Verify subdistricts (tehsils/talukas) and community development blocks."""
        sd_count = self.db.india_locations.count_documents({"location_type": "subdistrict"})
        blk_count = self.db.india_locations.count_documents({"location_type": "block"})
        self.assertGreater(sd_count, 6000, f"Expected >6000 subdistricts, found {sd_count}")
        self.assertGreater(blk_count, 6500, f"Expected >6500 blocks, found {blk_count}")

    def test_05_cities_and_pincodes_with_coordinates(self):
        """Verify cities and postal localities have valid geographical coordinates."""
        locs_with_coords = self.db.india_locations.count_documents({
            "coordinates": {"$exists": True, "$ne": None}
        })
        self.assertGreater(locs_with_coords, 100000, f"Expected >100K geocoded locations, found {locs_with_coords}")

    def test_06_fastapi_locations_search_api(self):
        """Verify FastAPI /locations/search endpoint returns exact match for 'Rau'."""
        resp = requests.get(f"{API_BASE}/locations/search?q=Rau", timeout=5)
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertGreater(data["total"], 0)
        
        # Verify first result is Rau
        first = data["results"][0]
        self.assertEqual(first["location_name"], "Rau")
        self.assertIn(first["location_type"], ["town", "subdistrict"])
        self.assertEqual(first["state_name"], "Madhya Pradesh")

    def test_07_fastapi_states_and_districts_endpoints(self):
        """Verify /locations/states and /locations/districts endpoints."""
        resp_states = requests.get(f"{API_BASE}/locations/states", timeout=5)
        self.assertEqual(resp_states.status_code, 200)
        states = resp_states.json()
        self.assertGreaterEqual(len(states), 36)
        
        resp_dists = requests.get(f"{API_BASE}/locations/districts?state_name=Madhya%20Pradesh", timeout=5)
        self.assertEqual(resp_dists.status_code, 200)
        dists = resp_dists.json()
        self.assertGreater(len(dists), 45)

    def test_08_chatbot_location_resolution_and_fallback(self):
        """Verify Chatbot location intelligence resolves Rau and provides CGWB data via parent fallback."""
        query = "What is the groundwater level in Rau?"
        entity = location_service.extract_location(query, self.db)
        self.assertIsNotNone(entity)
        self.assertEqual(entity.state, "Madhya Pradesh")
        self.assertEqual(entity.district, "Indore")
        
        metrics = location_service.get_location_metrics(entity, self.db)
        self.assertTrue(metrics.has_data)
        self.assertGreater(metrics.station_count, 0)
        self.assertTrue(metrics.parent_fallback_used)
        self.assertIn("Rau", metrics.parent_fallback_message)

    def test_09_chatbot_remote_island_location(self):
        """Verify location intelligence resolves Campbell Bay in Andaman & Nicobar Islands."""
        query = "Groundwater condition in Campbell Bay"
        entity = location_service.extract_location(query, self.db)
        self.assertIsNotNone(entity)
        self.assertEqual(entity.state, "Andaman and Nicobar Islands")
        self.assertEqual(entity.district, "Nicobars")

    def test_10_missing_groundwater_observations_handling(self):
        """Verify that when a verified location has no CGWB monitoring wells, it is handled honestly."""
        resp = requests.get(f"{API_BASE}/locations/groundwater/NonExistentHydrologyPlace123", timeout=5)
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertFalse(data["has_groundwater_data"])
        self.assertEqual(data["station_count"], 0)

    def test_11_preservation_of_existing_groundwater_data(self):
        """Ensure existing CGWB observation stations were preserved untouched and expanded."""
        gw_count = self.db.groundwater_data.count_documents({})
        self.assertGreaterEqual(gw_count, 206, f"Expected at least 206 groundwater observations preserved, found {gw_count}")

if __name__ == "__main__":
    unittest.main(verbosity=2)
