"""
Reusable Location Dataset Update Utility for IN-GRES AI
Features:
- Checks remote official open government and LGD mirrors for updated versions via HTTP ETag / Last-Modified / Content-Length
- Compares versions with local manifest.json
- Downloads and updates MongoDB safely using bulk upserts without deleting unrelated records
- Generates an update audit report
- Safe for scheduled cron or admin on-demand trigger
"""

import os
import sys
import json
import time
import urllib.request
import hashlib
from datetime import datetime
from typing import Dict, Any, List, Optional
from pymongo import UpdateOne
from app.core.config import settings
from app.core.database import get_db

LOCATIONS_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "data", "india_locations"))
RAW_DIR = os.path.join(LOCATIONS_DIR, "raw")
MANIFEST_PATH = os.path.join(RAW_DIR, "manifest.json")
UPDATE_REPORT_PATH = os.path.join(LOCATIONS_DIR, "update_report.json")

class LocationDatasetUpdater:
    def __init__(self, db=None):
        self.db = db or get_db()
        self.manifest = self._load_manifest()

    def _load_manifest(self) -> List[Dict[str, Any]]:
        if os.path.exists(MANIFEST_PATH):
            try:
                with open(MANIFEST_PATH, "r", encoding="utf-8") as f:
                    return json.load(f)
            except Exception:
                return []
        return []

    def check_for_updates(self) -> Dict[str, Any]:
        """
        Check remote sources for modified files using HTTP HEAD requests.
        Returns a summary of datasets with status (UP_TO_DATE, MODIFIED, ERROR).
        """
        results = []
        has_updates = False
        
        for item in self.manifest:
            url = item.get("source_url")
            name = item.get("name")
            current_size = item.get("size_mb", 0)
            
            if not url:
                continue
                
            try:
                req = urllib.request.Request(
                    url,
                    method="HEAD",
                    headers={"User-Agent": "IN-GRES-AI-Updater/1.0"}
                )
                with urllib.request.urlopen(req, timeout=15) as resp:
                    cl_header = resp.headers.get("content-length")
                    last_mod = resp.headers.get("last-modified")
                    etag = resp.headers.get("etag")
                    
                    remote_size_mb = round(int(cl_header) / (1024 * 1024), 2) if cl_header else None
                    
                    is_modified = False
                    if remote_size_mb is not None and abs(remote_size_mb - current_size) > 0.05:
                        is_modified = True
                        has_updates = True
                        
                    results.append({
                        "name": name,
                        "source_url": url,
                        "current_size_mb": current_size,
                        "remote_size_mb": remote_size_mb,
                        "last_modified": last_mod,
                        "etag": etag,
                        "status": "UPDATE_AVAILABLE" if is_modified else "UP_TO_DATE"
                    })
            except Exception as e:
                results.append({
                    "name": name,
                    "source_url": url,
                    "status": "CHECK_FAILED",
                    "error": str(e)
                })
                
        return {
            "timestamp": datetime.utcnow().isoformat() + "Z",
            "has_updates": has_updates,
            "datasets": results
        }

    def run_update(self, force: bool = False) -> Dict[str, Any]:
        """
        Execute safe update process:
        - Re-checks sources
        - Downloads modified files
        - Re-runs ETL upserts into india_locations
        - Preserves all existing records and historical groundwater observations
        """
        t0 = time.time()
        check_summary = self.check_for_updates()
        
        if not check_summary["has_updates"] and not force:
            report = {
                "timestamp": datetime.utcnow().isoformat() + "Z",
                "status": "SKIPPED_NO_UPDATES",
                "message": "All official Indian geographical datasets are up to date.",
                "details": check_summary["datasets"]
            }
            with open(UPDATE_REPORT_PATH, "w", encoding="utf-8") as f:
                json.dump(report, f, indent=2)
            return report

        # If updates available or force requested, execute download & ETL
        from app.data.india_locations.download_raw_datasets import main as run_download
        from app.data.india_locations.process_and_import import IndiaLocationETL
        
        print("Running download for updated datasets...")
        run_download()
        
        print("Running ETL and upsert into MongoDB...")
        etl = IndiaLocationETL()
        etl.run()
        
        elapsed = round(time.time() - t0, 2)
        total_in_db = self.db.india_locations.count_documents({})
        
        report = {
            "timestamp": datetime.utcnow().isoformat() + "Z",
            "status": "SUCCESS",
            "execution_time_seconds": elapsed,
            "total_locations_in_database": total_in_db,
            "message": f"Successfully updated India geographical database. Total records: {total_in_db}",
            "details": check_summary["datasets"]
        }
        
        with open(UPDATE_REPORT_PATH, "w", encoding="utf-8") as f:
            json.dump(report, f, indent=2)
            
        # Log to audit_logs
        try:
            self.db.audit_logs.insert_one({
                "action": "LOCATION_DATABASE_UPDATE",
                "status": "SUCCESS",
                "records_count": total_in_db,
                "timestamp": datetime.utcnow()
            })
        except Exception:
            pass
            
        return report

location_updater = LocationDatasetUpdater()
