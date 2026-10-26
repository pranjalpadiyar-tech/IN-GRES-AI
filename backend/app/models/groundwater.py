from typing import Optional, List, Dict, Any
from enum import Enum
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
    station_name: str
    state: str
    district: str
    city: Optional[str] = None
    area: Optional[str] = None
    latitude: float
    longitude: float
    basin: str
    pre_monsoon_mbgl: float  # meters below ground level
    post_monsoon_mbgl: float
    fluctuation_mbgl: float
    stage_of_extraction_pct: float
    category: GroundwaterCategory
    year: int
    recharge_mcm: Optional[float] = None
    extraction_mcm: Optional[float] = None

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
