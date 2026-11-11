"""
CLI Utility to check and update India Geographical Master Database
Usage:
  python -m app.cli.update_locations [--check] [--force]
"""

import sys
import argparse
import json
from app.core.database import db_manager, get_db
from app.services.location_updater import location_updater

def main():
    parser = argparse.ArgumentParser(description="Check and update official India geographical datasets.")
    parser.add_argument("--check", action="store_true", help="Check remote sources without downloading or applying updates.")
    parser.add_argument("--force", action="store_true", help="Force re-download and re-sync all datasets.")
    args = parser.parse_args()

    db_manager.connect()
    db = get_db()
    location_updater.db = db

    if args.check:
        print("Checking remote official sources for updates...")
        res = location_updater.check_for_updates()
        print(json.dumps(res, indent=2))
        return

    print("Running India location database update check & sync...")
    res = location_updater.run_update(force=args.force)
    print(json.dumps(res, indent=2))

if __name__ == "__main__":
    main()
