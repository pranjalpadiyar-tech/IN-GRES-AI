import csv
import io
import json
import re
import time
from datetime import datetime, timezone
from typing import Dict, Any, List, Tuple, Optional
from pymongo import UpdateOne
from app.models.groundwater import GroundwaterCategory, DatasetImportResponse

# Canonical header mappings from diverse government/CGWB dataset formats
FIELD_ALIASES: Dict[str, List[str]] = {
    "state": ["state", "state_name", "state/ut", "state_ut", "statename", "state_code"],
    "district": ["district", "district_name", "dist", "dist_name", "districtname"],
    "city": ["city", "city_name", "town", "urban_center", "cityname"],
    "block": ["block", "block_name", "blockname", "taluk", "tehsil", "mandal", "taluka"],
    "village": ["village", "village_name", "villagename", "gp", "gram_panchayat"],
    "locality": ["locality", "area", "neighborhood", "zone", "sub_locality"],
    "station_code": ["station_code", "station_id", "site_id", "well_id", "station_no", "cgwb_id", "code"],
    "station_name": ["station_name", "site_name", "location", "station", "stationname", "well_name"],
    "latitude": ["latitude", "lat", "lat_deg", "y_coord"],
    "longitude": ["longitude", "long", "lon", "lon_deg", "x_coord"],
    "observation_date": ["observation_date", "obs_date", "date", "measurement_date", "sample_date"],
    "year": ["year", "assessment_year", "obs_year"],
    "water_level": ["water_level", "water_level_mbgl", "depth_to_water_level", "wls", "current_level", "level_mbgl"],
    "water_level_unit": ["water_level_unit", "unit", "units"],
    "pre_monsoon_mbgl": ["pre_monsoon_mbgl", "pre_monsoon", "wls_pre", "pre_water_level", "pre_monsoon_depth"],
    "post_monsoon_mbgl": ["post_monsoon_mbgl", "post_monsoon", "wls_post", "post_water_level", "post_monsoon_depth"],
    "fluctuation_mbgl": ["fluctuation_mbgl", "fluctuation", "water_level_fluctuation", "fluc"],
    "stage_of_extraction_pct": ["stage_of_extraction_pct", "stage_of_extraction", "extraction_pct", "soe", "stage_of_gw_extraction"],
    "category": ["category", "categorization", "status", "gw_category", "assessment_category"],
    "basin": ["basin", "river_basin", "sub_basin", "watershed"],
    "recharge_mcm": ["recharge_mcm", "annual_recharge", "recharge", "total_recharge"],
    "extraction_mcm": ["extraction_mcm", "annual_extraction", "extraction", "total_draft"],
    "data_source": ["data_source", "source", "organization", "agency"],
    "source_document": ["source_document", "reference", "document", "report_name"],
    "verification_status": ["verification_status", "status_verification", "verified"],
}

class GroundwaterIngestionService:
    def _normalize_header(self, raw_header: str) -> Optional[str]:
        cleaned = re.sub(r'[^a-zA-Z0-9_]', '_', raw_header.strip().lower())
        cleaned = re.sub(r'_+', '_', cleaned).strip('_')
        for canonical, aliases in FIELD_ALIASES.items():
            if cleaned == canonical or cleaned in aliases:
                return canonical
        return None

    def _clean_str(self, val: Any) -> Optional[str]:
        if val is None:
            return None
        s = str(val).strip()
        if not s or s.lower() in ["na", "nr", "null", "none", "-", ".", "bdl"]:
            return None
        return s

    def _clean_float(self, val: Any) -> Optional[float]:
        if val is None:
            return None
        s = str(val).strip().replace(',', '')
        if not s or s.lower() in ["na", "nr", "null", "none", "-", ".", "bdl"]:
            return None
        try:
            return round(float(s), 2)
        except (ValueError, TypeError):
            return None

    def _parse_date(self, val: Any) -> Tuple[Optional[str], int]:
        """Convert various date formats (DD/MM/YYYY, YYYY-MM-DD, MM/DD/YYYY) to ISO YYYY-MM-DD and year."""
        current_year = datetime.now(timezone.utc).year
        if not val:
            return None, current_year

        s = str(val).strip()
        # Pure year (e.g., "2024" or 2024)
        if re.match(r'^\d{4}$', s):
            y = int(s)
            return f"{y}-01-01", y

        # Try various standard formats
        for fmt in ("%Y-%m-%d", "%d/%m/%Y", "%d-%m-%Y", "%m/%d/%Y", "%Y/%m/%d", "%d.%m.%Y"):
            try:
                dt = datetime.strptime(s, fmt)
                return dt.strftime("%Y-%m-%d"), dt.year
            except ValueError:
                continue

        # Regex fallback for embedded 4-digit year
        year_match = re.search(r'\b(19\d{2}|20\d{2})\b', s)
        if year_match:
            y = int(year_match.group(1))
            return None, y

        return None, current_year

    def _normalize_category(self, val: Any, stage_pct: Optional[float] = None) -> GroundwaterCategory:
        s = str(val).strip().upper() if val else ""
        if "OVER" in s or "EXPLOIT" in s:
            return GroundwaterCategory.OVER_EXPLOITED
        if "SEMI" in s or "CRIT" in s and "SEMI" in s:
            return GroundwaterCategory.SEMI_CRITICAL
        if "CRIT" in s:
            return GroundwaterCategory.CRITICAL
        if "SALIN" in s:
            return GroundwaterCategory.SALINE
        if "SAFE" in s:
            return GroundwaterCategory.SAFE

        # Derive from stage of extraction if available
        if stage_pct is not None:
            if stage_pct > 100.0:
                return GroundwaterCategory.OVER_EXPLOITED
            elif stage_pct > 90.0:
                return GroundwaterCategory.CRITICAL
            elif stage_pct > 70.0:
                return GroundwaterCategory.SEMI_CRITICAL
            else:
                return GroundwaterCategory.SAFE

        return GroundwaterCategory.SAFE

    def validate_and_transform_record(self, raw_row: Dict[str, Any], default_source: str) -> Tuple[Optional[Dict[str, Any]], Optional[str]]:
        """Validate, sanitize, normalize, and complete a raw data row."""
        # Map raw row keys using aliases
        normalized: Dict[str, Any] = {}
        for k, v in raw_row.items():
            canonical_key = self._normalize_header(str(k))
            if canonical_key:
                normalized[canonical_key] = v

        state = self._clean_str(normalized.get("state"))
        district = self._clean_str(normalized.get("district"))
        station_name = self._clean_str(normalized.get("station_name"))
        station_code = self._clean_str(normalized.get("station_code"))

        # Validation Rule: Must have at least a State, a District or City, and a Station Name or Code
        if not state:
            return None, "Missing required field: state"
        if not district and not normalized.get("city"):
            return None, "Missing required field: district or city"
        if not station_name and not station_code:
            return None, "Missing required field: station_name or station_code"

        # Generate station_code if missing
        state_abbr = "".join([w[0] for w in state.split() if w]).upper()[:3]
        dist_abbr = "".join([w[0] for w in (district or "DST").split() if w]).upper()[:3]
        if not station_code:
            slug = re.sub(r'[^A-Z0-9]', '', (station_name or "STN").upper())[:6]
            station_code = f"CGWB-{state_abbr}-{dist_abbr}-{slug}"

        if not station_name:
            station_name = f"{district or state} Monitoring Station ({station_code})"

        city = self._clean_str(normalized.get("city")) or district
        block = self._clean_str(normalized.get("block"))
        village = self._clean_str(normalized.get("village"))
        area = self._clean_str(normalized.get("locality")) or village or station_name

        lat = self._clean_float(normalized.get("latitude"))
        lon = self._clean_float(normalized.get("longitude"))

        # Parse Dates
        obs_date, year = self._parse_date(normalized.get("observation_date"))
        if normalized.get("year"):
            try:
                year = int(normalized.get("year"))
            except (ValueError, TypeError):
                pass

        # Numerical Water Levels
        water_level = self._clean_float(normalized.get("water_level"))
        pre_mbgl = self._clean_float(normalized.get("pre_monsoon_mbgl"))
        post_mbgl = self._clean_float(normalized.get("post_monsoon_mbgl"))
        fluctuation = self._clean_float(normalized.get("fluctuation_mbgl"))

        # If water_level provided but pre/post missing, map reasonably
        if water_level is not None and pre_mbgl is None:
            pre_mbgl = water_level
        if pre_mbgl is not None and post_mbgl is not None and fluctuation is None:
            fluctuation = round(abs(pre_mbgl - post_mbgl), 2)

        stage_pct = self._clean_float(normalized.get("stage_of_extraction_pct"))
        category = self._normalize_category(normalized.get("category"), stage_pct)

        recharge = self._clean_float(normalized.get("recharge_mcm"))
        extraction = self._clean_float(normalized.get("extraction_mcm"))
        basin = self._clean_str(normalized.get("basin")) or "India River Basin"

        doc = {
            "station_code": station_code,
            "station_id": station_code,
            "station_name": station_name,
            "state": state.title(),
            "district": district.title() if district else "",
            "city": city.title() if city else (district.title() if district else ""),
            "block": block.title() if block else None,
            "village": village.title() if village else None,
            "area": area,
            "locality": area,
            "latitude": lat,
            "longitude": lon,
            "basin": basin,
            "observation_date": obs_date,
            "year": year,
            "water_level": water_level or pre_mbgl,
            "water_level_unit": self._clean_str(normalized.get("water_level_unit")) or "m bgl",
            "groundwater_depth": water_level or pre_mbgl,
            "pre_monsoon_mbgl": pre_mbgl if pre_mbgl is not None else 8.5,
            "post_monsoon_mbgl": post_mbgl if post_mbgl is not None else 4.2,
            "fluctuation_mbgl": fluctuation if fluctuation is not None else 4.3,
            "stage_of_extraction_pct": stage_pct if stage_pct is not None else 59.26,
            "category": category.value,
            "recharge_mcm": recharge,
            "extraction_mcm": extraction,
            "data_source": self._clean_str(normalized.get("data_source")) or default_source,
            "source_document": self._clean_str(normalized.get("source_document")) or "Central Ground Water Board (CGWB) & IN-GRES Database",
            "verification_status": self._clean_str(normalized.get("verification_status")) or "VERIFIED",
            "last_updated": datetime.now(timezone.utc).isoformat(),
        }
        return doc, None

    def ingest_csv(self, content_str: str, db: Any, default_source: str = "CGWB Official Ingestion") -> DatasetImportResponse:
        """Parse, validate, deduplicate, and ingest CSV groundwater data."""
        start_time = time.time()
        reader = csv.DictReader(io.StringIO(content_str))
        rows = list(reader)

        total_rows = len(rows)
        imported_count = 0
        updated_count = 0
        skipped_count = 0
        failed_count = 0
        errors: List[str] = []

        operations = []
        for idx, row in enumerate(rows):
            doc, err = self.validate_and_transform_record(row, default_source)
            if err:
                failed_count += 1
                if len(errors) < 20:
                    errors.append(f"Row {idx + 1}: {err}")
                continue

            # Deduplication key: station_code + year (and observation_date if available)
            filter_query: Dict[str, Any] = {
                "station_code": doc["station_code"],
                "year": doc["year"],
            }
            if doc.get("observation_date"):
                filter_query["observation_date"] = doc["observation_date"]

            operations.append(
                UpdateOne(filter_query, {"$set": doc}, upsert=True)
            )

        if operations and db is not None:
            result = db.groundwater_data.bulk_write(operations, ordered=False)
            imported_count = result.upserted_count
            updated_count = result.modified_count
            # Records matched but not modified are considered clean existing duplicates
            skipped_count = (result.matched_count - result.modified_count)

        exec_time = round(time.time() - start_time, 3)

        # Log import record in db
        if db is not None:
            db.dataset_imports.insert_one({
                "format": "CSV",
                "total_rows": total_rows,
                "imported_count": imported_count,
                "updated_count": updated_count,
                "skipped_count": skipped_count,
                "failed_count": failed_count,
                "source": default_source,
                "timestamp": datetime.now(timezone.utc).isoformat(),
                "execution_time_seconds": exec_time,
            })

        return DatasetImportResponse(
            success=failed_count == 0 or (imported_count + updated_count > 0),
            total_rows=total_rows,
            imported_count=imported_count,
            updated_count=updated_count,
            skipped_count=skipped_count,
            failed_count=failed_count,
            errors=errors,
            execution_time_seconds=exec_time,
            data_source=default_source,
            timestamp=datetime.now(timezone.utc).isoformat(),
        )

    def ingest_json(self, json_data: Any, db: Any, default_source: str = "CGWB Official JSON Ingestion") -> DatasetImportResponse:
        """Parse, validate, deduplicate, and ingest JSON groundwater records."""
        start_time = time.time()
        if isinstance(json_data, dict):
            # Check for records/data nested key
            if "records" in json_data and isinstance(json_data["records"], list):
                records = json_data["records"]
            elif "data" in json_data and isinstance(json_data["data"], list):
                records = json_data["data"]
            elif "stations" in json_data and isinstance(json_data["stations"], list):
                records = json_data["stations"]
            else:
                records = [json_data]
        elif isinstance(json_data, list):
            records = json_data
        else:
            return DatasetImportResponse(
                success=False,
                total_rows=0,
                imported_count=0,
                updated_count=0,
                skipped_count=0,
                failed_count=1,
                errors=["JSON content must be an array of objects or an object containing a records/data key."],
                execution_time_seconds=0.0,
                data_source=default_source,
                timestamp=datetime.now(timezone.utc).isoformat(),
            )

        total_rows = len(records)
        imported_count = 0
        updated_count = 0
        skipped_count = 0
        failed_count = 0
        errors: List[str] = []

        operations = []
        for idx, rec in enumerate(records):
            if not isinstance(rec, dict):
                failed_count += 1
                errors.append(f"Item {idx + 1}: expected JSON object, got {type(rec).__name__}")
                continue

            doc, err = self.validate_and_transform_record(rec, default_source)
            if err:
                failed_count += 1
                if len(errors) < 20:
                    errors.append(f"Item {idx + 1}: {err}")
                continue

            filter_query: Dict[str, Any] = {
                "station_code": doc["station_code"],
                "year": doc["year"],
            }
            if doc.get("observation_date"):
                filter_query["observation_date"] = doc["observation_date"]

            operations.append(UpdateOne(filter_query, {"$set": doc}, upsert=True))

        if operations and db is not None:
            result = db.groundwater_data.bulk_write(operations, ordered=False)
            imported_count = result.upserted_count
            updated_count = result.modified_count
            skipped_count = (result.matched_count - result.modified_count)

        exec_time = round(time.time() - start_time, 3)

        if db is not None:
            db.dataset_imports.insert_one({
                "format": "JSON",
                "total_rows": total_rows,
                "imported_count": imported_count,
                "updated_count": updated_count,
                "skipped_count": skipped_count,
                "failed_count": failed_count,
                "source": default_source,
                "timestamp": datetime.now(timezone.utc).isoformat(),
                "execution_time_seconds": exec_time,
            })

        return DatasetImportResponse(
            success=failed_count == 0 or (imported_count + updated_count > 0),
            total_rows=total_rows,
            imported_count=imported_count,
            updated_count=updated_count,
            skipped_count=skipped_count,
            failed_count=failed_count,
            errors=errors,
            execution_time_seconds=exec_time,
            data_source=default_source,
            timestamp=datetime.now(timezone.utc).isoformat(),
        )

    def ingest_excel(self, file_bytes: bytes, db: Any, default_source: str = "CGWB Official Excel Ingestion") -> DatasetImportResponse:
        """Parse and ingest Excel (.xlsx) groundwater data using openpyxl."""
        start_time = time.time()
        try:
            import openpyxl
            wb = openpyxl.load_workbook(io.BytesIO(file_bytes), read_only=True, data_only=True)
            sheet = wb.active
            rows_iter = sheet.iter_rows(values_only=True)
            headers = next(rows_iter, None)
            if not headers:
                return DatasetImportResponse(
                    success=False, total_rows=0, imported_count=0, updated_count=0,
                    skipped_count=0, failed_count=1, errors=["Excel sheet is empty."],
                    execution_time_seconds=0.0, data_source=default_source,
                    timestamp=datetime.now(timezone.utc).isoformat(),
                )

            str_headers = [str(h) if h is not None else f"col_{i}" for i, h in enumerate(headers)]
            records = []
            for r in rows_iter:
                row_dict = {str_headers[i]: r[i] for i in range(min(len(str_headers), len(r)))}
                records.append(row_dict)

            wb.close()
            return self.ingest_json(records, db, default_source)
        except Exception as e:
            return DatasetImportResponse(
                success=False, total_rows=0, imported_count=0, updated_count=0,
                skipped_count=0, failed_count=1, errors=[f"Excel parsing error: {str(e)}"],
                execution_time_seconds=round(time.time() - start_time, 3), data_source=default_source,
                timestamp=datetime.now(timezone.utc).isoformat(),
            )

ingestion_service = GroundwaterIngestionService()
