import os
import io
import re
import csv
import json
import time
import hashlib
import logging
import urllib.request
from typing import Dict, Any, List, Optional, Tuple
from datetime import datetime, timezone
from pathlib import Path
from app.models.groundwater import (
    GroundwaterCategory,
    GroundwaterObservation,
    GroundwaterStationRecord,
    GroundwaterSourceRecord,
    GroundwaterDownloadLogRecord,
    GroundwaterImportLogRecord,
)

logger = logging.getLogger(__name__)

# Base directories for raw, processed, and reports
import tempfile

BACKEND_DIR = Path(__file__).resolve().parent.parent.parent

try:
    DATA_DIR = BACKEND_DIR / "data"
    GROUNDWATER_RAW_DIR = DATA_DIR / "groundwater" / "raw"
    GROUNDWATER_PROCESSED_DIR = DATA_DIR / "groundwater" / "processed"
    REPORTS_DIR = DATA_DIR / "reports"

    GROUNDWATER_RAW_DIR.mkdir(parents=True, exist_ok=True)
    GROUNDWATER_PROCESSED_DIR.mkdir(parents=True, exist_ok=True)
    REPORTS_DIR.mkdir(parents=True, exist_ok=True)
except OSError:
    DATA_DIR = Path(tempfile.gettempdir()) / "in_gres_ai" / "data"
    GROUNDWATER_RAW_DIR = DATA_DIR / "groundwater" / "raw"
    GROUNDWATER_PROCESSED_DIR = DATA_DIR / "groundwater" / "processed"
    REPORTS_DIR = DATA_DIR / "reports"
    try:
        GROUNDWATER_RAW_DIR.mkdir(parents=True, exist_ok=True)
        GROUNDWATER_PROCESSED_DIR.mkdir(parents=True, exist_ok=True)
        REPORTS_DIR.mkdir(parents=True, exist_ok=True)
    except OSError:
        pass

# Curated catalog of authoritative official CGWB & Ministry of Jal Shakti datasets
OFFICIAL_GROUNDWATER_CATALOG = [
    # 2024 National & State & Major Cities Compilation
    {
        "source_id": "CGWB-2024-NAT-STATES",
        "name": "India Groundwater Availability Utilization and Extraction at States Level 2024",
        "organization": "Central Ground Water Board (CGWB), Ministry of Jal Shakti",
        "url": "https://data.opencity.in/dataset/0e2e0a1c-649c-4139-a6ed-a251f7ffca85/resource/595e6455-2851-4d62-9503-ab1f8b65f5b4/download/ea156058-114e-48d4-b70a-7f266536d94f.csv",
        "format": "csv",
        "scope": "national_states",
        "state": None,
        "year": 2024,
        "filename": "cgwb_states_extraction_2024.csv",
        "publication_date": "2024-11-01",
    },
    {
        "source_id": "CGWB-2024-MAJOR-CITIES",
        "name": "Major Cities Groundwater Availability Utilization and Extraction 2024",
        "organization": "Central Ground Water Board (CGWB), Ministry of Jal Shakti",
        "url": "https://data.opencity.in/dataset/0e2e0a1c-649c-4139-a6ed-a251f7ffca85/resource/51da6ee8-3bd1-44b9-bef3-03e2d115d1cd/download/1716b5ed-5b8d-4016-ac7d-7a132baeed0e.csv",
        "format": "csv",
        "scope": "major_cities",
        "state": None,
        "year": 2024,
        "filename": "cgwb_major_cities_extraction_2024.csv",
        "publication_date": "2024-11-01",
    },
    {
        "source_id": "CGWB-2024-DELHI",
        "name": "Delhi Groundwater Availability Utilization and Extraction 2024",
        "organization": "Central Ground Water Board (CGWB)",
        "url": "https://data.opencity.in/dataset/0e2e0a1c-649c-4139-a6ed-a251f7ffca85/resource/2c3acb4f-807d-48a3-bc67-b0ecc516fd57/download/da8e89bc-74d3-4cf9-9a34-931b22aaa88e.csv",
        "format": "csv",
        "scope": "districts",
        "state": "Delhi",
        "year": 2024,
        "filename": "cgwb_delhi_extraction_2024.csv",
        "publication_date": "2024-11-01",
    },
    {
        "source_id": "CGWB-2024-GUJARAT",
        "name": "Gujarat Groundwater Availability Utilization and Extraction 2024",
        "organization": "Central Ground Water Board (CGWB)",
        "url": "https://data.opencity.in/dataset/0e2e0a1c-649c-4139-a6ed-a251f7ffca85/resource/cc0fd6e6-4171-43ab-94d0-33eb1416be14/download/d18777c4-ea89-4b51-9a5d-57708b40d543.csv",
        "format": "csv",
        "scope": "districts",
        "state": "Gujarat",
        "year": 2024,
        "filename": "cgwb_gujarat_extraction_2024.csv",
        "publication_date": "2024-11-01",
    },
    {
        "source_id": "CGWB-2024-MAHARASHTRA",
        "name": "Maharashtra Groundwater Availability Utilization and Extraction 2024",
        "organization": "Central Ground Water Board (CGWB)",
        "url": "https://data.opencity.in/dataset/0e2e0a1c-649c-4139-a6ed-a251f7ffca85/resource/9b560637-3549-49c6-bee5-a1e8302c4a33/download/2ba47bbb-4f8f-474e-b723-cb1936867375.csv",
        "format": "csv",
        "scope": "districts",
        "state": "Maharashtra",
        "year": 2024,
        "filename": "cgwb_maharashtra_extraction_2024.csv",
        "publication_date": "2024-11-01",
    },
    {
        "source_id": "CGWB-2024-KARNATAKA",
        "name": "Karnataka Groundwater Availability Utilization and Extraction 2024",
        "organization": "Central Ground Water Board (CGWB)",
        "url": "https://data.opencity.in/dataset/0e2e0a1c-649c-4139-a6ed-a251f7ffca85/resource/a588eb06-1c5c-4db4-9356-18a15496afce/download/39959fc8-34dc-43d4-8e00-fda20fcfc734.csv",
        "format": "csv",
        "scope": "districts",
        "state": "Karnataka",
        "year": 2024,
        "filename": "cgwb_karnataka_extraction_2024.csv",
        "publication_date": "2024-11-01",
    },
    {
        "source_id": "CGWB-2024-TAMILNADU",
        "name": "Tamil Nadu Groundwater Availability Utilization and Extraction 2024",
        "organization": "Central Ground Water Board (CGWB)",
        "url": "https://data.opencity.in/dataset/0e2e0a1c-649c-4139-a6ed-a251f7ffca85/resource/67491446-7887-4818-b444-e5a337cc26a7/download/b604e42e-ef13-40a2-a12d-a3a862fdd929.csv",
        "format": "csv",
        "scope": "districts",
        "state": "Tamil Nadu",
        "year": 2024,
        "filename": "cgwb_tamilnadu_extraction_2024.csv",
        "publication_date": "2024-11-01",
    },
    {
        "source_id": "CGWB-2024-TELANGANA",
        "name": "Telangana Groundwater Availability Utilization and Extraction 2024",
        "organization": "Central Ground Water Board (CGWB)",
        "url": "https://data.opencity.in/dataset/0e2e0a1c-649c-4139-a6ed-a251f7ffca85/resource/b69fbc07-5d1c-4f73-9394-7252c65f9300/download/490caf70-d1ea-482b-9fae-f525cf6aedc0.csv",
        "format": "csv",
        "scope": "districts",
        "state": "Telangana",
        "year": 2024,
        "filename": "cgwb_telangana_extraction_2024.csv",
        "publication_date": "2024-11-01",
    },
    {
        "source_id": "CGWB-2024-GOA",
        "name": "Goa Groundwater Availability Utilization and Extraction 2024",
        "organization": "Central Ground Water Board (CGWB)",
        "url": "https://data.opencity.in/dataset/0e2e0a1c-649c-4139-a6ed-a251f7ffca85/resource/f3481ceb-6c94-4c15-86ed-02ce19a0155c/download/da35704c-a96d-4ac0-ba0c-e4fb925fa4bb.csv",
        "format": "csv",
        "scope": "districts",
        "state": "Goa",
        "year": 2024,
        "filename": "cgwb_goa_extraction_2024.csv",
        "publication_date": "2024-11-01",
    },

    # 2022 State & District Breakdown Compilation
    {
        "source_id": "CGWB-2022-MP",
        "name": "Madhya Pradesh Ground Water Availability Utilization and Extraction - 2022",
        "organization": "Central Ground Water Board (CGWB)",
        "url": "https://data.opencity.in/dataset/80115826-a49b-45fc-8050-92b275e153aa/resource/a5839e35-301f-415b-a6ef-55bd066775cb/download/745571de-3613-4701-8ebd-9cae20102561.csv",
        "format": "csv",
        "scope": "districts",
        "state": "Madhya Pradesh",
        "year": 2022,
        "filename": "cgwb_madhya_pradesh_extraction_2022.csv",
        "publication_date": "2022-11-01",
    },
    {
        "source_id": "CGWB-2022-RAJASTHAN",
        "name": "Rajasthan Ground Water Availability Utilization and Extraction - 2022",
        "organization": "Central Ground Water Board (CGWB)",
        "url": "https://data.opencity.in/dataset/80115826-a49b-45fc-8050-92b275e153aa/resource/b2cd33b4-d7c3-4bc6-a90d-8ad9488478c0/download/f042df77-e591-44b2-af8c-623d7a2d74c0.csv",
        "format": "csv",
        "scope": "districts",
        "state": "Rajasthan",
        "year": 2022,
        "filename": "cgwb_rajasthan_extraction_2022.csv",
        "publication_date": "2022-11-01",
    },
    {
        "source_id": "CGWB-2022-UP",
        "name": "Uttar Pradesh Ground Water Availability Utilization and Extraction - 2022",
        "organization": "Central Ground Water Board (CGWB)",
        "url": "https://data.opencity.in/dataset/80115826-a49b-45fc-8050-92b275e153aa/resource/444cac53-833a-4f27-8011-e70339cc38a7/download/3a782a4a-7d6d-4263-adbb-bbd05eca3ac4.csv",
        "format": "csv",
        "scope": "districts",
        "state": "Uttar Pradesh",
        "year": 2022,
        "filename": "cgwb_uttar_pradesh_extraction_2022.csv",
        "publication_date": "2022-11-01",
    },
    {
        "source_id": "CGWB-2022-WESTBENGAL",
        "name": "West Bengal Ground Water Availability Utilization and Extraction - 2022",
        "organization": "Central Ground Water Board (CGWB)",
        "url": "https://data.opencity.in/dataset/80115826-a49b-45fc-8050-92b275e153aa/resource/ab90bbc4-edc1-4ae2-8fe0-7f8ea54792de/download/4037282d-24b0-4052-a613-bade1706ed18.csv",
        "format": "csv",
        "scope": "districts",
        "state": "West Bengal",
        "year": 2022,
        "filename": "cgwb_west_bengal_extraction_2022.csv",
        "publication_date": "2022-11-01",
    },
    {
        "source_id": "CGWB-2022-PUNJAB",
        "name": "Punjab Ground Water Availability Utilization and Extraction - 2022",
        "organization": "Central Ground Water Board (CGWB)",
        "url": "https://data.opencity.in/dataset/80115826-a49b-45fc-8050-92b275e153aa/resource/5b78f327-b050-462c-8994-dc342c1720bd/download/2dfc7712-a052-4fcf-ab80-5ef93d15fce9.csv",
        "format": "csv",
        "scope": "districts",
        "state": "Punjab",
        "year": 2022,
        "filename": "cgwb_punjab_extraction_2022.csv",
        "publication_date": "2022-11-01",
    },
    {
        "source_id": "CGWB-2022-HARYANA",
        "name": "Haryana Ground Water Availability Utilization and Extraction - 2022",
        "organization": "Central Ground Water Board (CGWB)",
        "url": "https://data.opencity.in/dataset/80115826-a49b-45fc-8050-92b275e153aa/resource/a89717f6-2f3b-4a6d-b060-f5b4f7940aff/download/7a273ce4-6041-47d7-bb99-ab59cafde2b9.csv",
        "format": "csv",
        "scope": "districts",
        "state": "Haryana",
        "year": 2022,
        "filename": "cgwb_haryana_extraction_2022.csv",
        "publication_date": "2022-11-01",
    },
    {
        "source_id": "CGWB-2022-BIHAR",
        "name": "Bihar Ground Water Availability Utilization and Extraction - 2022",
        "organization": "Central Ground Water Board (CGWB)",
        "url": "https://data.opencity.in/dataset/80115826-a49b-45fc-8050-92b275e153aa/resource/039dcb69-739b-4093-8dc8-1c7e09e90c3c/download/79b68ec1-24a4-4cb2-b1d2-060328177f3e.csv",
        "format": "csv",
        "scope": "districts",
        "state": "Bihar",
        "year": 2022,
        "filename": "cgwb_bihar_extraction_2022.csv",
        "publication_date": "2022-11-01",
    },
    {
        "source_id": "CGWB-2022-KERALA",
        "name": "Kerala Ground Water Availability Utilization and Extraction - 2022",
        "organization": "Central Ground Water Board (CGWB)",
        "url": "https://data.opencity.in/dataset/80115826-a49b-45fc-8050-92b275e153aa/resource/e0f5255c-e021-44e1-8a6d-9de05224e33c/download/66b80553-46b4-420a-96cb-d910fa1e4b06.csv",
        "format": "csv",
        "scope": "districts",
        "state": "Kerala",
        "year": 2022,
        "filename": "cgwb_kerala_extraction_2022.csv",
        "publication_date": "2022-11-01",
    },
    {
        "source_id": "CGWB-2022-ODISHA",
        "name": "Odisha Ground Water Availability Utilization and Extraction - 2022",
        "organization": "Central Ground Water Board (CGWB)",
        "url": "https://data.opencity.in/dataset/80115826-a49b-45fc-8050-92b275e153aa/resource/91625a64-e7f8-4255-b73a-e6d26bcedd33/download/63eb2f1f-a515-4b82-b601-1248fe6030ab.csv",
        "format": "csv",
        "scope": "districts",
        "state": "Odisha",
        "year": 2022,
        "filename": "cgwb_odisha_extraction_2022.csv",
        "publication_date": "2022-11-01",
    },
    {
        "source_id": "CGWB-2022-AP",
        "name": "Andhra Pradesh Ground Water Availability Utilization and Extraction - 2022",
        "organization": "Central Ground Water Board (CGWB)",
        "url": "https://data.opencity.in/dataset/80115826-a49b-45fc-8050-92b275e153aa/resource/a31ad4b1-f7d5-4d69-af3b-397fdb86c573/download/5c07b4e6-82fd-4c51-9613-05f8df0c2911.csv",
        "format": "csv",
        "scope": "districts",
        "state": "Andhra Pradesh",
        "year": 2022,
        "filename": "cgwb_andhra_pradesh_extraction_2022.csv",
        "publication_date": "2022-11-01",
    },
    {
        "source_id": "CGWB-2022-ASSAM",
        "name": "Assam Ground Water Availability Utilization and Extraction - 2022",
        "organization": "Central Ground Water Board (CGWB)",
        "url": "https://data.opencity.in/dataset/80115826-a49b-45fc-8050-92b275e153aa/resource/a37bf4fc-8f28-4a0b-a543-2ac32bff4b64/download/a00849b5-c2cf-4687-8a3b-519fc9344cde.csv",
        "format": "csv",
        "scope": "districts",
        "state": "Assam",
        "year": 2022,
        "filename": "cgwb_assam_extraction_2022.csv",
        "publication_date": "2022-11-01",
    },

    # Historical 2020 Compilations
    {
        "source_id": "CGWB-2020-MAJOR-CITIES",
        "name": "Major Cities Groundwater Availability Utilization and Extraction 2020",
        "organization": "Central Ground Water Board (CGWB)",
        "url": "https://data.opencity.in/dataset/88f87792-95b6-4845-9e81-ead63cc16fe3/resource/8d26b8f9-6e52-4b1d-a9d3-f771a5b13d39/download/6f79adce-d209-4c6a-addc-ccbd64bf823c.csv",
        "format": "csv",
        "scope": "major_cities",
        "state": None,
        "year": 2020,
        "filename": "cgwb_major_cities_extraction_2020.csv",
        "publication_date": "2020-11-01",
    },
    {
        "source_id": "CGWB-2020-DELHI",
        "name": "Delhi Groundwater Availability Utilization and Extraction 2020",
        "organization": "Central Ground Water Board (CGWB)",
        "url": "https://data.opencity.in/dataset/88f87792-95b6-4845-9e81-ead63cc16fe3/resource/4bc87adf-ab87-4dfb-8717-9dc794dba038/download/2a6b8c7c-8511-4e1d-9342-163405954d95.csv",
        "format": "csv",
        "scope": "districts",
        "state": "Delhi",
        "year": 2020,
        "filename": "cgwb_delhi_extraction_2020.csv",
        "publication_date": "2020-11-01",
    },
]

class GroundwaterDataAcquisitionService:
    """
    Automated Groundwater Data Acquisition Engine.
    Discovers, downloads, validates, normalizes, and integrates official
    Indian groundwater datasets into MongoDB ingres_ai collections.
    """

    def __init__(self):
        self.catalog = OFFICIAL_GROUNDWATER_CATALOG

    def compute_sha256(self, file_path: Path) -> str:
        """Calculate SHA256 checksum of a file."""
        sha256 = hashlib.sha256()
        with open(file_path, "rb") as f:
            for chunk in iter(lambda: f.read(65536), b""):
                sha256.update(chunk)
        return sha256.hexdigest()

    def categorize_stage_of_extraction(self, soe_pct: Optional[float]) -> str:
        """Classify stage of extraction into CGWB official categories."""
        if soe_pct is None:
            return "UNKNOWN"
        if soe_pct <= 70.0:
            return "SAFE"
        elif soe_pct <= 90.0:
            return "SEMI_CRITICAL"
        elif soe_pct <= 100.0:
            return "CRITICAL"
        else:
            return "OVER_EXPLOITED"

    def download_dataset(self, source_meta: Dict[str, Any], db: Any = None) -> Tuple[bool, Path, str]:
        """
        Download dataset file to raw storage, verifying checksum and avoiding duplicate downloads.
        Logs operation to groundwater_download_logs.
        """
        url = source_meta["url"]
        filename = source_meta["filename"]
        target_path = GROUNDWATER_RAW_DIR / filename
        source_id = source_meta["source_id"]

        start_time = time.time()
        download_id = f"DL-{source_id}-{int(start_time)}"
        existing_sha = self.compute_sha256(target_path) if target_path.exists() else None

        req = urllib.request.Request(url, headers={"User-Agent": "IN-GRES-AI-Acquisition-Engine/2.0"})
        try:
            with urllib.request.urlopen(req, timeout=25) as resp:
                content = resp.read()

            new_sha = hashlib.sha256(content).hexdigest()
            status = "SUCCESS"
            if existing_sha == new_sha:
                status = "SKIPPED_UNCHANGED"
            else:
                with open(target_path, "wb") as f:
                    f.write(content)

            duration = round(time.time() - start_time, 2)
            log_entry = GroundwaterDownloadLogRecord(
                download_id=download_id,
                source_name=source_meta["name"],
                url=url,
                file_name=filename,
                file_format=source_meta["format"],
                file_size_bytes=len(content),
                sha256=new_sha,
                download_timestamp=datetime.now(timezone.utc).isoformat(),
                duration_seconds=duration,
                status=status,
            )

            if db is not None:
                try:
                    db.groundwater_download_logs.replace_one(
                        {"download_id": download_id}, log_entry.model_dump(), upsert=True
                    )
                except Exception as log_err:
                    logger.warning(f"Download log upsert failed: {log_err}")

            return True, target_path, status

        except Exception as e:
            duration = round(time.time() - start_time, 2)
            logger.error(f"Download failed for {source_id}: {e}")
            if db is not None:
                try:
                    err_entry = GroundwaterDownloadLogRecord(
                        download_id=download_id,
                        source_name=source_meta["name"],
                        url=url,
                        file_name=filename,
                        file_format=source_meta["format"],
                        file_size_bytes=0,
                        sha256="",
                        download_timestamp=datetime.now(timezone.utc).isoformat(),
                        duration_seconds=duration,
                        status="FAILED",
                        error_message=str(e),
                    )
                    db.groundwater_download_logs.replace_one(
                        {"download_id": download_id}, err_entry.model_dump(), upsert=True
                    )
                except Exception:
                    pass
            return False, target_path, str(e)

    def parse_and_normalize_csv(self, file_path: Path, source_meta: Dict[str, Any]) -> List[Dict[str, Any]]:
        """
        Parse raw CGWB extraction and availability CSV, normalizes columns into canonical schema.
        Handles both BCM (State-level) and HAM (Hectare-meter, District/City level) metrics.
        """
        if not file_path.exists():
            return []

        rows: List[Dict[str, Any]] = []
        scope = source_meta.get("scope", "districts")
        default_state = source_meta.get("state")
        reporting_year = source_meta.get("year", 2024)
        source_name = source_meta["name"]
        source_url = source_meta["url"]

        with open(file_path, "r", encoding="utf-8", errors="replace") as f:
            reader = csv.reader(f)
            header = None
            for row in reader:
                if not row or not any(row):
                    continue
                clean_row = [c.strip().replace("\ufeff", "") for c in row]
                
                # Check for header
                if any("Name of" in c or "District" in c or "State" in c for c in clean_row):
                    header = [c.lower() for c in clean_row]
                    continue

                if not header:
                    continue

                # Map columns by header keywords
                row_dict = dict(zip(header, clean_row))
                
                # Extract location name
                loc_name = ""
                for k in ["name of district", "name of state/ut", "name of state", "district", "city", "location"]:
                    if k in row_dict and row_dict[k]:
                        loc_name = row_dict[k]
                        break

                if not loc_name or loc_name.lower().startswith("total") or loc_name.isdigit():
                    continue

                def parse_float(val: str) -> Optional[float]:
                    try:
                        clean = re.sub(r"[^\d.-]", "", val)
                        return float(clean) if clean else None
                    except Exception:
                        return None

                # Locate metric columns
                recharge = None
                extractable = None
                extraction = None
                irrigation = None
                industrial = None
                domestic = None
                soe = None

                for k, v in row_dict.items():
                    if "stage of gw extraction" in k or "stage of ground water extraction" in k or "stage of extraction" in k:
                        soe = parse_float(v)
                    elif "total annual groundwater recharge" in k or "total annual ground water recharge" in k:
                        recharge = parse_float(v)
                    elif "annual extractable" in k:
                        extractable = parse_float(v)
                    elif "total annual extraction" in k or "total extraction" in k:
                        extraction = parse_float(v)
                    elif "irrigation" in k and "extraction" in k:
                        irrigation = parse_float(v)
                    elif "industrial" in k and "extraction" in k:
                        industrial = parse_float(v)
                    elif "domestic" in k and "extraction" in k:
                        domestic = parse_float(v)

                # Determine State vs District vs City
                state_name = default_state
                district_name = None
                city_name = None

                if scope == "national_states":
                    state_name = loc_name
                elif scope == "major_cities":
                    city_name = loc_name
                    # Infer state for known major cities
                    city_state_map = {
                        "ahmedabad": "Gujarat", "bangalore urban": "Karnataka", "bengaluru": "Karnataka",
                        "chennai": "Tamil Nadu", "delhi": "Delhi", "hyderabad": "Telangana",
                        "pune": "Maharashtra", "mumbai city": "Maharashtra", "mumbai suburb": "Maharashtra",
                        "kolkata": "West Bengal", "jaipur": "Rajasthan", "lucknow": "Uttar Pradesh",
                        "bhopal": "Madhya Pradesh", "indore": "Madhya Pradesh", "srinagar": "Jammu and Kashmir"
                    }
                    state_name = city_state_map.get(city_name.lower(), default_state or "India")
                    district_name = city_name
                else:
                    district_name = loc_name

                category = self.categorize_stage_of_extraction(soe)

                # Clean station ID and codes
                clean_name = (city_name or district_name or state_name or "station").upper()
                clean_name_code = re.sub(r"[^A-Z0-9]", "", clean_name)[:8]
                station_code = f"CGWB-{clean_name_code}-{reporting_year}"

                doc = {
                    "station_code": station_code,
                    "station_id": station_code,
                    "station_name": f"{loc_name} CGWB Assessment Unit",
                    "state": state_name,
                    "district": district_name,
                    "city": city_name,
                    "block": None,
                    "village": None,
                    "area": loc_name,
                    "year": reporting_year,
                    "observation_date": f"{reporting_year}-11-01",
                    "stage_of_extraction_pct": round(soe, 2) if soe is not None else None,
                    "category": category,
                    "recharge_ham": recharge,
                    "annual_extractable_ham": extractable,
                    "extraction_ham": extraction,
                    "irrigation_extraction_ham": irrigation,
                    "industrial_extraction_ham": industrial,
                    "domestic_extraction_ham": domestic,
                    "water_level_unit": "m bgl",
                    "data_source": "Central Ground Water Board (CGWB) & Ministry of Jal Shakti",
                    "source_document": source_name,
                    "source_url": source_url,
                    "verification_status": "VERIFIED",
                    "last_updated": datetime.now(timezone.utc).isoformat(),
                    
                    # Section 6 Structured Nested Schema
                    "location": {
                        "state": state_name,
                        "district": district_name,
                        "sub_district": None,
                        "block": None,
                        "city": city_name,
                        "village": None,
                    },
                    "station": {
                        "station_id": station_code,
                        "station_name": f"{loc_name} CGWB Assessment Unit",
                        "latitude": None,
                        "longitude": None,
                    },
                    "observation": {
                        "date": f"{reporting_year}-11-01",
                        "water_level": None,
                        "unit": "m bgl",
                        "season": "Annual Post-Monsoon Assessment",
                        "stage_of_extraction_pct": round(soe, 2) if soe is not None else None,
                        "category": category,
                    },
                    "source": {
                        "name": "Central Ground Water Board (CGWB)",
                        "url": source_url,
                        "publication_date": source_meta.get("publication_date", f"{reporting_year}-11-01"),
                        "verification_status": "VERIFIED",
                    },
                    "created_at": datetime.now(timezone.utc).isoformat(),
                }
                rows.append(doc)

        return rows

    def import_records_to_mongodb(self, records: List[Dict[str, Any]], source_meta: Dict[str, Any], db: Any) -> Dict[str, Any]:
        """
        Safely upsert parsed records into MongoDB ingres_ai.groundwater_data,
        register unique stations in groundwater_stations, and log into groundwater_import_logs.
        Preserves all valid historical observations.
        """
        if db is None or not records:
            return {"imported": 0, "updated": 0, "skipped": 0, "errors": ["Database unavailable or empty records"]}

        start_time = time.time()
        imported_count = 0
        updated_count = 0
        skipped_count = 0
        errors = []

        reporting_year = source_meta.get("year", 2024)
        dataset_name = source_meta["name"]
        source_url = source_meta["url"]
        import_id = f"IMP-{source_meta['source_id']}-{int(start_time)}"

        for r in records:
            try:
                # Upsert key: state + district/city + year
                state = r.get("state")
                district = r.get("district")
                city = r.get("city")
                year = r.get("year", reporting_year)

                query = {"year": year}
                if city:
                    query["city"] = city
                elif district:
                    query["district"] = district
                elif state:
                    query["state"] = state
                else:
                    query["station_code"] = r["station_code"]

                existing = db.groundwater_data.find_one(query)
                if existing:
                    # Update without deleting historical data
                    update_fields = {
                        "stage_of_extraction_pct": r.get("stage_of_extraction_pct"),
                        "category": r.get("category"),
                        "recharge_ham": r.get("recharge_ham"),
                        "annual_extractable_ham": r.get("annual_extractable_ham"),
                        "extraction_ham": r.get("extraction_ham"),
                        "irrigation_extraction_ham": r.get("irrigation_extraction_ham"),
                        "industrial_extraction_ham": r.get("industrial_extraction_ham"),
                        "domestic_extraction_ham": r.get("domestic_extraction_ham"),
                        "data_source": r.get("data_source"),
                        "source_document": r.get("source_document"),
                        "source_url": r.get("source_url"),
                        "location": r.get("location"),
                        "station": r.get("station"),
                        "observation": r.get("observation"),
                        "source": r.get("source"),
                        "last_updated": datetime.now(timezone.utc).isoformat(),
                    }
                    db.groundwater_data.update_one({"_id": existing["_id"]}, {"$set": update_fields})
                    updated_count += 1
                else:
                    db.groundwater_data.insert_one(r)
                    imported_count += 1

                # Upsert into groundwater_stations
                station_doc = {
                    "station_id": r["station_code"],
                    "station_code": r["station_code"],
                    "station_name": r["station_name"],
                    "state": r.get("state") or "India",
                    "district": r.get("district") or r.get("city") or "General",
                    "block": r.get("block"),
                    "village": r.get("village"),
                    "latitude": r.get("latitude"),
                    "longitude": r.get("longitude"),
                    "basin": r.get("basin") or "India River Basin",
                    "well_type": "CGWB Assessment Monitoring Well",
                    "depth_m": None,
                    "is_active": True,
                    "last_updated": datetime.now(timezone.utc).isoformat(),
                }
                db.groundwater_stations.replace_one(
                    {"station_id": r["station_code"]}, station_doc, upsert=True
                )

            except Exception as e:
                errors.append(f"Record {r.get('station_name')}: {e}")

        # Register source in groundwater_sources
        try:
            source_doc = GroundwaterSourceRecord(
                source_id=source_meta["source_id"],
                source_name=source_meta["name"],
                organization=source_meta["organization"],
                url=source_meta["url"],
                dataset_version=str(reporting_year),
                publication_date=source_meta.get("publication_date"),
                data_type="Resource Assessment & Extraction",
                coverage=source_meta.get("scope", "National"),
                verification_status="VERIFIED",
                last_checked=datetime.now(timezone.utc).isoformat(),
                is_active=True,
            )
            db.groundwater_sources.replace_one(
                {"source_id": source_meta["source_id"]}, source_doc.model_dump(), upsert=True
            )
        except Exception as se:
            logger.warning(f"Failed to upsert source record: {se}")

        duration = round(time.time() - start_time, 2)
        status = "SUCCESS" if not errors else ("PARTIAL" if imported_count or updated_count else "FAILED")

        log_record = GroundwaterImportLogRecord(
            import_id=import_id,
            dataset_name=dataset_name,
            source_file=source_meta["filename"],
            source_url=source_url,
            reporting_year=reporting_year,
            records_parsed=len(records),
            records_imported=imported_count,
            records_updated=updated_count,
            records_skipped=skipped_count,
            records_failed=len(errors),
            import_timestamp=datetime.now(timezone.utc).isoformat(),
            duration_seconds=duration,
            status=status,
            errors=errors[:10],
        )

        try:
            db.groundwater_import_logs.replace_one(
                {"import_id": import_id}, log_record.model_dump(), upsert=True
            )
        except Exception:
            pass

        return {
            "imported": imported_count,
            "updated": updated_count,
            "skipped": skipped_count,
            "failed": len(errors),
            "errors": errors[:5],
            "duration": duration,
        }

    def run_full_acquisition_pipeline(self, db: Any) -> Dict[str, Any]:
        """
        Execute complete discovery, download, parsing, and integration for all catalogued datasets.
        Generates and saves the final import report in backend/data/reports/groundwater_import_report.json.
        """
        start_time = time.time()
        total_discovered = len(self.catalog)
        total_downloaded = 0
        total_imported = 0
        total_updated = 0
        total_errors = []
        dataset_reports = []

        logger.info(f"Starting groundwater data acquisition for {total_discovered} official datasets...")

        for meta in self.catalog:
            source_id = meta["source_id"]
            logger.info(f"Processing dataset: {source_id} - {meta['name']}")

            # 1. Download
            success, raw_path, dl_status = self.download_dataset(meta, db)
            if success:
                total_downloaded += 1

            # 2. Parse & Normalize
            records = self.parse_and_normalize_csv(raw_path, meta)

            # 3. Save processed copy
            proc_path = GROUNDWATER_PROCESSED_DIR / f"normalized_{meta['filename']}"
            if records:
                try:
                    with open(proc_path, "w", encoding="utf-8") as pf:
                        json.dump(records, pf, indent=2, ensure_ascii=False)
                except Exception as p_err:
                    logger.warning(f"Failed to write normalized json {proc_path}: {p_err}")

            # 4. Import to MongoDB
            res = self.import_records_to_mongodb(records, meta, db)
            total_imported += res.get("imported", 0)
            total_updated += res.get("updated", 0)
            if res.get("errors"):
                total_errors.extend(res["errors"])

            dataset_reports.append({
                "source_id": source_id,
                "name": meta["name"],
                "year": meta["year"],
                "raw_file": meta["filename"],
                "download_status": dl_status,
                "records_parsed": len(records),
                "imported": res.get("imported", 0),
                "updated": res.get("updated", 0),
                "status": "COMPLETED",
            })

        duration = round(time.time() - start_time, 2)
        total_in_db = db.groundwater_data.count_documents({}) if db is not None else 0
        total_stations_in_db = db.groundwater_stations.count_documents({}) if db is not None else 0

        final_report = {
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "duration_seconds": duration,
            "datasets_discovered": total_discovered,
            "datasets_downloaded": total_downloaded,
            "records_imported_new": total_imported,
            "records_updated": total_updated,
            "total_groundwater_records_in_db": total_in_db,
            "total_monitoring_stations_in_db": total_stations_in_db,
            "datasets": dataset_reports,
            "errors": total_errors[:10],
        }

        # Save to reports
        report_file = REPORTS_DIR / "groundwater_import_report.json"
        with open(report_file, "w", encoding="utf-8") as rf:
            json.dump(final_report, rf, indent=2)

        logger.info(f"Groundwater acquisition completed in {duration}s. Records in DB: {total_in_db}")
        return final_report

    async def acquire_for_location(self, entity: Any, db: Any) -> bool:
        """
        Dynamically trigger dataset download and ingestion if data for the requested location
        is absent or insufficient in MongoDB.
        """
        if db is None or entity is None:
            return False

        loc_name = getattr(entity, "city", None) or getattr(entity, "district", None) or getattr(entity, "state", None) or getattr(entity, "raw_matched", "")
        if not loc_name:
            return False

        # Check existing observations
        q = {
            "$or": [
                {"city": {"$regex": f"^{re.escape(loc_name)}$", "$options": "i"}},
                {"district": {"$regex": f"^{re.escape(loc_name)}$", "$options": "i"}},
                {"state": {"$regex": f"^{re.escape(loc_name)}$", "$options": "i"}},
            ]
        }
        if db.groundwater_data.count_documents(q) > 0:
            return True  # Already has verified observations

        logger.info(f"[AcquisitionEngine] No records found for '{loc_name}'. Searching catalog...")

        # Find matching dataset in catalog
        matching_meta = None
        target_state = getattr(entity, "state", None)
        for meta in self.catalog:
            if target_state and meta.get("state") and meta["state"].lower() == target_state.lower():
                matching_meta = meta
                break
            if meta.get("scope") == "major_cities":
                matching_meta = meta

        if matching_meta:
            success, raw_path, _ = self.download_dataset(matching_meta, db)
            if success:
                records = self.parse_and_normalize_csv(raw_path, matching_meta)
                self.import_records_to_mongodb(records, matching_meta, db)
                return db.groundwater_data.count_documents(q) > 0

        return False

# Global singleton
groundwater_acquisition_service = GroundwaterDataAcquisitionService()
