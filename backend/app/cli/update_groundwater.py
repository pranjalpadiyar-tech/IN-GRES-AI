"""
CLI Utility to check, download, and refresh official CGWB Groundwater Datasets
Usage:
  python -m app.cli.update_groundwater [--check] [--refresh] [--state <StateName>]
"""

import sys
import argparse
import json
from app.core.database import db_manager, get_db
from app.services.groundwater_data_acquisition_service import groundwater_acquisition_service

def main():
    parser = argparse.ArgumentParser(description="Check and refresh official CGWB groundwater datasets.")
    parser.add_argument("--check", action="store_true", help="Check remote sources and catalog status without re-downloading unchanged files.")
    parser.add_argument("--refresh", action="store_true", help="Execute download and ingestion of all catalogued datasets.")
    parser.add_argument("--state", type=str, help="Specific state to acquire and refresh (e.g. 'Madhya Pradesh', 'Rajasthan').")
    args = parser.parse_args()

    db_manager.connect()
    db = get_db()

    if args.check:
        print("Checking official CGWB groundwater sources in catalog...")
        catalog_items = []
        for meta in groundwater_acquisition_service.catalog:
            catalog_items.append({
                "source_id": meta["source_id"],
                "name": meta["name"],
                "year": meta["year"],
                "state": meta.get("state") or "All India / Major Cities",
                "format": meta["format"],
                "url": meta["url"],
            })
        print(json.dumps({"catalog_count": len(catalog_items), "sources": catalog_items}, indent=2))
        return

    if args.state:
        print(f"Refreshing groundwater datasets for state: {args.state}...")
        matched = [m for m in groundwater_acquisition_service.catalog if m.get("state") and m["state"].lower() == args.state.lower()]
        if not matched:
            print(f"No specific dataset found for '{args.state}' in catalog. Querying generic state compilation...")
            matched = [m for m in groundwater_acquisition_service.catalog if m.get("scope") == "national_states"]

        for meta in matched:
            ok, raw_path, status = groundwater_acquisition_service.download_dataset(meta, db)
            recs = groundwater_acquisition_service.parse_and_normalize_csv(raw_path, meta)
            res = groundwater_acquisition_service.import_records_to_mongodb(recs, meta, db)
            print(f"[{meta['source_id']}] Status: {status} | Imported: {res.get('imported')} | Updated: {res.get('updated')}")
        return

    # Default or --refresh: full acquisition pipeline
    print("Running full official CGWB groundwater acquisition and ETL pipeline...")
    report = groundwater_acquisition_service.run_full_acquisition_pipeline(db)
    print(json.dumps({
        "status": "COMPLETED",
        "datasets_checked": report["datasets_discovered"],
        "datasets_downloaded": report["datasets_downloaded"],
        "records_imported_new": report["records_imported_new"],
        "records_updated": report["records_updated"],
        "total_records_in_db": report["total_groundwater_records_in_db"],
        "total_stations_in_db": report["total_monitoring_stations_in_db"],
        "duration_seconds": report["duration_seconds"],
    }, indent=2))

if __name__ == "__main__":
    main()
