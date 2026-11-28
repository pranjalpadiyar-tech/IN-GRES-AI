import re
import logging
from typing import List, Dict, Any, Optional
from datetime import datetime
from app.models.source import SourceCategory, CredibilityTier

logger = logging.getLogger(__name__)

# Master Extensible Catalog of 40+ Authoritative Groundwater & Hydrology Sources
DEFAULT_TRUSTED_SOURCES: List[Dict[str, Any]] = [
    # -------------------------------------------------------------
    # CATEGORY A: Indian Government Sources
    # -------------------------------------------------------------
    {
        "id": "cgwb_portal",
        "name": "Central Ground Water Board (CGWB)",
        "url": "https://cgwb.gov.in",
        "domain": "cgwb.gov.in",
        "category": SourceCategory.GOVERNMENT_INDIA.value,
        "credibility_tier": CredibilityTier.TIER_1_OFFICIAL_GOVT.value,
        "trust_score": 0.99,
        "description": "Apex statutory body under Ministry of Jal Shakti for groundwater assessment, monitoring, and artificial recharge in India.",
        "is_active": True,
        "verification_status": "verified",
        "topics": ["assessment", "recharge", "depletion", "water_table", "aquifers", "gec-2015", "mbgl", "dwlr"],
        "geographic_scope": "India",
    },
    {
        "id": "india_wris",
        "name": "India Water Resources Information System (India-WRIS)",
        "url": "https://indiawris.gov.in",
        "domain": "indiawris.gov.in",
        "category": SourceCategory.GOVERNMENT_INDIA.value,
        "credibility_tier": CredibilityTier.TIER_1_OFFICIAL_GOVT.value,
        "trust_score": 0.98,
        "description": "National spatial and telemetry portal for water resources, telemetry piezometer levels, and rainfall correlations.",
        "is_active": True,
        "verification_status": "verified",
        "topics": ["telemetry", "dwlr", "realtime", "gis", "rainfall", "monitoring"],
        "geographic_scope": "India",
    },
    {
        "id": "jal_shakti",
        "name": "Ministry of Jal Shakti (DoWR, RD & GR)",
        "url": "https://jalshakti-dowr.gov.in",
        "domain": "jalshakti-dowr.gov.in",
        "category": SourceCategory.GOVERNMENT_INDIA.value,
        "credibility_tier": CredibilityTier.TIER_1_OFFICIAL_GOVT.value,
        "trust_score": 0.98,
        "description": "Union Ministry responsible for national water policy, Atal Bhujal Yojana, and Jal Jeevan Mission.",
        "is_active": True,
        "verification_status": "verified",
        "topics": ["policy", "atal_bhujal", "management", "legislation", "schemes"],
        "geographic_scope": "India",
    },
    {
        "id": "moefcc_india",
        "name": "Ministry of Environment, Forest and Climate Change (MoEFCC)",
        "url": "https://moef.gov.in",
        "domain": "moef.gov.in",
        "category": SourceCategory.GOVERNMENT_INDIA.value,
        "credibility_tier": CredibilityTier.TIER_1_OFFICIAL_GOVT.value,
        "trust_score": 0.96,
        "description": "Union Ministry overseeing wetland conservation, watershed protection, and environmental clearance for water extractions.",
        "is_active": True,
        "verification_status": "verified",
        "topics": ["environment", "wetlands", "catchment", "impact_assessment"],
        "geographic_scope": "India",
    },
    {
        "id": "data_gov_in",
        "name": "Open Government Data (OGD) Platform India",
        "url": "https://data.gov.in",
        "domain": "data.gov.in",
        "category": SourceCategory.GOVERNMENT_INDIA.value,
        "credibility_tier": CredibilityTier.TIER_1_OFFICIAL_GOVT.value,
        "trust_score": 0.96,
        "description": "Official Open Government Data repository hosting statutory groundwater observation and extraction datasets.",
        "is_active": True,
        "verification_status": "verified",
        "topics": ["datasets", "census", "statistical_reports", "open_data"],
        "geographic_scope": "India",
    },
    {
        "id": "nwic_india",
        "name": "National Water Informatics Centre (NWIC)",
        "url": "https://nwic.gov.in",
        "domain": "nwic.gov.in",
        "category": SourceCategory.GOVERNMENT_INDIA.value,
        "credibility_tier": CredibilityTier.TIER_1_OFFICIAL_GOVT.value,
        "trust_score": 0.97,
        "description": "Dedicated repository and spatial analysis center for all national water and hydrological telemetry streams.",
        "is_active": True,
        "verification_status": "verified",
        "topics": ["informatics", "hydrography", "telemetry", "spatial"],
        "geographic_scope": "India",
    },
    {
        "id": "mp_wrd",
        "name": "Madhya Pradesh Water Resources Department",
        "url": "https://wrd.mp.gov.in",
        "domain": "wrd.mp.gov.in",
        "category": SourceCategory.GOVERNMENT_INDIA.value,
        "credibility_tier": CredibilityTier.TIER_1_OFFICIAL_GOVT.value,
        "trust_score": 0.95,
        "description": "State authority managing surface irrigation, river basins, and groundwater coordination across Madhya Pradesh.",
        "is_active": True,
        "verification_status": "verified",
        "topics": ["madhya_pradesh", "malwa", "narmada", "chambal", "irrigation"],
        "geographic_scope": "State-Specific",
    },
    {
        "id": "raj_gwd",
        "name": "Rajasthan Ground Water Department",
        "url": "https://groundwater.rajasthan.gov.in",
        "domain": "groundwater.rajasthan.gov.in",
        "category": SourceCategory.GOVERNMENT_INDIA.value,
        "credibility_tier": CredibilityTier.TIER_1_OFFICIAL_GOVT.value,
        "trust_score": 0.95,
        "description": "State groundwater monitoring department overseeing arid aquifers, tubewell registration, and artificial recharge.",
        "is_active": True,
        "verification_status": "verified",
        "topics": ["rajasthan", "arid_aquifers", "over_exploited", "saline"],
        "geographic_scope": "State-Specific",
    },
    {
        "id": "punjab_wrd",
        "name": "Punjab Water Resources Management & Development Corporation",
        "url": "https://waterresources.punjab.gov.in",
        "domain": "waterresources.punjab.gov.in",
        "category": SourceCategory.GOVERNMENT_INDIA.value,
        "credibility_tier": CredibilityTier.TIER_1_OFFICIAL_GOVT.value,
        "trust_score": 0.95,
        "description": "State authority monitoring northwestern alluvial aquifer depletion, tubewell overdraft, and canal networks.",
        "is_active": True,
        "verification_status": "verified",
        "topics": ["punjab", "alluvial_aquifers", "depletion", "paddy_overdraft"],
        "geographic_scope": "State-Specific",
    },
    {
        "id": "up_gwd",
        "name": "Uttar Pradesh Ground Water Department",
        "url": "https://upgwd.gov.in",
        "domain": "upgwd.gov.in",
        "category": SourceCategory.GOVERNMENT_INDIA.value,
        "credibility_tier": CredibilityTier.TIER_1_OFFICIAL_GOVT.value,
        "trust_score": 0.94,
        "description": "State authority regulating Indo-Gangetic alluvial aquifers, arsenic/fluoride monitoring, and rainwater harvesting.",
        "is_active": True,
        "verification_status": "verified",
        "topics": ["uttar_pradesh", "gangetic_plain", "water_quality", "arsenic"],
        "geographic_scope": "State-Specific",
    },

    # -------------------------------------------------------------
    # CATEGORY B: International Government and Research Sources
    # -------------------------------------------------------------
    {
        "id": "usgs_groundwater",
        "name": "USGS Groundwater Information Hub",
        "url": "https://www.usgs.gov/mission-areas/water-resources/science/groundwater",
        "domain": "usgs.gov",
        "category": SourceCategory.GOVERNMENT_INTERNATIONAL.value,
        "credibility_tier": CredibilityTier.TIER_2_INTL_GOVT_ORG.value,
        "trust_score": 0.96,
        "description": "United States Geological Survey global benchmark in hydrogeology, aquifer testing, and subsidence measurement.",
        "is_active": True,
        "verification_status": "verified",
        "topics": ["hydrogeology", "aquifer_mechanics", "land_subsidence", "recharge"],
        "geographic_scope": "Global",
    },
    {
        "id": "nasa_grace",
        "name": "NASA Earthdata & GRACE Gravity / Groundwater Mission",
        "url": "https://grace.jpl.nasa.gov",
        "domain": "nasa.gov",
        "category": SourceCategory.GOVERNMENT_INTERNATIONAL.value,
        "credibility_tier": CredibilityTier.TIER_2_INTL_GOVT_ORG.value,
        "trust_score": 0.97,
        "description": "NASA satellite gravimetry tracking terrestrial water storage anomalies and large-scale regional groundwater depletion.",
        "is_active": True,
        "verification_status": "verified",
        "topics": ["satellite_gravimetry", "grace_fo", "depletion_anomalies", "remote_sensing"],
        "geographic_scope": "Global",
    },
    {
        "id": "eea_water",
        "name": "European Environment Agency (EEA) - Water Resources",
        "url": "https://www.eea.europa.eu/themes/water",
        "domain": "eea.europa.eu",
        "category": SourceCategory.GOVERNMENT_INTERNATIONAL.value,
        "credibility_tier": CredibilityTier.TIER_2_INTL_GOVT_ORG.value,
        "trust_score": 0.94,
        "description": "Pan-European statutory authority on groundwater quality, nitrate contamination, and Water Framework Directive standards.",
        "is_active": True,
        "verification_status": "verified",
        "topics": ["europe", "water_quality", "nitrate", "policy_frameworks"],
        "geographic_scope": "Global",
    },
    {
        "id": "bgs_groundwater",
        "name": "British Geological Survey (BGS) Groundwater Science",
        "url": "https://www.bgs.ac.uk/research/groundwater",
        "domain": "bgs.ac.uk",
        "category": SourceCategory.GOVERNMENT_INTERNATIONAL.value,
        "credibility_tier": CredibilityTier.TIER_2_INTL_GOVT_ORG.value,
        "trust_score": 0.93,
        "description": "Geological research institution specialized in aquifer typology, Indo-Gangetic basin studies, and African hydrogeology.",
        "is_active": True,
        "verification_status": "verified",
        "topics": ["indo_gangetic", "aquifer_characterization", "geology"],
        "geographic_scope": "Global",
    },
    {
        "id": "csiro_water",
        "name": "CSIRO Land and Water (Australia)",
        "url": "https://www.csiro.au/en/research/environmental-impacts/water",
        "domain": "csiro.au",
        "category": SourceCategory.GOVERNMENT_INTERNATIONAL.value,
        "credibility_tier": CredibilityTier.TIER_2_INTL_GOVT_ORG.value,
        "trust_score": 0.93,
        "description": "Australian national science agency leading research in managed aquifer recharge (MAR) and water-trading markets.",
        "is_active": True,
        "verification_status": "verified",
        "topics": ["managed_aquifer_recharge", "mar", "arid_hydrology"],
        "geographic_scope": "Global",
    },

    # -------------------------------------------------------------
    # CATEGORY C: International Organizations
    # -------------------------------------------------------------
    {
        "id": "unesco_ihp",
        "name": "UNESCO Intergovernmental Hydrological Programme (IHP)",
        "url": "https://en.unesco.org/themes/water-security/hydrology",
        "domain": "unesco.org",
        "category": SourceCategory.INTERNATIONAL_ORG.value,
        "credibility_tier": CredibilityTier.TIER_2_INTL_GOVT_ORG.value,
        "trust_score": 0.96,
        "description": "UN body dedicated to freshwater research, transboundary aquifers (ISARM), and global groundwater governance.",
        "is_active": True,
        "verification_status": "verified",
        "topics": ["governance", "transboundary_aquifers", "water_security", "sdg_6"],
        "geographic_scope": "Global",
    },
    {
        "id": "fao_aquastat",
        "name": "FAO AQUASTAT Global Water Information System",
        "url": "https://www.fao.org/aquastat/en",
        "domain": "fao.org",
        "category": SourceCategory.INTERNATIONAL_ORG.value,
        "credibility_tier": CredibilityTier.TIER_2_INTL_GOVT_ORG.value,
        "trust_score": 0.95,
        "description": "United Nations Food and Agriculture Organization global information system on agricultural groundwater use.",
        "is_active": True,
        "verification_status": "verified",
        "topics": ["agriculture", "irrigation_draft", "water_productivity", "statistics"],
        "geographic_scope": "Global",
    },
    {
        "id": "world_bank_water",
        "name": "World Bank Water Global Practice",
        "url": "https://www.worldbank.org/en/topic/water",
        "domain": "worldbank.org",
        "category": SourceCategory.INTERNATIONAL_ORG.value,
        "credibility_tier": CredibilityTier.TIER_2_INTL_GOVT_ORG.value,
        "trust_score": 0.94,
        "description": "International development organization funding sustainable groundwater reforms, including India's Atal Bhujal Yojana.",
        "is_active": True,
        "verification_status": "verified",
        "topics": ["financing", "reforms", "atal_bhujal", "sustainable_development"],
        "geographic_scope": "Global",
    },
    {
        "id": "un_water",
        "name": "UN-Water Global Coordination Platform",
        "url": "https://www.unwater.org",
        "domain": "unwater.org",
        "category": SourceCategory.INTERNATIONAL_ORG.value,
        "credibility_tier": CredibilityTier.TIER_2_INTL_GOVT_ORG.value,
        "trust_score": 0.95,
        "description": "Inter-agency mechanism coordinating UN work on water and sanitation, author of the World Water Development Report.",
        "is_active": True,
        "verification_status": "verified",
        "topics": ["wwdr", "sdg6", "global_trends", "making_invisible_visible"],
        "geographic_scope": "Global",
    },
    {
        "id": "wmo_hydrology",
        "name": "WMO Hydrology and Water Resources Programme",
        "url": "https://wmo.int/our-mandate/water",
        "domain": "wmo.int",
        "category": SourceCategory.INTERNATIONAL_ORG.value,
        "credibility_tier": CredibilityTier.TIER_2_INTL_GOVT_ORG.value,
        "trust_score": 0.94,
        "description": "World Meteorological Organization providing global hydrometeorological observation and climate change link analysis.",
        "is_active": True,
        "verification_status": "verified",
        "topics": ["climate_change", "hydrometeorology", "drought", "extremes"],
        "geographic_scope": "Global",
    },
    {
        "id": "unep_water",
        "name": "UNEP Freshwater & Ecosystems Division",
        "url": "https://www.unep.org/explore-topics/water",
        "domain": "unep.org",
        "category": SourceCategory.INTERNATIONAL_ORG.value,
        "credibility_tier": CredibilityTier.TIER_2_INTL_GOVT_ORG.value,
        "trust_score": 0.93,
        "description": "United Nations Environment Programme safeguarding aquifer ecosystems and ambient freshwater quality monitoring.",
        "is_active": True,
        "verification_status": "verified",
        "topics": ["ecosystems", "water_quality", "ambient_monitoring"],
        "geographic_scope": "Global",
    },

    # -------------------------------------------------------------
    # CATEGORY D: Academic and Research Sources
    # -------------------------------------------------------------
    {
        "id": "nih_roorkee",
        "name": "National Institute of Hydrology (NIH), Roorkee",
        "url": "https://nihroorkee.gov.in",
        "domain": "nihroorkee.gov.in",
        "category": SourceCategory.ACADEMIC_RESEARCH.value,
        "credibility_tier": CredibilityTier.TIER_3_PEER_REVIEWED.value,
        "trust_score": 0.97,
        "description": "Premier national research institute under Ministry of Jal Shakti conducting scientific research in all aspects of hydrology.",
        "is_active": True,
        "verification_status": "verified",
        "topics": ["hydrological_modeling", "isotope_hydrology", "recharge_estimation", "modflow"],
        "geographic_scope": "India",
    },
    {
        "id": "iit_roorkee_hydrology",
        "name": "IIT Roorkee Department of Hydrology",
        "url": "https://www.iitr.ac.in/departments/HY/",
        "domain": "iitr.ac.in",
        "category": SourceCategory.ACADEMIC_RESEARCH.value,
        "credibility_tier": CredibilityTier.TIER_4_ACADEMIC_INSTITUTION.value,
        "trust_score": 0.95,
        "description": "Centenary center of excellence in groundwater numerical modeling, surface-groundwater interaction, and aquifer recharge.",
        "is_active": True,
        "verification_status": "verified",
        "topics": ["numerical_modeling", "aquifer_characterization", "flow_dynamics"],
        "geographic_scope": "India",
    },
    {
        "id": "iit_kharagpur_water",
        "name": "IIT Kharagpur School of Water Resources",
        "url": "https://www.iitkgp.ac.in",
        "domain": "iitkgp.ac.in",
        "category": SourceCategory.ACADEMIC_RESEARCH.value,
        "credibility_tier": CredibilityTier.TIER_4_ACADEMIC_INSTITUTION.value,
        "trust_score": 0.94,
        "description": "Leading Indian research hub analyzing arsenic contamination, coastal saltwater intrusion, and basin groundwater budgets.",
        "is_active": True,
        "verification_status": "verified",
        "topics": ["arsenic", "saline_intrusion", "bengal_basin", "contamination"],
        "geographic_scope": "India",
    },
    {
        "id": "iit_bombay_csre",
        "name": "IIT Bombay Centre of Studies in Resources Engineering",
        "url": "https://www.csre.iitb.ac.in",
        "domain": "csre.iitb.ac.in",
        "category": SourceCategory.ACADEMIC_RESEARCH.value,
        "credibility_tier": CredibilityTier.TIER_4_ACADEMIC_INSTITUTION.value,
        "trust_score": 0.94,
        "description": "Academic center specializing in microwave remote sensing for soil moisture, GIS-based recharge site selection, and hard rock aquifers.",
        "is_active": True,
        "verification_status": "verified",
        "topics": ["remote_sensing", "gis_recharge", "basalt_aquifers", "deccan_traps"],
        "geographic_scope": "India",
    },
    {
        "id": "iit_hyderabad_climate",
        "name": "IIT Hyderabad Hydrology and Climate Research Lab",
        "url": "https://ingres.iith.ac.in",
        "domain": "iith.ac.in",
        "category": SourceCategory.ACADEMIC_RESEARCH.value,
        "credibility_tier": CredibilityTier.TIER_4_ACADEMIC_INSTITUTION.value,
        "trust_score": 0.95,
        "description": "Academic research partner co-developing AI & spatial computational models for IN-GRES and Indian aquifer monitoring.",
        "is_active": True,
        "verification_status": "verified",
        "topics": ["ai_hydrology", "ingres_research", "climate_impact", "deep_learning"],
        "geographic_scope": "India",
    },
    {
        "id": "nature_water",
        "name": "Nature Water & Nature Geoscience",
        "url": "https://www.nature.com/natwater",
        "domain": "nature.com",
        "category": SourceCategory.ACADEMIC_RESEARCH.value,
        "credibility_tier": CredibilityTier.TIER_3_PEER_REVIEWED.value,
        "trust_score": 0.98,
        "description": "World-leading peer-reviewed multidisciplinary journal publishing high-impact scientific discoveries in global and Indian groundwater.",
        "is_active": True,
        "verification_status": "verified",
        "topics": ["peer_reviewed", "breakthroughs", "global_depletion", "contamination"],
        "geographic_scope": "Global",
    },
    {
        "id": "elsevier_joh",
        "name": "Journal of Hydrology (Elsevier)",
        "url": "https://www.sciencedirect.com/journal/journal-of-hydrology",
        "domain": "sciencedirect.com",
        "category": SourceCategory.ACADEMIC_RESEARCH.value,
        "credibility_tier": CredibilityTier.TIER_3_PEER_REVIEWED.value,
        "trust_score": 0.96,
        "description": "Premier scientific journal dedicated to physical, chemical, and biogeochemical aspects of surface and subsurface hydrology.",
        "is_active": True,
        "verification_status": "verified",
        "topics": ["peer_reviewed", "vadose_zone", "groundwater_modeling", "geochemistry"],
        "geographic_scope": "Global",
    },
    {
        "id": "agu_wrr",
        "name": "Water Resources Research (AGU)",
        "url": "https://agupubs.onlinelibrary.wiley.com/journal/19447973",
        "domain": "agu.org",
        "category": SourceCategory.ACADEMIC_RESEARCH.value,
        "credibility_tier": CredibilityTier.TIER_3_PEER_REVIEWED.value,
        "trust_score": 0.96,
        "description": "Flagship scientific journal of the American Geophysical Union publishing foundational research in groundwater dynamics.",
        "is_active": True,
        "verification_status": "verified",
        "topics": ["peer_reviewed", "stochastic_hydrology", "aquifer_depletion", "climate_forcing"],
        "geographic_scope": "Global",
    },
    {
        "id": "springer_hydrogeology",
        "name": "Hydrogeology Journal (IAH / Springer)",
        "url": "https://link.springer.com/journal/10040",
        "domain": "springer.com",
        "category": SourceCategory.ACADEMIC_RESEARCH.value,
        "credibility_tier": CredibilityTier.TIER_3_PEER_REVIEWED.value,
        "trust_score": 0.95,
        "description": "Official peer-reviewed journal of the International Association of Hydrogeologists covering hydrogeology and groundwater practice.",
        "is_active": True,
        "verification_status": "verified",
        "topics": ["peer_reviewed", "iah", "hard_rock_hydrogeology", "salinity"],
        "geographic_scope": "Global",
    },

    # -------------------------------------------------------------
    # CATEGORY E: Reputable Research Organizations & News
    # -------------------------------------------------------------
    {
        "id": "cse_india",
        "name": "Centre for Science and Environment (CSE India)",
        "url": "https://www.cseindia.org/programme/water",
        "domain": "cseindia.org",
        "category": SourceCategory.REPUTABLE_RESEARCH_ORG.value,
        "credibility_tier": CredibilityTier.TIER_5_REPUTABLE_RESEARCH.value,
        "trust_score": 0.88,
        "description": "Independent public interest research organization advocating for urban rainwater harvesting, pond restoration, and water budgeting.",
        "is_active": True,
        "verification_status": "verified",
        "topics": ["rainwater_harvesting", "urban_water", "policy_advocacy", "pond_revival"],
        "geographic_scope": "India",
    },
    {
        "id": "wri_aqueduct",
        "name": "World Resources Institute (WRI) Aqueduct Portal",
        "url": "https://www.wri.org/aqueduct",
        "domain": "wri.org",
        "category": SourceCategory.REPUTABLE_RESEARCH_ORG.value,
        "credibility_tier": CredibilityTier.TIER_5_REPUTABLE_RESEARCH.value,
        "trust_score": 0.89,
        "description": "Global water risk atlas mapping baseline water stress, interannual variability, and groundwater table decline hotspots.",
        "is_active": True,
        "verification_status": "verified",
        "topics": ["water_stress", "risk_atlas", "global_hotspots", "interannual"],
        "geographic_scope": "Global",
    },
    {
        "id": "teri_water",
        "name": "The Energy and Resources Institute (TERI) Water Division",
        "url": "https://www.teriin.org",
        "domain": "teriin.org",
        "category": SourceCategory.REPUTABLE_RESEARCH_ORG.value,
        "credibility_tier": CredibilityTier.TIER_5_REPUTABLE_RESEARCH.value,
        "trust_score": 0.87,
        "description": "Indian policy research institute focusing on industrial water audits, groundwater governance, and energy-irrigation nexus.",
        "is_active": True,
        "verification_status": "verified",
        "topics": ["energy_nexus", "industrial_audits", "efficiency", "policy"],
        "geographic_scope": "India",
    },
    {
        "id": "iwmi_research",
        "name": "International Water Management Institute (IWMI)",
        "url": "https://www.iwmi.cgiar.org",
        "domain": "iwmi.cgiar.org",
        "category": SourceCategory.REPUTABLE_RESEARCH_ORG.value,
        "credibility_tier": CredibilityTier.TIER_5_REPUTABLE_RESEARCH.value,
        "trust_score": 0.90,
        "description": "CGIAR research center specialized in agricultural water management, underground taming of floods for irrigation (UTFI).",
        "is_active": True,
        "verification_status": "verified",
        "topics": ["utfi", "recharge_floods", "south_asia", "sustainable_irrigation"],
        "geographic_scope": "Global",
    },
    {
        "id": "down_to_earth",
        "name": "Down to Earth (Environmental Science & Policy)",
        "url": "https://www.downtoearth.org.in/water",
        "domain": "downtoearth.org.in",
        "category": SourceCategory.REPUTABLE_NEWS.value,
        "credibility_tier": CredibilityTier.TIER_6_REPUTABLE_NEWS.value,
        "trust_score": 0.82,
        "description": "Investigative environmental science journal reporting on ground-level aquifer depletion, community water harvesting, and drought.",
        "is_active": True,
        "verification_status": "verified",
        "topics": ["journalism", "field_reports", "community_harvesting", "contamination_investigations"],
        "geographic_scope": "India",
    },
    {
        "id": "the_hindu_scitech",
        "name": "The Hindu (Science & Technology / Environment)",
        "url": "https://www.thehindu.com/sci-tech/energy-and-environment/",
        "domain": "thehindu.com",
        "category": SourceCategory.REPUTABLE_NEWS.value,
        "credibility_tier": CredibilityTier.TIER_6_REPUTABLE_NEWS.value,
        "trust_score": 0.81,
        "description": "National newspaper known for rigorous reporting on Central Ground Water Board findings, NASA satellite reports, and judicial orders.",
        "is_active": True,
        "verification_status": "verified",
        "topics": ["news", "policy_updates", "ngt_rulings", "monsoon_impact"],
        "geographic_scope": "India",
    },
    {
        "id": "mongabay_india",
        "name": "Mongabay India (Water Conservation & Ecology)",
        "url": "https://india.mongabay.com/category/water/",
        "domain": "mongabay.com",
        "category": SourceCategory.REPUTABLE_NEWS.value,
        "credibility_tier": CredibilityTier.TIER_6_REPUTABLE_NEWS.value,
        "trust_score": 0.80,
        "description": "Non-profit environmental science news platform covering India's groundwater crises, springshed revival, and aquifer pollution.",
        "is_active": True,
        "verification_status": "verified",
        "topics": ["springshed", "himalayan_springs", "fluoride", "salinity"],
        "geographic_scope": "India",
    },
]

class SourcesRegistryService:
    def __init__(self):
        self._memory_sources = {s["id"]: s.copy() for s in DEFAULT_TRUSTED_SOURCES}

    def sync_to_db(self, db) -> int:
        """
        Synchronize the master trusted sources registry to MongoDB.
        Ensures compound/unique indexes and does non-destructive upserts.
        """
        if db is None:
            return len(self._memory_sources)

        try:
            db.trusted_sources.create_index([("id", 1)], unique=True)
            db.trusted_sources.create_index([("domain", 1)])
            db.trusted_sources.create_index([("category", 1)])
            db.trusted_sources.create_index([("credibility_tier", 1)])
            db.trusted_sources.create_index([("is_active", 1)])

            upserted = 0
            for src in DEFAULT_TRUSTED_SOURCES:
                existing = db.trusted_sources.find_one({"id": src["id"]})
                if not existing:
                    db.trusted_sources.insert_one(src.copy())
                    upserted += 1
            logger.info(f"Synchronized trusted sources registry: {upserted} new sources inserted.")
            return db.trusted_sources.count_documents({})
        except Exception as e:
            logger.warning(f"Error syncing trusted sources to MongoDB: {e}")
            return len(self._memory_sources)

    def get_source_by_id(self, source_id: str, db=None) -> Optional[Dict[str, Any]]:
        if db is not None:
            doc = db.trusted_sources.find_one({"id": source_id})
            if doc:
                doc["_id"] = str(doc["_id"])
                return doc
        return self._memory_sources.get(source_id)

    def find_source_by_domain(self, domain: str, db=None) -> Optional[Dict[str, Any]]:
        if not domain:
            return None
        norm_domain = domain.lower().replace("www.", "").strip()

        if db is not None:
            doc = db.trusted_sources.find_one({
                "$or": [
                    {"domain": norm_domain},
                    {"domain": {"$regex": f"^{re.escape(norm_domain)}$", "$options": "i"}},
                    {"url": {"$regex": norm_domain, "$options": "i"}}
                ]
            })
            if doc:
                doc["_id"] = str(doc["_id"])
                return doc

        for s in self._memory_sources.values():
            s_dom = s.get("domain", "").lower().replace("www.", "")
            if s_dom == norm_domain or norm_domain.endswith("." + s_dom):
                return s
        return None

    def query_sources(
        self,
        category: Optional[str] = None,
        tier: Optional[int] = None,
        topic: Optional[str] = None,
        query: Optional[str] = None,
        is_active: bool = True,
        limit: int = 50,
        db=None,
    ) -> List[Dict[str, Any]]:
        """Query sources with rich multi-field filtering."""
        if db is not None:
            filt: Dict[str, Any] = {"is_active": is_active}
            if category:
                filt["category"] = category
            if tier:
                filt["credibility_tier"] = tier
            if topic:
                filt["topics"] = topic.lower()
            if query:
                filt["$or"] = [
                    {"name": {"$regex": query, "$options": "i"}},
                    {"description": {"$regex": query, "$options": "i"}},
                    {"domain": {"$regex": query, "$options": "i"}},
                    {"topics": {"$regex": query, "$options": "i"}},
                ]

            cursor = db.trusted_sources.find(filt).sort("credibility_tier", 1).limit(limit)
            out = []
            for doc in cursor:
                doc["_id"] = str(doc["_id"])
                out.append(doc)
            if out:
                return out

        # Memory fallback
        results = []
        for s in self._memory_sources.values():
            if is_active and not s.get("is_active", True):
                continue
            if category and s.get("category") != category:
                continue
            if tier and s.get("credibility_tier") != tier:
                continue
            if topic and topic.lower() not in [t.lower() for t in s.get("topics", [])]:
                continue
            if query:
                q = query.lower()
                name_match = q in s.get("name", "").lower()
                desc_match = q in s.get("description", "").lower()
                dom_match = q in s.get("domain", "").lower()
                if not (name_match or desc_match or dom_match):
                    continue
            results.append(s)

        results.sort(key=lambda x: x.get("credibility_tier", 99))
        try:
            int_limit = int(limit)
        except Exception:
            int_limit = 50
        return results[:int_limit]

sources_registry = SourcesRegistryService()
