import re
from typing import Optional, Dict, Any, List, Tuple
from enum import Enum
from pydantic import BaseModel
from app.core.database import get_db
from app.services.groundwater_service import (
    STATE_METRICS,
    NATIONAL_SUMMARY,
    SEED_STATIONS,
)
from app.models.groundwater import StateGroundwaterMetric, GroundwaterSummaryResponse
from app.services.multilingual_content import (
    get_label,
    get_category_name,
    format_national_response,
    format_state_response,
    LABELS,
    SUPPORTED_INDIAN_LANGUAGES,
)


class LocationLevel(str, Enum):
    AREA = "area"
    CITY = "city"
    DISTRICT = "district"
    STATE = "state"
    NATIONAL = "national"
    UNKNOWN = "unknown"

class LocationEntity(BaseModel):
    level: LocationLevel
    country: str = "India"
    state: Optional[str] = None
    district: Optional[str] = None
    city: Optional[str] = None
    area: Optional[str] = None
    raw_matched: str = ""
    disambiguation_note: Optional[str] = None

class LocationMetrics(BaseModel):
    entity: LocationEntity
    has_data: bool
    station_count: int = 0
    avg_pre_monsoon: Optional[float] = None
    avg_post_monsoon: Optional[float] = None
    avg_fluctuation: Optional[float] = None
    avg_stage_of_extraction: Optional[float] = None
    recharge_ham: Optional[float] = None
    extraction_ham: Optional[float] = None
    annual_extractable_ham: Optional[float] = None
    reporting_year: Optional[int] = 2024
    category_distribution: Dict[str, int] = {}
    dominant_category: Optional[str] = None
    stations: List[Dict[str, Any]] = []
    state_metric: Optional[Dict[str, Any]] = None
    national_metric: Optional[Dict[str, Any]] = None
    provenance: str = "Central Ground Water Board (CGWB) & IN-GRES National Assessment 2024"
    source_url: Optional[str] = None
    source_document: Optional[str] = None
    parent_fallback_used: bool = False
    parent_fallback_message: Optional[str] = None

# Master States & Union Territories Dictionary (English, Hindi, aliases)
INDIAN_STATES_MAP: Dict[str, str] = {
    # 28 States
    "andhra pradesh": "Andhra Pradesh", "andhra": "Andhra Pradesh", "a.p.": "Andhra Pradesh", "आंध्र प्रदेश": "Andhra Pradesh",
    "arunachal pradesh": "Arunachal Pradesh", "arunachal": "Arunachal Pradesh", "अरुणाचल प्रदेश": "Arunachal Pradesh",
    "assam": "Assam", "असम": "Assam", "आसाम": "Assam",
    "bihar": "Bihar", "बिहार": "Bihar",
    "chhattisgarh": "Chhattisgarh", "c.g.": "Chhattisgarh", "छत्तीसगढ़": "Chhattisgarh",
    "goa": "Goa", "गोवा": "Goa",
    "gujarat": "Gujarat", "गुजरात": "Gujarat",
    "haryana": "Haryana", "हरियाणा": "Haryana",
    "himachal pradesh": "Himachal Pradesh", "himachal": "Himachal Pradesh", "h.p.": "Himachal Pradesh", "हिमाचल प्रदेश": "Himachal Pradesh",
    "jharkhand": "Jharkhand", "झारखंड": "Jharkhand",
    "karnataka": "Karnataka", "कर्नाटक": "Karnataka",
    "kerala": "Kerala", "केरल": "Kerala",
    "madhya pradesh": "Madhya Pradesh", "m.p.": "Madhya Pradesh", "मध्य प्रदेश": "Madhya Pradesh", "मध्यप्रदेश": "Madhya Pradesh",
    "maharashtra": "Maharashtra", "महाराष्ट्र": "Maharashtra",
    "manipur": "Manipur", "मणिपुर": "Manipur",
    "meghalaya": "Meghalaya", "मेघालय": "Meghalaya",
    "mizoram": "Mizoram", "मिजोरम": "Mizoram",
    "nagaland": "Nagaland", "नागालैंड": "Nagaland",
    "odisha": "Odisha", "orissa": "Odisha", "ओडिशा": "Odisha", "उड़ीसा": "Odisha",
    "punjab": "Punjab", "पंजाब": "Punjab",
    "rajasthan": "Rajasthan", "राजस्थान": "Rajasthan",
    "sikkim": "Sikkim", "सिक्किम": "Sikkim",
    "tamil nadu": "Tamil Nadu", "तमिलनाडु": "Tamil Nadu", "तमिल नाडु": "Tamil Nadu",
    "telangana": "Telangana", "तेलंगाना": "Telangana",
    "tripura": "Tripura", "त्रिपुरा": "Tripura",
    "uttar pradesh": "Uttar Pradesh", "u.p.": "Uttar Pradesh", "उत्तर प्रदेश": "Uttar Pradesh",
    "uttarakhand": "Uttarakhand", "uttaranchal": "Uttarakhand", "उत्तराखंड": "Uttarakhand",
    "west bengal": "West Bengal", "bengal": "West Bengal", "पश्चिम बंगाल": "West Bengal",
    
    # 8 Union Territories
    "delhi": "Delhi", "new delhi": "Delhi", "nct": "Delhi", "दिल्ली": "Delhi", "नई दिल्ली": "Delhi",
    "jammu and kashmir": "Jammu and Kashmir", "j&k": "Jammu and Kashmir", "जम्मू और कश्मीर": "Jammu and Kashmir", "kashmir": "Jammu and Kashmir",
    "ladakh": "Ladakh", "लद्दाख": "Ladakh",
    "chandigarh": "Chandigarh", "चंडीगढ़": "Chandigarh",
    "puducherry": "Puducherry", "pondicherry": "Puducherry", "पुडुचेरी": "Puducherry",
    "andaman and nicobar islands": "Andaman and Nicobar Islands", "andaman": "Andaman and Nicobar Islands", "अंडमान और निकोबार": "Andaman and Nicobar Islands",
    "dadra and nagar haveli and daman and diu": "Dadra and Nagar Haveli and Daman and Diu", "daman": "Dadra and Nagar Haveli and Daman and Diu", "diu": "Dadra and Nagar Haveli and Daman and Diu",
    "lakshadweep": "Lakshadweep", "लक्षद्वीप": "Lakshadweep",
}

UPPERCASE_STATE_ABBRS: Dict[str, str] = {
    "MP": "Madhya Pradesh", "UP": "Uttar Pradesh", "HP": "Himachal Pradesh",
    "AP": "Andhra Pradesh", "TS": "Telangana", "TN": "Tamil Nadu",
    "WB": "West Bengal", "CG": "Chhattisgarh", "RJ": "Rajasthan",
    "PB": "Punjab", "HR": "Haryana", "GJ": "Gujarat", "MH": "Maharashtra"
}

KNOWN_LOCALITIES: Dict[str, Dict[str, str]] = {
    # Indore localities
    "vijay nagar": {"area": "Vijay Nagar", "city": "Indore", "district": "Indore", "state": "Madhya Pradesh"},
    "विजय नगर": {"area": "Vijay Nagar", "city": "Indore", "district": "Indore", "state": "Madhya Pradesh"},
    "sanwer": {"area": "Sanwer Soybean Irrigation Belt", "city": "Indore", "district": "Indore", "state": "Madhya Pradesh"},
    "सांवेर": {"area": "Sanwer Soybean Irrigation Belt", "city": "Indore", "district": "Indore", "state": "Madhya Pradesh"},
    "palasia": {"area": "Palasia", "city": "Indore", "district": "Indore", "state": "Madhya Pradesh"},
    "पलासिया": {"area": "Palasia", "city": "Indore", "district": "Indore", "state": "Madhya Pradesh"},
    "bhawarkua": {"area": "Bhawarkua", "city": "Indore", "district": "Indore", "state": "Madhya Pradesh"},
    "भंवरकुआं": {"area": "Bhawarkua", "city": "Indore", "district": "Indore", "state": "Madhya Pradesh"},
    "rahu": {"area": "Rau", "city": "Indore", "district": "Indore", "state": "Madhya Pradesh"},
    "rau": {"area": "Rau", "city": "Indore", "district": "Indore", "state": "Madhya Pradesh"},
    
    # Bhopal localities
    "arera hills": {"area": "Arera Hills Betwa Basin Well", "city": "Bhopal", "district": "Bhopal", "state": "Madhya Pradesh"},
    "अरेरा हिल्स": {"area": "Arera Hills Betwa Basin Well", "city": "Bhopal", "district": "Bhopal", "state": "Madhya Pradesh"},
    "kolar": {"area": "Kolar", "city": "Bhopal", "district": "Bhopal", "state": "Madhya Pradesh"},
    "कोलार": {"area": "Kolar", "city": "Bhopal", "district": "Bhopal", "state": "Madhya Pradesh"},
    "mp nagar": {"area": "MP Nagar", "city": "Bhopal", "district": "Bhopal", "state": "Madhya Pradesh"},
    "एमपी नगर": {"area": "MP Nagar", "city": "Bhopal", "district": "Bhopal", "state": "Madhya Pradesh"},
    "bairagarh": {"area": "Bairagarh", "city": "Bhopal", "district": "Bhopal", "state": "Madhya Pradesh"},

    # Ujjain localities
    "shipra": {"area": "Shipra River Malwa Plateau Well", "city": "Ujjain", "district": "Ujjain", "state": "Madhya Pradesh"},
    "शिप्रा": {"area": "Shipra River Malwa Plateau Well", "city": "Ujjain", "district": "Ujjain", "state": "Madhya Pradesh"},
    "mahakaleshwar": {"area": "Mahakaleshwar Area", "city": "Ujjain", "district": "Ujjain", "state": "Madhya Pradesh"},

    # Jaipur localities
    "sanganer": {"area": "Sanganer Textile Basin Well", "city": "Jaipur", "district": "Jaipur", "state": "Rajasthan"},
    "सांगानेर": {"area": "Sanganer Textile Basin Well", "city": "Jaipur", "district": "Jaipur", "state": "Rajasthan"},
    "malviya nagar": {"area": "Malviya Nagar", "city": "Jaipur", "district": "Jaipur", "state": "Rajasthan"},
    "मालवीय नगर": {"area": "Malviya Nagar", "city": "Jaipur", "district": "Jaipur", "state": "Rajasthan"},
    "mansarovar": {"area": "Mansarovar", "city": "Jaipur", "district": "Jaipur", "state": "Rajasthan"},
    "मानसरोवर": {"area": "Mansarovar", "city": "Jaipur", "district": "Jaipur", "state": "Rajasthan"},
    "vaishali nagar": {"area": "Vaishali Nagar", "city": "Jaipur", "district": "Jaipur", "state": "Rajasthan"},
    "वैशाली नगर": {"area": "Vaishali Nagar", "city": "Jaipur", "district": "Jaipur", "state": "Rajasthan"},

    # Delhi localities
    "dwarka": {"area": "Dwarka", "city": "Delhi", "district": "South West Delhi", "state": "Delhi"},
    "द्वारका": {"area": "Dwarka", "city": "Delhi", "district": "South West Delhi", "state": "Delhi"},
    "rohini": {"area": "Rohini", "city": "Delhi", "district": "North West Delhi", "state": "Delhi"},
    "रोहिणी": {"area": "Rohini", "city": "Delhi", "district": "North West Delhi", "state": "Delhi"},

    # Mumbai localities
    "bandra": {"area": "Bandra Kurla Coastal Basalt Well", "city": "Mumbai", "district": "Mumbai", "state": "Maharashtra"},
    "बांद्रा": {"area": "Bandra Kurla Coastal Basalt Well", "city": "Mumbai", "district": "Mumbai", "state": "Maharashtra"},
    "andheri": {"area": "Andheri", "city": "Mumbai", "district": "Mumbai", "state": "Maharashtra"},

    # Bengaluru localities
    "whitefield": {"area": "Whitefield", "city": "Bengaluru", "district": "Bengaluru Urban", "state": "Karnataka"},
    "electronic city": {"area": "Electronic City", "city": "Bengaluru", "district": "Bengaluru Urban", "state": "Karnataka"},
    "koramangala": {"area": "Koramangala", "city": "Bengaluru", "district": "Bengaluru Urban", "state": "Karnataka"},
}

AMBIGUOUS_CITIES: Dict[str, List[Dict[str, str]]] = {
    "bilaspur": [
        {"city": "Bilaspur", "district": "Bilaspur", "state": "Chhattisgarh"},
        {"city": "Bilaspur", "district": "Bilaspur", "state": "Himachal Pradesh"},
    ],
    "बिलासपुर": [
        {"city": "Bilaspur", "district": "Bilaspur", "state": "Chhattisgarh"},
        {"city": "Bilaspur", "district": "Bilaspur", "state": "Himachal Pradesh"},
    ],
    "aurangabad": [
        {"city": "Chhatrapati Sambhajinagar", "district": "Chhatrapati Sambhajinagar", "state": "Maharashtra"},
        {"city": "Aurangabad", "district": "Aurangabad", "state": "Bihar"},
    ],
    "औरंगाबाद": [
        {"city": "Chhatrapati Sambhajinagar", "district": "Chhatrapati Sambhajinagar", "state": "Maharashtra"},
        {"city": "Aurangabad", "district": "Aurangabad", "state": "Bihar"},
    ],
    "udaipur": [
        {"city": "Udaipur", "district": "Udaipur", "state": "Rajasthan"},
        {"city": "Udaipur", "district": "Gomati", "state": "Tripura"},
    ],
    "उदयपुर": [
        {"city": "Udaipur", "district": "Udaipur", "state": "Rajasthan"},
        {"city": "Udaipur", "district": "Gomati", "state": "Tripura"},
    ],
    "pratapgarh": [
        {"city": "Pratapgarh", "district": "Pratapgarh", "state": "Rajasthan"},
        {"city": "Pratapgarh", "district": "Pratapgarh", "state": "Uttar Pradesh"},
    ],
    "hamirpur": [
        {"city": "Hamirpur", "district": "Hamirpur", "state": "Himachal Pradesh"},
        {"city": "Hamirpur", "district": "Hamirpur", "state": "Uttar Pradesh"},
    ],
}

HINDI_CITY_NAMES: Dict[str, str] = {
    "Indore": "इंदौर", "Bhopal": "भोपाल", "Ujjain": "उज्जैन", "Dewas": "देवास",
    "Gwalior": "ग्वालियर", "Jabalpur": "जबलपुर", "Sagar": "सागर", "Rewa": "रीवा",
    "Chhindwara": "छिंदवाड़ा", "Jaipur": "जयपुर", "Jodhpur": "जोधपुर", "Kota": "कोटा",
    "Bikaner": "बीकानेर", "Ajmer": "अजमेर", "Sikar": "सीकर", "Alwar": "अलवर",
    "Delhi": "दिल्ली", "New Delhi": "नई दिल्ली", "Mumbai": "मुंबई", "Pune": "पुणे",
    "Nagpur": "नागपुर", "Nashik": "नासिक", "Thane": "ठाणे", "Lucknow": "लखनऊ",
    "Kanpur": "कानपुर", "Varanasi": "वाराणसी", "Agra": "आगरा", "Patna": "पटना",
    "Gaya": "गया", "Bengaluru": "बेंगलुरु", "Hyderabad": "हैदराबाद", "Chennai": "चेन्नई",
    "Kolkata": "कोलकाता", "Ahmedabad": "अहमदाबाद", "Surat": "सूरत", "Chandigarh": "चंडीगढ़",
    "Amritsar": "अमृतसर", "Ludhiana": "लुधियाना", "Bilaspur": "बिलासपुर", "Vijay Nagar": "विजय नगर",
    "Madhya Pradesh": "मध्य प्रदेश", "Rajasthan": "राजस्थान", "Punjab": "पंजाब",
    "Haryana": "हरियाणा", "Uttar Pradesh": "उत्तर प्रदेश", "Maharashtra": "महाराष्ट्र",
    "Gujarat": "गुजरात", "Karnataka": "कर्नाटक", "Tamil Nadu": "तमिलनाडु",
    "Telangana": "तेलंगाना", "Andhra Pradesh": "आंध्र प्रदेश", "West Bengal": "पश्चिम बंगाल",
    "Bihar": "बिहार", "Odisha": "ओडिशा", "Kerala": "केरल", "Assam": "असम",
}

class LocationService:
    def __init__(self):
        self._cities_map: Dict[str, Dict[str, str]] = {}
        for s in SEED_STATIONS:
            city = s.get("city")
            district = s.get("district")
            state = s.get("state")
            if city:
                self._cities_map[city.lower()] = {"city": city, "district": district, "state": state}
            if district and district.lower() not in self._cities_map:
                self._cities_map[district.lower()] = {"city": district, "district": district, "state": state}

        # Seed Hindi city mappings
        for en_name, hi_name in HINDI_CITY_NAMES.items():
            if en_name.lower() in self._cities_map:
                self._cities_map[hi_name.strip()] = self._cities_map[en_name.lower()]

    def _matches_key(self, key: str, q_lower: str, raw_query: str) -> bool:
        if re.search(r'[\u0900-\u097F]', key):
            return key in raw_query
        return bool(re.search(r'\b' + re.escape(key) + r'\b', q_lower))

    def extract_comparison_locations(self, query: str) -> Optional[Tuple[str, str]]:
        """
        Detect comparative query intent and extract two location names.
        Examples:
        - "Compare groundwater levels in Indore and Ujjain"
        - "Indore vs Ujjain"
        - "Difference between Punjab and Rajasthan"
        - "इंदौर और उज्जैन के भूजल की तुलना"
        """
        raw_clean = re.sub(r'[,.?!:;\'"()\[\]{}—–-]', ' ', query).strip()
        q_lower = raw_clean.lower()

        # Hindi pattern: X और/तथा Y (की तुलना)
        hi_comp = re.search(r'([^\s]+)\s+(?:और|तथा|vs|बनाम)\s+([^\s]+)\s+(?:की\s+तुलना|के\s+भूजल|में\s+तुलना|का\s+तुलनात्मक|तुलना)', raw_clean, re.IGNORECASE)
        if hi_comp:
            cand1, cand2 = hi_comp.group(1).strip(), hi_comp.group(2).strip()
            return cand1, cand2

        # English pattern 1: Compare X and Y
        en_comp1 = re.search(r'\bcompare(?:\s+groundwater(?:\s+levels?|\s+status)?\s+(?:in|between|of))?\s+([a-zA-Z\s]+?)\s+(?:and|with|to|vs|versus)\s+([a-zA-Z\s]+?)(?:\s+(?:groundwater|levels?|status|data|\?|$)|$)', q_lower)
        if en_comp1:
            loc1 = en_comp1.group(1).strip()
            loc2 = en_comp1.group(2).strip()
            # Clean stop words
            loc1 = re.sub(r'^(?:the|between|levels?\s+in)\s+', '', loc1).strip()
            loc2 = re.sub(r'\s+(?:in|levels?|groundwater|\?)$', '', loc2).strip()

            thematic_stops = {"policy", "policies", "management", "technique", "techniques", "system", "quality", "contamination", "country", "countries"}
            if any(ts in loc1.lower().split() or ts in loc2.lower().split() for ts in thematic_stops):
                return None

            is_loc1_valid = loc1.lower() in self._cities_map or loc1.lower() in INDIAN_STATES_MAP
            is_loc2_valid = loc2.lower() in self._cities_map or loc2.lower() in INDIAN_STATES_MAP
            if (is_loc1_valid or is_loc2_valid) and loc1 and loc2 and loc1 != loc2:
                return loc1, loc2

        # English pattern 2: X vs Y
        en_comp2 = re.search(r'\b([a-zA-Z\s]{3,20})\s+(?:vs|versus)\s+([a-zA-Z\s]{3,20})\b', q_lower)
        if en_comp2:
            loc1 = en_comp2.group(1).strip()
            loc2 = en_comp2.group(2).strip()
            stop = {"compare", "groundwater", "water", "level", "levels", "difference", "between", "policy", "policies"}
            if loc1 not in stop and loc2 not in stop:
                return loc1, loc2

        return None

    def extract_trend_location(self, query: str) -> Optional[str]:
        """
        Detect time-series historical trend query and extract target location.
        Ensures target location is a valid Indian administrative entity.
        Examples:
        - "Show historical groundwater trends in Jaipur" -> "Jaipur"
        - "Groundwater trend of Indore" -> "Indore"
        - "Jaipur me historical trend kya hai?" -> "Jaipur"
        - "What are groundwater historical trends?" -> None (general/national question)
        """
        clean_q = re.sub(r'[,.?!:;\'"()\[\]{}—–-]', ' ', query).strip()
        q_lower = clean_q.lower()

        # Check for trend keywords
        is_trend_query = bool(re.search(r'\b(trend|trends|historical|history|over\s+time|past\s+years|decade|decadal|रुझान|ऐतिहासिक|समय\s*के\s*साथ)\b', q_lower))
        if not is_trend_query:
            return None

        # Check if user specifically mentioned a known city or district
        sorted_city_keys = sorted(self._cities_map.keys(), key=len, reverse=True)
        for c_key in sorted_city_keys:
            if len(c_key) > 2 and self._matches_key(c_key, q_lower, clean_q):
                return self._cities_map[c_key]["city"]

        # Check known localities
        for a_key, meta in KNOWN_LOCALITIES.items():
            if self._matches_key(a_key, q_lower, clean_q):
                return meta["city"]

        # Check states map
        sorted_state_keys = sorted(INDIAN_STATES_MAP.keys(), key=len, reverse=True)
        for s_key in sorted_state_keys:
            if len(s_key) > 2 and self._matches_key(s_key, q_lower, clean_q):
                return INDIAN_STATES_MAP[s_key]

        return None

    def extract_location(self, query: str, db: Any = None) -> Optional[LocationEntity]:
        """Extract Indian location entities from query (Area -> City -> District -> State -> National -> DB Master Lookup)."""
        if not query:
            return None
        q_lower = query.lower().strip()

        # Step 0: National Level Check (skip if query is a thematic research, causes, contamination, or policy question)
        thematic_non_location = bool(
            re.search(r'\b(cause|causes|why.*deplet|why.*declin|karan|karanon|contaminat\w*|pollut\w*|arsenic|fluoride|nitrate|salin\w*|policy|policies|compare|comparison|latest|research|findings|study|studies|shodh|pradushan|recharge|technique\w*|method\w*|benefit\w*|advantage\w*)\b', q_lower) or
            re.search(r'(कारण|प्रदूषण|नीति|शोध|अनुसंधान|पुनर्भरण|तकनीक|लाभ)', query)
        )
        if not thematic_non_location and (re.search(r'\b(india|all\s*india|national|country|pan\s*india)\b', q_lower) or re.search(r'(भारत|देश|राष्ट्रीय)', query)):
            has_sublocation = False
            for state_key in INDIAN_STATES_MAP:
                if self._matches_key(state_key, q_lower, query):
                    has_sublocation = True
                    break
            for city_key in self._cities_map:
                if len(city_key) > 3 and self._matches_key(city_key, q_lower, query):
                    has_sublocation = True
                    break
            if not has_sublocation:
                return LocationEntity(level=LocationLevel.NATIONAL, country="India", raw_matched="India")

        # Step 1: Check for Known Localities / Areas
        for area_key, area_meta in KNOWN_LOCALITIES.items():
            if self._matches_key(area_key, q_lower, query):
                return LocationEntity(
                    level=LocationLevel.AREA,
                    country="India",
                    state=area_meta["state"],
                    district=area_meta.get("district"),
                    city=area_meta.get("city"),
                    area=area_meta["area"],
                    raw_matched=area_key,
                )

        # Step 2: Check for Ambiguous City Names across multiple states
        for amb_key, state_options in AMBIGUOUS_CITIES.items():
            if self._matches_key(amb_key, q_lower, query):
                selected = state_options[0]
                matched_specific_state = False
                for opt in state_options:
                    st_name = opt["state"].lower()
                    if st_name in q_lower or (st_name in INDIAN_STATES_MAP and INDIAN_STATES_MAP[st_name].lower() in q_lower):
                        selected = opt
                        matched_specific_state = True
                        break
                
                note = None
                if not matched_specific_state and len(state_options) > 1:
                    alts = ", ".join([f"{o['city']} ({o['state']})" for o in state_options])
                    note = f"Note: '{amb_key.title()}' exists in multiple states: {alts}. Showing primary data for {selected['state']}."

                return LocationEntity(
                    level=LocationLevel.CITY,
                    country="India",
                    state=selected["state"],
                    district=selected["district"],
                    city=selected["city"],
                    raw_matched=amb_key,
                    disambiguation_note=note,
                )

        # Step 3: Check for Cities / Districts
        sorted_city_keys = sorted(self._cities_map.keys(), key=len, reverse=True)
        for city_key in sorted_city_keys:
            if len(city_key) < 3:
                continue
            if self._matches_key(city_key, q_lower, query):
                meta = self._cities_map[city_key]
                return LocationEntity(
                    level=LocationLevel.CITY,
                    country="India",
                    state=meta["state"],
                    district=meta["district"],
                    city=meta["city"],
                    raw_matched=city_key,
                )

        # Step 4: Check for Standalone Uppercase State Abbreviations (e.g. MP, UP, HP, AP, TS)
        for abbr, full_state in UPPERCASE_STATE_ABBRS.items():
            if re.search(r'\b' + re.escape(abbr) + r'\b', query):
                return LocationEntity(
                    level=LocationLevel.STATE,
                    country="India",
                    state=full_state,
                    raw_matched=abbr,
                )

        # Step 5: Check for States & Union Territories
        sorted_state_keys = sorted(INDIAN_STATES_MAP.keys(), key=len, reverse=True)
        for state_key in sorted_state_keys:
            if self._matches_key(state_key, q_lower, query):
                canonical_state = INDIAN_STATES_MAP[state_key]
                return LocationEntity(
                    level=LocationLevel.STATE,
                    country="India",
                    state=canonical_state,
                    raw_matched=state_key,
                )

        # Step 5.5: Master Database Resolution (Query MongoDB india_locations with 1.1M+ official entities)
        try:
            active_db = db
            if active_db is None:
                from app.core.database import get_db
                active_db = get_db()

            if active_db is not None:
                raw_words = re.sub(r'[,.?!:;\'"()\[\]{}—–-]', ' ', query).strip().split()
                # Stop words to filter out common conversational English/Hindi words
                common_stops = {
                    "what", "is", "the", "water", "level", "levels", "groundwater", "in", "at", "for", "of",
                    "and", "tell", "me", "about", "show", "data", "status", "situation", "condition",
                    "kya", "hai", "me", "mein", "ka", "ki", "ke", "pani", "jal", "batao", "bataiye", "kitna",
                    "how", "much", "depth", "deep", "meter", "mbgl", "explore", "details", "give", "report"
                }

                candidates = []
                # Check 3-word, 2-word, 1-word combinations
                for n in (3, 2, 1):
                    for i in range(len(raw_words) - n + 1):
                        ngram = " ".join(raw_words[i:i+n]).strip()
                        if len(ngram) >= 3 and ngram.lower() not in common_stops:
                            candidates.append(ngram)

                for cand in candidates:
                    loc_doc = active_db.india_locations.find_one({
                        "$or": [
                            {"location_name_lower": cand.lower()},
                            {"location_name_local": cand},
                            {"location_code": cand.upper()},
                            {"pincode": cand}
                        ]
                    })
                    if loc_doc:
                        ltype = loc_doc.get("location_type", "city")
                        st_name = loc_doc.get("state_name")
                        dt_name = loc_doc.get("district_name")
                        sub_name = loc_doc.get("subdistrict_name")
                        canonical_name = loc_doc.get("location_name", cand)

                        if ltype in ("state", "union_territory"):
                            level = LocationLevel.STATE
                        elif ltype == "district":
                            level = LocationLevel.DISTRICT
                        elif ltype in ("city", "town"):
                            level = LocationLevel.CITY
                        else:
                            level = LocationLevel.AREA

                        return LocationEntity(
                            level=level,
                            country="India",
                            state=st_name,
                            district=dt_name,
                            city=canonical_name if level == LocationLevel.CITY else (dt_name or canonical_name),
                            area=canonical_name if level == LocationLevel.AREA else None,
                            raw_matched=cand,
                            disambiguation_note=f"Verified via Official LGD / Census Master Database ({ltype.replace('_', ' ').title()})"
                        )
        except Exception as e:
            pass

        # Step 6: Specific unknown location inquiry
        loc_question_pattern = re.search(
            r'\b(?:groundwater\s+(?:status|level|condition|situation)\s+(?:of|in|for|at))\s+([a-zA-Z\s]{3,30})\b',
            q_lower
        )
        if loc_question_pattern:
            candidate = loc_question_pattern.group(1).strip()
            stop_words = {"india", "aquifer", "recharge", "wells", "district", "city", "state", "the", "my", "village", "town"}
            if candidate not in stop_words and len(candidate) > 2:
                return LocationEntity(
                    level=LocationLevel.UNKNOWN,
                    country="India",
                    raw_matched=candidate,
                )

        # Hindi pattern: e.g. "अटलांटिस में भूजल की स्थिति"
        hindi_loc_match = re.search(r'([^\s]+)\s+(?:में|का|के|की)\s+(?:भूजल|जलस्तर|पानी)', query)
        if hindi_loc_match:
            candidate = hindi_loc_match.group(1).strip()
            hindi_stopwords = {"भारत", "देश", "राज्य", "शहर", "यहाँ", "वहाँ", "अपने", "क्या", "सरल"}
            if candidate not in hindi_stopwords and len(candidate) > 1:
                return LocationEntity(
                    level=LocationLevel.UNKNOWN,
                    country="India",
                    raw_matched=candidate,
                )

        return None

    def get_location_metrics(self, entity: LocationEntity, db: Any = None) -> LocationMetrics:
        """
        Query MongoDB for location-specific groundwater records.
        Aggregates hydrogeological metrics and handles fallback hierarchically.
        """
        # Resolve MongoDB database connection if not provided
        if db is None:
            try:
                db = get_db()
            except Exception:
                db = None

        # Level 1: National Level
        if entity.level == LocationLevel.NATIONAL:
            nat_dict = NATIONAL_SUMMARY.model_dump()
            return LocationMetrics(
                entity=entity,
                has_data=True,
                station_count=NATIONAL_SUMMARY.total_assessment_units,
                avg_stage_of_extraction=NATIONAL_SUMMARY.national_stage_of_extraction_pct,
                national_metric=nat_dict,
                dominant_category="SAFE",
                provenance="Central Ground Water Board (CGWB) Dynamic Assessment of India 2024",
            )

        # Level 2: Unknown Location
        if entity.level == LocationLevel.UNKNOWN:
            return LocationMetrics(
                entity=entity,
                has_data=False,
                parent_fallback_used=False,
                parent_fallback_message=f"No verified CGWB hydrogeological or observation well records exist for '{entity.raw_matched.title()}'.",
            )

        # Fetch records from MongoDB
        matching_stations: List[Dict[str, Any]] = []

        if db is not None:
            try:
                query: Dict[str, Any] = {}
                if entity.area:
                    area_pattern = rf"\b{re.escape(entity.area)}\b"
                    query["$or"] = [
                        {"area": {"$regex": area_pattern, "$options": "i"}},
                        {"station_name": {"$regex": area_pattern, "$options": "i"}},
                        {"village": {"$regex": f"^{re.escape(entity.area)}$", "$options": "i"}},
                        {"block": {"$regex": f"^{re.escape(entity.area)}$", "$options": "i"}},
                    ]
                elif entity.city:
                    query["$or"] = [
                        {"city": {"$regex": f"^{re.escape(entity.city)}$", "$options": "i"}},
                        {"district": {"$regex": f"^{re.escape(entity.city)}$", "$options": "i"}},
                        {"area": {"$regex": re.escape(entity.city), "$options": "i"}},
                    ]
                elif entity.district:
                    query["$or"] = [
                        {"district": {"$regex": f"^{re.escape(entity.district)}$", "$options": "i"}},
                        {"city": {"$regex": f"^{re.escape(entity.district)}$", "$options": "i"}},
                    ]
                elif entity.state:
                    query["state"] = {"$regex": f"^{re.escape(entity.state)}$", "$options": "i"}

                cursor = db.groundwater_data.find(query).sort("year", -1)
                matching_stations = list(cursor)

                # If no records found, try triggering dynamic acquisition
                if not matching_stations and (entity.city or entity.district or entity.state):
                    try:
                        from app.services.groundwater_data_acquisition_service import groundwater_acquisition_service
                        # Check catalog and import if available
                        target_state = entity.state
                        target_loc = entity.city or entity.district
                        for meta in groundwater_acquisition_service.catalog:
                            if (target_state and meta.get("state") and meta["state"].lower() == target_state.lower()) or meta.get("scope") == "major_cities":
                                s_ok, rpath, _ = groundwater_acquisition_service.download_dataset(meta, db)
                                if s_ok:
                                    recs = groundwater_acquisition_service.parse_and_normalize_csv(rpath, meta)
                                    groundwater_acquisition_service.import_records_to_mongodb(recs, meta, db)
                        # Re-run query
                        cursor = db.groundwater_data.find(query).sort("year", -1)
                        matching_stations = list(cursor)
                    except Exception as acq_err:
                        logger.warning(f"Dynamic acquisition attempt notice: {acq_err}")

            except Exception as e:
                print(f"[LocationService] MongoDB query notice: {e}")
                matching_stations = []

        # Local seed fallback if MongoDB query returned empty
        if not matching_stations:
            if entity.area:
                area_clean = entity.area.lower()
                matching_stations = [
                    s for s in SEED_STATIONS
                    if area_clean in s.get("area", "").lower() or area_clean in s.get("station_name", "").lower()
                ]
            elif entity.city:
                city_clean = entity.city.lower()
                matching_stations = [
                    s for s in SEED_STATIONS
                    if s.get("city", "").lower() == city_clean or s.get("district", "").lower() == city_clean
                ]
            elif entity.district:
                dist_clean = entity.district.lower()
                matching_stations = [
                    s for s in SEED_STATIONS
                    if s.get("district", "").lower() == dist_clean or s.get("city", "").lower() == dist_clean
                ]
            elif entity.state:
                st_clean = entity.state.lower()
                matching_stations = [
                    s for s in SEED_STATIONS
                    if s.get("state", "").lower() == st_clean
                ]

        # Handle Area Fallback to Parent City/District if direct Area has 0 stations
        parent_fallback_used = False
        parent_msg = None
        if entity.level == LocationLevel.AREA and len(matching_stations) == 0:
            parent_fallback_used = True
            parent_loc_str = entity.district or entity.city or entity.state or "district"
            parent_msg = (
                f"Direct CGWB hydrograph well telemetry is not currently established directly inside the village/ward '{entity.area}'. "
                f"Displaying verified groundwater assessment from the parent {parent_loc_str} administrative cluster in {entity.state}."
            )
            # Query parent district or city
            if db is not None and (entity.district or entity.city):
                p_query = {
                    "$or": [
                        {"district": {"$regex": f"^{re.escape(entity.district or entity.city)}$", "$options": "i"}},
                        {"city": {"$regex": f"^{re.escape(entity.district or entity.city)}$", "$options": "i"}},
                    ]
                }
                matching_stations = list(db.groundwater_data.find(p_query).sort("year", -1))

            if not matching_stations and entity.city:
                c_clean = entity.city.lower()
                matching_stations = [
                    s for s in SEED_STATIONS
                    if s.get("city", "").lower() == c_clean or s.get("district", "").lower() == c_clean
                ]

        # Retrieve State Metric if state is identified
        state_dict = None
        if entity.state:
            sm = next((s for s in STATE_METRICS if s.state.lower() == entity.state.lower()), None)
            if sm:
                state_dict = sm.model_dump()

        if not matching_stations:
            if state_dict:
                return LocationMetrics(
                    entity=entity,
                    has_data=True,
                    station_count=state_dict.get("safe_units", 0) + state_dict.get("over_exploited_units", 0),
                    avg_stage_of_extraction=state_dict.get("stage_of_extraction_pct"),
                    dominant_category=state_dict.get("dominant_category", "SAFE"),
                    state_metric=state_dict,
                    provenance="Central Ground Water Board (CGWB) State Assessment 2024",
                )
            return LocationMetrics(
                entity=entity,
                has_data=False,
                parent_fallback_used=parent_fallback_used,
                parent_fallback_message=parent_msg or f"No monitoring station data found for '{entity.raw_matched.title()}'.",
            )

        # Deduplicate stations by station_code taking the latest year
        station_map: Dict[str, Dict[str, Any]] = {}
        for s in matching_stations:
            code = s.get("station_code") or s.get("station_id") or s.get("station_name")
            if code not in station_map or s.get("year", 0) > station_map[code].get("year", 0):
                station_map[code] = s
        latest_stations = list(station_map.values())

        st_count = len(latest_stations)
        pre_levels = [s["pre_monsoon_mbgl"] for s in latest_stations if "pre_monsoon_mbgl" in s and s["pre_monsoon_mbgl"] is not None]
        post_levels = [s["post_monsoon_mbgl"] for s in latest_stations if "post_monsoon_mbgl" in s and s["post_monsoon_mbgl"] is not None]
        fluctuations = [s["fluctuation_mbgl"] for s in latest_stations if "fluctuation_mbgl" in s and s["fluctuation_mbgl"] is not None]
        extraction_stages = [s["stage_of_extraction_pct"] for s in latest_stations if "stage_of_extraction_pct" in s and s["stage_of_extraction_pct"] is not None]

        # HAM and resource metrics
        recharges = [s["recharge_ham"] for s in latest_stations if "recharge_ham" in s and s["recharge_ham"] is not None]
        extractions = [s["extraction_ham"] for s in latest_stations if "extraction_ham" in s and s["extraction_ham"] is not None]
        extractables = [s["annual_extractable_ham"] for s in latest_stations if "annual_extractable_ham" in s and s["annual_extractable_ham"] is not None]

        avg_pre = round(sum(pre_levels) / len(pre_levels), 2) if pre_levels else None
        avg_post = round(sum(post_levels) / len(post_levels), 2) if post_levels else None
        avg_fluc = round(sum(fluctuations) / len(fluctuations), 2) if fluctuations else None
        avg_stage = round(sum(extraction_stages) / len(extraction_stages), 2) if extraction_stages else None

        tot_recharge = round(sum(recharges), 2) if recharges else None
        tot_extraction = round(sum(extractions), 2) if extractions else None
        tot_extractable = round(sum(extractables), 2) if extractables else None

        cat_dist: Dict[str, int] = {}
        for s in latest_stations:
            cat = s.get("category", "UNKNOWN")
            cat_dist[cat] = cat_dist.get(cat, 0) + 1

        dom_cat = max(cat_dist.items(), key=lambda x: x[1])[0] if cat_dist else "SAFE"
        lead_station = latest_stations[0] if latest_stations else {}

        return LocationMetrics(
            entity=entity,
            has_data=True,
            station_count=st_count,
            avg_pre_monsoon=avg_pre,
            avg_post_monsoon=avg_post,
            avg_fluctuation=avg_fluc,
            avg_stage_of_extraction=avg_stage,
            recharge_ham=tot_recharge,
            extraction_ham=tot_extraction,
            annual_extractable_ham=tot_extractable,
            reporting_year=lead_station.get("year", 2024),
            category_distribution=cat_dist,
            dominant_category=dom_cat,
            stations=latest_stations,
            state_metric=state_dict,
            provenance=lead_station.get("data_source") or "Central Ground Water Board (CGWB) & IN-GRES National Telemetry Network",
            source_url=lead_station.get("source_url"),
            source_document=lead_station.get("source_document"),
            parent_fallback_used=parent_fallback_used,
            parent_fallback_message=parent_msg,
        )

    def format_location_response(self, metrics: LocationMetrics, language: str = "en") -> str:
        """Synthesize a highly informative, location-specific, grounded Markdown response."""
        entity = metrics.entity
        lang = language

        # 1. Unknown / No Data Case
        if not metrics.has_data:
            if lang in SUPPORTED_INDIAN_LANGUAGES and lang != "en":
                msg = LABELS["unknown_location"].get(lang, LABELS["unknown_location"]["en"])
                return f"### {entity.raw_matched.title()}\n\n**'{entity.raw_matched.title()}'** {msg}"
            return (
                f"### Groundwater Intelligence: '{entity.raw_matched.title()}'\n\n"
                f"No verified hydrogeological records or CGWB monitoring stations were found for **'{entity.raw_matched.title()}'** in the official IN-GRES database.\n\n"
                f"> **System Notice:** Please verify the location spelling or query by the parent district (e.g. *Indore*, *Bhopal*, *Jaipur*) or state (e.g. *Madhya Pradesh*, *Rajasthan*)."
            )

        # 2. National Level
        if entity.level == LocationLevel.NATIONAL and metrics.national_metric:
            if lang in SUPPORTED_INDIAN_LANGUAGES:
                return format_national_response(metrics.national_metric, lang)
            nat = metrics.national_metric
            return (
                "### National Groundwater Assessment of India (CGWB 2024)\n\n"
                "According to the official Central Ground Water Board (CGWB) and Ministry of Jal Shakti National Assessment:\n\n"
                f"* **Total Annual Groundwater Recharge:** **{nat.get('total_annual_recharge_bcm')} BCM**\n"
                f"* **Annual Extractable Resource:** **{nat.get('annual_extractable_resource_bcm')} BCM**\n"
                f"* **Total Annual Groundwater Extraction:** **{nat.get('total_extraction_bcm')} BCM**\n"
                f"* **National Stage of Ground Water Extraction:** **{nat.get('national_stage_of_extraction_pct')}%** (Category: **Safe**)\n\n"
                "#### Categorization across 7,098 Assessment Units:\n"
                f"* **Safe:** {nat.get('safe_pct')}%\n"
                f"* **Semi-Critical:** {nat.get('semi_critical_pct')}%\n"
                f"* **Critical:** {nat.get('critical_pct')}%\n"
                f"* **Over-Exploited:** {nat.get('over_exploited_pct')}%\n"
                f"* **Saline:** {nat.get('saline_pct')}%\n\n"
                "> **Source:** Dynamic Ground Water Resources Assessment of India (2024), GEC-2015 methodology."
            )

        # 3. State Level
        if entity.level == LocationLevel.STATE and metrics.state_metric:
            sm = metrics.state_metric
            total_units = (
                sm.get("safe_units", 0) + sm.get("semi_critical_units", 0) +
                sm.get("critical_units", 0) + sm.get("over_exploited_units", 0) + sm.get("saline_units", 0)
            )
            st_name = entity.state or sm.get("state", "State")
            if lang in SUPPORTED_INDIAN_LANGUAGES:
                return format_state_response(sm, st_name, total_units, lang)
            return (
                f"### Groundwater Assessment of {st_name} (CGWB 2024)\n\n"
                f"According to the Central Ground Water Board (CGWB) & IN-GRES National Assessment, the hydrogeological status of **{st_name}** is as follows:\n\n"
                f"* **Annual Groundwater Recharge:** **{sm.get('total_recharge_bcm')} BCM**\n"
                f"* **Total Annual Extraction:** **{sm.get('total_extraction_bcm')} BCM**\n"
                f"* **Stage of Ground Water Extraction:** **{sm.get('stage_of_extraction_pct')}%** (Category: **{sm.get('dominant_category', 'SAFE').title()}**)\n\n"
                f"#### Assessment Units Breakdown (Total: {total_units} units evaluated):\n"
                f"* **Safe:** {sm.get('safe_units')} units\n"
                f"* **Semi-Critical:** {sm.get('semi_critical_units')} units\n"
                f"* **Critical:** {sm.get('critical_units')} units\n"
                f"* **Over-Exploited:** {sm.get('over_exploited_units')} units\n"
                f"* **Saline:** {sm.get('saline_units')} units\n\n"
                f"**Regional Vulnerability:** Western districts located on the Malwa Plateau (notably Indore and Ujjain) experience localized stress and over-exploitation due to intensive tube-well irrigation.\n\n"
                f"> **Verified Source:** CGWB Dynamic Ground Water Resources Assessment of India (2024)."
            )

        # 4. City, District, or Area Specific Response
        loc_title_raw = entity.area if entity.level == LocationLevel.AREA and not metrics.parent_fallback_used else (entity.city or entity.district)
        loc_title_local = HINDI_CITY_NAMES.get(loc_title_raw, loc_title_raw) if lang == "hi" else loc_title_raw

        if lang in SUPPORTED_INDIAN_LANGUAGES and lang != "en":
            # Multilingual Localized Format (mr, gu, bn, te, ta, kn, pa, hi)
            st_bullets = []
            for s in metrics.stations[:5]:
                st_name = s.get("station_name", "Monitoring Station")
                st_code = s.get("station_code") or s.get("station_id", "")
                pre = s.get("pre_monsoon_mbgl")
                post = s.get("post_monsoon_mbgl")
                fluc = s.get("fluctuation_mbgl")
                soe = s.get("stage_of_extraction_pct", "N/A")
                cat_raw = s.get("category", "N/A")
                cat_localized = get_category_name(cat_raw, lang)
                basin = s.get("basin", "River Basin")
                recharge = s.get("recharge_ham") or s.get("recharge_mcm")
                extraction = s.get("extraction_ham") or s.get("extraction_mcm")

                pre_lbl = get_label("pre_monsoon", lang).replace(":", "")
                post_lbl = get_label("post_monsoon", lang).replace(":", "")
                fluc_lbl = get_label("fluctuation", lang).replace(":", "")
                soe_lbl = get_label("stage_of_extraction", lang).replace(":", "")
                cat_lbl = get_label("classification", lang).replace(":", "")
                recharge_lbl = get_label("annual_recharge", lang).replace(":", "")
                extraction_lbl = get_label("annual_extraction", lang).replace(":", "")

                if pre is not None:
                    st_bullets.append(
                        f"* **{st_name}** (`{st_code}` | {basin}):\n"
                        f"  - {pre_lbl}: **{pre} mbgl** | {post_lbl}: **{post or 'N/A'} mbgl** ({fluc_lbl}: **{fluc or 'N/A'} mbgl**)\n"
                        f"  - {soe_lbl}: **{soe}%** | {cat_lbl}: **{cat_localized}**"
                    )
                else:
                    unit_str = "ham" if s.get("recharge_ham") else "mcm"
                    st_bullets.append(
                        f"* **{st_name}** (`{st_code}`):\n"
                        f"  - {soe_lbl}: **{soe}%** | {cat_lbl}: **{cat_localized}**\n"
                        f"  - {recharge_lbl}: **{recharge or 'N/A'}** {unit_str} | {extraction_lbl}: **{extraction or 'N/A'}** {unit_str}"
                    )

            stations_str = "\n".join(st_bullets)
            cat_summary = ", ".join([f"{count} {get_category_name(cat, lang)}" for cat, count in metrics.category_distribution.items()])

            fallback_note = f"\n> {metrics.parent_fallback_message}\n" if metrics.parent_fallback_used else ""
            disambiguation = f"\n> {entity.disambiguation_note}\n" if entity.disambiguation_note else ""
            source_link = f" [{metrics.source_document or 'Dataset'}]({metrics.source_url})" if metrics.source_url else ""

            soe_lbl = get_label("stage_of_extraction", lang)
            cat_lbl = get_label("classification", lang)
            dom_cat_localized = get_category_name(metrics.dominant_category, lang)

            obs_lines = [
                f"* **{soe_lbl}** **{metrics.avg_stage_of_extraction}%**",
                f"* **{cat_lbl}** **{dom_cat_localized}** ({cat_summary})",
            ]

            if metrics.avg_pre_monsoon is not None:
                mbgl_u = get_label("mbgl_unit", lang)
                pre_lbl = get_label("pre_monsoon", lang)
                post_lbl = get_label("post_monsoon", lang)
                fluc_lbl = get_label("fluctuation", lang)
                obs_lines.insert(0, f"* **{pre_lbl}** **{metrics.avg_pre_monsoon} {mbgl_u}**")
                obs_lines.insert(1, f"* **{post_lbl}** **{metrics.avg_post_monsoon or 'N/A'} mbgl**")
                obs_lines.insert(2, f"* **{fluc_lbl}** **{metrics.avg_fluctuation or 'N/A'} mbgl**")

            if metrics.recharge_ham is not None:
                rec_lbl = get_label("annual_recharge", lang)
                ext_lbl = get_label("annual_extraction", lang)
                obs_lines.append(f"* **{rec_lbl}** **{metrics.recharge_ham} ham**")
                obs_lines.append(f"* **{ext_lbl}** **{metrics.extraction_ham or 'N/A'} ham**")

            obs_str = "\n".join(obs_lines)

            title_gw = get_label("title_gw_status", lang)
            key_m_lbl = get_label("key_metrics", lang)
            act_st_lbl = get_label("active_stations", lang)
            ver_src_lbl = get_label("verified_source", lang)

            subtitles = {
                "mr": f"केंद्रीय भूजल मंडळ (CGWB) आणि IN-GRES च्या अधिकृत आकडेवारीनुसार ({metrics.reporting_year}) **{loc_title_local}** चा अहवाल:",
                "gu": f"કેન્દ્રીય ભૂગર્ભ જળ બોર્ડ (CGWB) અને IN-GRES ના સત્તાવાર આંકડા ({metrics.reporting_year}) અનુસાર **{loc_title_local}** નો અહેવાલ:",
                "bn": f"সেন্ট্রাল গ্রাউন্ড ওয়াটার বোর্ড (CGWB) এবং IN-GRES-এর সরকারি তথ্য ({metrics.reporting_year}) অনুসারে **{loc_title_local}**-এর বিবরণ:",
                "te": f"సెంట్రల్ గ్రౌండ్ వాటర్ బోర్డ్ (CGWB) మరియు IN-GRES అధికారిక రికార్డుల ప్రకారం ({metrics.reporting_year}) **{loc_title_local}** వివరాలు:",
                "ta": f"மத்திய நிலத்தடி நீர் வாரியம் (CGWB) மற்றும் IN-GRES அதிகாரப்பூர்வ தரவுகளின்படி ({metrics.reporting_year}) **{loc_title_local}** அறிக்கை:",
                "kn": f"ಕೇಂದ್ರ ಅಂತರ್ಜಲ ಮಂಡಳಿ (CGWB) ಮತ್ತು IN-GRES ಅಧಿಕೃತ ದಾಖಲೆಗಳ ಪ್ರಕಾರ ({metrics.reporting_year}) **{loc_title_local}** ವಿವರಗಳು:",
                "pa": f"ਕੇਂਦਰੀ ਧਰਤੀ ਹੇਠਲਾ ਪਾਣੀ ਬੋਰਡ (CGWB) ਅਤੇ IN-GRES ਦੇ ਸਰਕਾਰੀ ਅੰਕੜਿਆਂ ਅਨੁਸਾਰ ({metrics.reporting_year}) **{loc_title_local}** ਦਾ ਵੇਰਵਾ:",
                "hi": f"केंद्रीय भूजल बोर्ड (CGWB) और IN-GRES के नवीनतम आधिकारिक आंकड़ों ({metrics.reporting_year}) के अनुसार **{loc_title_local}** का विवरण:",
            }
            subtitle = subtitles.get(lang, subtitles["hi"])

            parent_str = f"({entity.district}, {entity.state})" if entity.district and entity.district != loc_title_raw else f"({entity.state})" if entity.state else ""

            return (
                f"### {loc_title_local} {title_gw} {parent_str}\n\n"
                f"{subtitle}\n\n"
                f"{disambiguation}"
                f"{fallback_note}"
                f"#### {key_m_lbl}\n"
                f"{obs_str}\n\n"
                f"#### {act_st_lbl}\n"
                f"{stations_str}\n\n"
                f"> **{ver_src_lbl}** {metrics.provenance}{source_link}."
            )

        # English Default Format
        parent_info_en = f"{entity.district}, {entity.state}" if entity.district != entity.city else f"{entity.state}"
        st_bullets_en = []
        for s in metrics.stations[:5]:
            st_name = s.get("station_name", "Monitoring Station")
            st_code = s.get("station_code") or s.get("station_id", "")
            pre = s.get("pre_monsoon_mbgl")
            post = s.get("post_monsoon_mbgl")
            fluc = s.get("fluctuation_mbgl")
            soe = s.get("stage_of_extraction_pct", "N/A")
            cat = s.get("category", "N/A")
            basin = s.get("basin", "India River Basin")
            recharge = s.get("recharge_ham") or s.get("recharge_mcm")
            extraction = s.get("extraction_ham") or s.get("extraction_mcm")
            
            if pre is not None:
                st_bullets_en.append(
                    f"* **{st_name}** (`{st_code}` | {basin}):\n"
                    f"  - Pre-Monsoon Depth: **{pre} mbgl** | Post-Monsoon Depth: **{post or 'N/A'} mbgl** (Rise: **{fluc or 'N/A'} mbgl**)\n"
                    f"  - Extraction Stage: **{soe}%** | Classification: **{cat}**"
                )
            else:
                unit_str = "ham (हेक्टेयर-मीटर)" if s.get("recharge_ham") else "mcm"
                st_bullets_en.append(
                    f"* **{st_name}** (`{st_code}` | Assessment Unit):\n"
                    f"  - Stage of GW Extraction: **{soe}%** | Classification: **{cat}**\n"
                    f"  - Annual Recharge: **{recharge or 'N/A'}** {unit_str} | Annual Extraction: **{extraction or 'N/A'}** {unit_str}"
                )

        stations_str_en = "\n".join(st_bullets_en)
        cat_summary_en = ", ".join([f"{count} {cat}" for cat, count in metrics.category_distribution.items()])
        fallback_note_en = f"\n> **Area Coverage Note:** {metrics.parent_fallback_message}\n" if metrics.parent_fallback_used else ""
        disambiguation_en = f"\n> {entity.disambiguation_note}\n" if entity.disambiguation_note else ""
        source_link = f" [{metrics.source_document or 'Dataset'}]({metrics.source_url})" if metrics.source_url else ""

        obs_lines_en = [
            f"* **Stage of Ground Water Extraction:** **{metrics.avg_stage_of_extraction}%**",
            f"* **Hydrogeological Classification:** **{metrics.dominant_category}** ({cat_summary_en})",
        ]

        if metrics.avg_pre_monsoon is not None:
            obs_lines_en.insert(0, f"* **Pre-Monsoon Water Table Depth:** **{metrics.avg_pre_monsoon} mbgl** (meters below ground level)")
            obs_lines_en.insert(1, f"* **Post-Monsoon Water Table Depth:** **{metrics.avg_post_monsoon or 'N/A'} mbgl**")
            obs_lines_en.insert(2, f"* **Seasonal Monsoon Water Level Rise:** **{metrics.avg_fluctuation or 'N/A'} mbgl**")

        if metrics.recharge_ham is not None:
            obs_lines_en.append(f"* **Total Annual Groundwater Recharge:** **{metrics.recharge_ham} ham** (Hectare-meters)")
            obs_lines_en.append(f"* **Total Annual Groundwater Extraction:** **{metrics.extraction_ham or 'N/A'} ham**")

        obs_str_en = "\n".join(obs_lines_en)

        return (
            f"### Groundwater Status of {loc_title_raw} ({parent_info_en})\n\n"
            f"According to the official Central Ground Water Board (CGWB) and IN-GRES National Telemetry Network ({metrics.reporting_year}):\n\n"
            f"{disambiguation_en}"
            f"{fallback_note_en}"
            f"#### Key Hydrogeological Observations & Metrics:\n"
            f"{obs_str_en}\n\n"
            f"#### Active CGWB Assessment Units & Monitoring Stations:\n"
            f"{stations_str_en}\n\n"
            f"> **Verified Source:** {metrics.provenance}{source_link}. Reporting Year: {metrics.reporting_year}."
        )

location_service = LocationService()
