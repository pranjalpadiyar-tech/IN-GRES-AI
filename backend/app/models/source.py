from enum import Enum
from typing import Optional, List, Dict, Any
from datetime import datetime
from pydantic import BaseModel, Field

class SourceCategory(str, Enum):
    GOVERNMENT_INDIA = "government_india"                    # CGWB, India-WRIS, Jal Shakti, State WRDs
    GOVERNMENT_INTERNATIONAL = "government_international"    # USGS, NASA Earthdata, EEA
    INTERNATIONAL_ORG = "international_organization"        # UNESCO, FAO, World Bank, WMO, UN-Water
    ACADEMIC_RESEARCH = "academic_research"                  # Nature Water, Elsevier, Springer, IITs, NIH
    REPUTABLE_RESEARCH_ORG = "reputable_research_org"        # CSE, WRI, TERI
    REPUTABLE_NEWS = "reputable_news"                        # Down to Earth, The Hindu Sci-Tech, Mongabay
    OTHER_WEB = "other_web"                                  # General internet sources

class CredibilityTier(int, Enum):
    TIER_1_OFFICIAL_GOVT = 1          # Official National/State Government
    TIER_2_INTL_GOVT_ORG = 2          # International Orgs (UN, World Bank, USGS)
    TIER_3_PEER_REVIEWED = 3          # Peer-reviewed scientific journals
    TIER_4_ACADEMIC_INSTITUTION = 4   # University & IIT research repositories
    TIER_5_REPUTABLE_RESEARCH = 5     # Non-profit scientific policy institutes (CSE, WRI)
    TIER_6_REPUTABLE_NEWS = 6         # Environmental journalism (Down to Earth, etc.)
    TIER_7_OTHER_WEB = 7              # General web results

class TrustedSource(BaseModel):
    id: str = Field(..., description="Unique slug identifier")
    name: str = Field(..., description="Full display name of the source or institution")
    url: str = Field(..., description="Primary URL or base endpoint")
    domain: str = Field(..., description="Normalized domain name (e.g., cgwb.gov.in)")
    category: SourceCategory
    credibility_tier: CredibilityTier = CredibilityTier.TIER_1_OFFICIAL_GOVT
    trust_score: float = Field(default=0.95, ge=0.0, le=1.0)
    description: str
    is_active: bool = True
    verification_status: str = "verified"  # "verified", "provisional", "unverified"
    last_crawled_at: Optional[datetime] = None
    topics: List[str] = Field(default_factory=list)
    geographic_scope: str = "India"        # "India", "Global", "State-Specific", "Regional"

class SourceCreate(BaseModel):
    id: str
    name: str
    url: str
    domain: Optional[str] = None
    category: SourceCategory
    credibility_tier: Optional[CredibilityTier] = None
    trust_score: Optional[float] = None
    description: str
    is_active: bool = True
    verification_status: str = "verified"
    topics: List[str] = []
    geographic_scope: str = "India"

class SourceUpdate(BaseModel):
    name: Optional[str] = None
    url: Optional[str] = None
    category: Optional[SourceCategory] = None
    credibility_tier: Optional[CredibilityTier] = None
    trust_score: Optional[float] = None
    description: Optional[str] = None
    is_active: Optional[bool] = None
    verification_status: Optional[str] = None
    topics: Optional[List[str]] = None
    geographic_scope: Optional[str] = None

class SearchResultItem(BaseModel):
    title: str
    url: str
    domain: str
    snippet: str
    source_name: Optional[str] = None
    category: SourceCategory = SourceCategory.OTHER_WEB
    credibility_tier: CredibilityTier = CredibilityTier.TIER_7_OTHER_WEB
    trust_score: float = 0.50
    published_date: Optional[str] = None
    retrieved_at: datetime = Field(default_factory=datetime.utcnow)
    relevance_score: float = 0.50
    composite_score: float = 0.50
