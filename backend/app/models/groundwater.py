from typing import Optional, List, Dict, Any
from enum import Enum
from datetime import datetime, timezone
from pydantic import BaseModel, Field

class GroundwaterCategory(str, Enum):
    SAFE = "SAFE"
    SEMI_CRITICAL = "SEMI_CRITICAL"
    CRITICAL = "CRITICAL"
    OVER_EXPLOITED = "OVER_EXPLOITED"
    SALINE = "SALINE"

class GroundwaterObservation(BaseModel):
    id: Optional[str] = None
    station_code: str
    station_id: Optional[str] = None  # alias for station_code
    station_name: str
    state: str
    district: str
    city: Optional[str] = None
    block: Optional[str] = None
    village: Optional[str] = None
    locality: Optional[str] = None
    area: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    basin: Optional[str] = "India River Basin"
    
    # Measurements & Temporal Info
    observation_date: Optional[str] = None  # ISO format: YYYY-MM-DD
    year: int = 2024
    water_level: Optional[float] = None  # Current / measured water level
    water_level_unit: str = "m bgl"      # meters below ground level
    groundwater_depth: Optional[float] = None
    pre_monsoon_mbgl: Optional[float] = None
    post_monsoon_mbgl: Optional[float] = None
    fluctuation_mbgl: Optional[float] = None
    stage_of_extraction_pct: Optional[float] = None
    category: Optional[GroundwaterCategory] = GroundwaterCategory.SAFE
    recharge_mcm: Optional[float] = None
    extraction_mcm: Optional[float] = None
    
    # Provenance & Verification
    data_source: str = "Central Ground Water Board (CGWB) & IN-GRES National Assessment"
    source_document: Optional[str] = "Dynamic Ground Water Resources Assessment of India 2024"
    verification_status: str = "VERIFIED"  # VERIFIED, PROVISIONAL, PENDING_VERIFICATION
    last_updated: Optional[str] = None

class StateGroundwaterMetric(BaseModel):
    state: str
    total_recharge_bcm: float
    total_extraction_bcm: float
    stage_of_extraction_pct: float
    safe_units: int
    semi_critical_units: int
    critical_units: int
    over_exploited_units: int
    saline_units: int
    dominant_category: GroundwaterCategory

class GroundwaterTrends(BaseModel):
    years: List[int]
    avg_water_levels_mbgl: List[float]
    extraction_percentages: List[float]
    recharge_volumes_bcm: List[float]

class GroundwaterSummaryResponse(BaseModel):
    total_assessment_units: int
    national_stage_of_extraction_pct: float
    safe_pct: float
    semi_critical_pct: float
    critical_pct: float
    over_exploited_pct: float
    saline_pct: float
    total_annual_recharge_bcm: float
    annual_extractable_resource_bcm: float
    total_extraction_bcm: float
    reporting_year: int = 2024

class DatasetImportResponse(BaseModel):
    success: bool
    total_rows: int
    imported_count: int
    updated_count: int
    skipped_count: int
    failed_count: int
    errors: List[str] = []
    execution_time_seconds: float
    data_source: str
    timestamp: str

class LocationComparisonResponse(BaseModel):
    locations: List[Dict[str, Any]]
    comparison_metrics: Dict[str, Any]
    summary: str
    provenance: str

class HistoricalLocationTrend(BaseModel):
    location: str
    location_level: str
    has_sufficient_data: bool
    observation_count: int
    years: List[int]
    time_series: List[Dict[str, Any]]
    min_depth_mbgl: Optional[float] = None
    max_depth_mbgl: Optional[float] = None
    avg_depth_mbgl: Optional[float] = None
    overall_trend: str  # "STABLE", "DEPLETING", "RECHARGING", "INSUFFICIENT_DATA"
    trend_description: str
    provenance: str

class GroundwaterStationRecord(BaseModel):
    station_id: str
    station_code: str
    station_name: str
    state: str
    district: str
    block: Optional[str] = None
    village: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    basin: Optional[str] = None
    well_type: Optional[str] = "Dug Well / Tube Well / Piezometer"
    depth_m: Optional[float] = None
    is_active: bool = True
    last_updated: Optional[str] = None

class GroundwaterSourceRecord(BaseModel):
    source_id: str
    source_name: str
    organization: str
    url: str
    dataset_version: str
    publication_date: Optional[str] = None
    data_type: str = "Resource Assessment & Water Level Observations"
    coverage: str = "National / State / District / City"
    verification_status: str = "VERIFIED"
    last_checked: Optional[str] = None
    is_active: bool = True

class GroundwaterDownloadLogRecord(BaseModel):
    download_id: str
    source_name: str
    url: str
    file_name: str
    file_format: str
    file_size_bytes: int
    sha256: str
    download_timestamp: str
    duration_seconds: float
    status: str  # SUCCESS, FAILED, SKIPPED_UNCHANGED
    error_message: Optional[str] = None

class GroundwaterImportLogRecord(BaseModel):
    import_id: str
    dataset_name: str
    source_file: str
    source_url: str
    reporting_year: int
    records_parsed: int
    records_imported: int
    records_updated: int
    records_skipped: int
    records_failed: int
    import_timestamp: str
    duration_seconds: float
    status: str  # SUCCESS, PARTIAL, FAILED
    errors: List[str] = []

class DistrictSummaryItem(BaseModel):
    district: str
    state: str
    total_recharge_ham: Optional[float] = None
    annual_extractable_ham: Optional[float] = None
    total_extraction_ham: Optional[float] = None
    irrigation_extraction_ham: Optional[float] = None
    industrial_extraction_ham: Optional[float] = None
    domestic_extraction_ham: Optional[float] = None
    stage_of_extraction_pct: Optional[float] = None
    category: str
    reporting_year: int = 2024
    station_count: int = 0
    provenance: str

class DistrictSummaryResponse(BaseModel):
    state: str
    reporting_year: int
    total_districts: int
    districts: List[DistrictSummaryItem]
    over_exploited_count: int
    critical_count: int
    semi_critical_count: int
    safe_count: int
    avg_stage_of_extraction_pct: float
    provenance: str

class RefreshTriggerResponse(BaseModel):
    success: bool
    message: str
    datasets_checked: int
    datasets_downloaded: int
    observations_imported: int
    duration_seconds: float
    timestamp: str
