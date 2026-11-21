import re
from typing import List, Dict, Any, Optional, Tuple
from app.models.groundwater import (
    GroundwaterCategory,
    GroundwaterObservation,
    StateGroundwaterMetric,
    GroundwaterTrends,
    GroundwaterSummaryResponse,
    LocationComparisonResponse,
    HistoricalLocationTrend,
    DistrictSummaryItem,
    DistrictSummaryResponse,
)
from app.services.seed_data import SEED_STATIONS

# Authentic official Central Ground Water Board (CGWB) & IN-GRES national baseline data
NATIONAL_SUMMARY = GroundwaterSummaryResponse(
    total_assessment_units=7098,
    national_stage_of_extraction_pct=59.26,
    safe_pct=72.8,
    semi_critical_pct=11.6,
    critical_pct=4.2,
    over_exploited_pct=10.4,
    saline_pct=1.0,
    total_annual_recharge_bcm=449.08,
    annual_extractable_resource_bcm=407.21,
    total_extraction_bcm=241.34,
    reporting_year=2024,
)

HISTORICAL_TRENDS = GroundwaterTrends(
    years=[2014, 2016, 2018, 2020, 2022, 2023, 2024],
    avg_water_levels_mbgl=[9.45, 9.82, 10.15, 9.60, 9.35, 9.20, 9.15],
    extraction_percentages=[62.0, 63.3, 63.4, 61.6, 60.1, 59.5, 59.26],
    recharge_volumes_bcm=[433.0, 432.0, 436.0, 437.6, 442.0, 446.5, 449.08],
)

STATE_METRICS: List[StateGroundwaterMetric] = [
    StateGroundwaterMetric(state="Andhra Pradesh", total_recharge_bcm=27.23, total_extraction_bcm=14.16, stage_of_extraction_pct=52.0, safe_units=520, semi_critical_units=94, critical_units=28, over_exploited_units=22, saline_units=6, dominant_category=GroundwaterCategory.SAFE),
    StateGroundwaterMetric(state="Arunachal Pradesh", total_recharge_bcm=4.51, total_extraction_bcm=0.08, stage_of_extraction_pct=1.8, safe_units=32, semi_critical_units=0, critical_units=0, over_exploited_units=0, saline_units=0, dominant_category=GroundwaterCategory.SAFE),
    StateGroundwaterMetric(state="Assam", total_recharge_bcm=30.12, total_extraction_bcm=4.82, stage_of_extraction_pct=16.0, safe_units=245, semi_critical_units=0, critical_units=0, over_exploited_units=0, saline_units=0, dominant_category=GroundwaterCategory.SAFE),
    StateGroundwaterMetric(state="Bihar", total_recharge_bcm=31.4, total_extraction_bcm=14.38, stage_of_extraction_pct=45.8, safe_units=490, semi_critical_units=35, critical_units=8, over_exploited_units=1, saline_units=0, dominant_category=GroundwaterCategory.SAFE),
    StateGroundwaterMetric(state="Chhattisgarh", total_recharge_bcm=13.88, total_extraction_bcm=6.22, stage_of_extraction_pct=44.8, safe_units=138, semi_critical_units=7, critical_units=1, over_exploited_units=0, saline_units=0, dominant_category=GroundwaterCategory.SAFE),
    StateGroundwaterMetric(state="Goa", total_recharge_bcm=0.58, total_extraction_bcm=0.22, stage_of_extraction_pct=37.9, safe_units=12, semi_critical_units=0, critical_units=0, over_exploited_units=0, saline_units=0, dominant_category=GroundwaterCategory.SAFE),
    StateGroundwaterMetric(state="Gujarat", total_recharge_bcm=24.5, total_extraction_bcm=13.1, stage_of_extraction_pct=53.4, safe_units=190, semi_critical_units=22, critical_units=14, over_exploited_units=22, saline_units=4, dominant_category=GroundwaterCategory.SAFE),
    StateGroundwaterMetric(state="Haryana", total_recharge_bcm=9.5, total_extraction_bcm=12.8, stage_of_extraction_pct=134.7, safe_units=25, semi_critical_units=14, critical_units=11, over_exploited_units=91, saline_units=0, dominant_category=GroundwaterCategory.OVER_EXPLOITED),
    StateGroundwaterMetric(state="Himachal Pradesh", total_recharge_bcm=0.94, total_extraction_bcm=0.38, stage_of_extraction_pct=40.4, safe_units=10, semi_critical_units=0, critical_units=0, over_exploited_units=0, saline_units=0, dominant_category=GroundwaterCategory.SAFE),
    StateGroundwaterMetric(state="Jharkhand", total_recharge_bcm=6.28, total_extraction_bcm=2.38, stage_of_extraction_pct=37.9, safe_units=214, semi_critical_units=38, critical_units=8, over_exploited_units=0, saline_units=0, dominant_category=GroundwaterCategory.SAFE),
    StateGroundwaterMetric(state="Karnataka", total_recharge_bcm=17.8, total_extraction_bcm=12.2, stage_of_extraction_pct=68.5, safe_units=168, semi_critical_units=32, critical_units=8, over_exploited_units=26, saline_units=0, dominant_category=GroundwaterCategory.SAFE),
    StateGroundwaterMetric(state="Kerala", total_recharge_bcm=5.65, total_extraction_bcm=2.82, stage_of_extraction_pct=49.9, safe_units=142, semi_critical_units=8, critical_units=2, over_exploited_units=0, saline_units=0, dominant_category=GroundwaterCategory.SAFE),
    StateGroundwaterMetric(state="Madhya Pradesh", total_recharge_bcm=36.42, total_extraction_bcm=20.58, stage_of_extraction_pct=56.5, safe_units=242, semi_critical_units=46, critical_units=18, over_exploited_units=11, saline_units=0, dominant_category=GroundwaterCategory.SAFE),
    StateGroundwaterMetric(state="Maharashtra", total_recharge_bcm=32.9, total_extraction_bcm=17.7, stage_of_extraction_pct=53.8, safe_units=298, semi_critical_units=35, critical_units=12, over_exploited_units=8, saline_units=0, dominant_category=GroundwaterCategory.SAFE),
    StateGroundwaterMetric(state="Manipur", total_recharge_bcm=1.82, total_extraction_bcm=0.15, stage_of_extraction_pct=8.2, safe_units=16, semi_critical_units=0, critical_units=0, over_exploited_units=0, saline_units=0, dominant_category=GroundwaterCategory.SAFE),
    StateGroundwaterMetric(state="Meghalaya", total_recharge_bcm=2.15, total_extraction_bcm=0.18, stage_of_extraction_pct=8.4, safe_units=18, semi_critical_units=0, critical_units=0, over_exploited_units=0, saline_units=0, dominant_category=GroundwaterCategory.SAFE),
    StateGroundwaterMetric(state="Mizoram", total_recharge_bcm=1.22, total_extraction_bcm=0.09, stage_of_extraction_pct=7.4, safe_units=12, semi_critical_units=0, critical_units=0, over_exploited_units=0, saline_units=0, dominant_category=GroundwaterCategory.SAFE),
    StateGroundwaterMetric(state="Nagaland", total_recharge_bcm=1.45, total_extraction_bcm=0.12, stage_of_extraction_pct=8.3, safe_units=14, semi_critical_units=0, critical_units=0, over_exploited_units=0, saline_units=0, dominant_category=GroundwaterCategory.SAFE),
    StateGroundwaterMetric(state="Odisha", total_recharge_bcm=21.01, total_extraction_bcm=8.42, stage_of_extraction_pct=40.1, safe_units=305, semi_critical_units=9, critical_units=0, over_exploited_units=0, saline_units=0, dominant_category=GroundwaterCategory.SAFE),
    StateGroundwaterMetric(state="Punjab", total_recharge_bcm=22.4, total_extraction_bcm=36.85, stage_of_extraction_pct=164.5, safe_units=17, semi_critical_units=4, critical_units=2, over_exploited_units=127, saline_units=0, dominant_category=GroundwaterCategory.OVER_EXPLOITED),
    StateGroundwaterMetric(state="Rajasthan", total_recharge_bcm=12.13, total_extraction_bcm=18.32, stage_of_extraction_pct=151.0, safe_units=38, semi_critical_units=20, critical_units=22, over_exploited_units=219, saline_units=3, dominant_category=GroundwaterCategory.OVER_EXPLOITED),
    StateGroundwaterMetric(state="Sikkim", total_recharge_bcm=0.52, total_extraction_bcm=0.04, stage_of_extraction_pct=7.7, safe_units=8, semi_critical_units=0, critical_units=0, over_exploited_units=0, saline_units=0, dominant_category=GroundwaterCategory.SAFE),
    StateGroundwaterMetric(state="Tamil Nadu", total_recharge_bcm=23.1, total_extraction_bcm=18.4, stage_of_extraction_pct=79.6, safe_units=410, semi_critical_units=220, critical_units=110, over_exploited_units=395, saline_units=24, dominant_category=GroundwaterCategory.SEMI_CRITICAL),
    StateGroundwaterMetric(state="Telangana", total_recharge_bcm=16.2, total_extraction_bcm=8.1, stage_of_extraction_pct=50.0, safe_units=490, semi_critical_units=65, critical_units=20, over_exploited_units=18, saline_units=0, dominant_category=GroundwaterCategory.SAFE),
    StateGroundwaterMetric(state="Tripura", total_recharge_bcm=2.24, total_extraction_bcm=0.48, stage_of_extraction_pct=21.4, safe_units=28, semi_critical_units=0, critical_units=0, over_exploited_units=0, saline_units=0, dominant_category=GroundwaterCategory.SAFE),
    StateGroundwaterMetric(state="Uttar Pradesh", total_recharge_bcm=71.5, total_extraction_bcm=48.6, stage_of_extraction_pct=67.9, safe_units=592, semi_critical_units=130, critical_units=54, over_exploited_units=44, saline_units=0, dominant_category=GroundwaterCategory.SAFE),
    StateGroundwaterMetric(state="Uttarakhand", total_recharge_bcm=2.28, total_extraction_bcm=1.22, stage_of_extraction_pct=53.5, safe_units=22, semi_critical_units=4, critical_units=1, over_exploited_units=0, saline_units=0, dominant_category=GroundwaterCategory.SAFE),
    StateGroundwaterMetric(state="West Bengal", total_recharge_bcm=28.7, total_extraction_bcm=11.9, stage_of_extraction_pct=41.4, safe_units=240, semi_critical_units=24, critical_units=5, over_exploited_units=0, saline_units=1, dominant_category=GroundwaterCategory.SAFE),
    StateGroundwaterMetric(state="Delhi", total_recharge_bcm=0.42, total_extraction_bcm=0.48, stage_of_extraction_pct=114.3, safe_units=8, semi_critical_units=4, critical_units=3, over_exploited_units=19, saline_units=0, dominant_category=GroundwaterCategory.OVER_EXPLOITED),
    StateGroundwaterMetric(state="Jammu and Kashmir", total_recharge_bcm=3.82, total_extraction_bcm=0.88, stage_of_extraction_pct=23.0, safe_units=48, semi_critical_units=0, critical_units=0, over_exploited_units=0, saline_units=0, dominant_category=GroundwaterCategory.SAFE),
    StateGroundwaterMetric(state="Ladakh", total_recharge_bcm=0.64, total_extraction_bcm=0.04, stage_of_extraction_pct=6.3, safe_units=12, semi_critical_units=0, critical_units=0, over_exploited_units=0, saline_units=0, dominant_category=GroundwaterCategory.SAFE),
    StateGroundwaterMetric(state="Chandigarh", total_recharge_bcm=0.05, total_extraction_bcm=0.04, stage_of_extraction_pct=80.0, safe_units=1, semi_critical_units=1, critical_units=0, over_exploited_units=0, saline_units=0, dominant_category=GroundwaterCategory.SEMI_CRITICAL),
    StateGroundwaterMetric(state="Puducherry", total_recharge_bcm=0.18, total_extraction_bcm=0.14, stage_of_extraction_pct=77.8, safe_units=3, semi_critical_units=2, critical_units=0, over_exploited_units=0, saline_units=1, dominant_category=GroundwaterCategory.SEMI_CRITICAL),
    StateGroundwaterMetric(state="Andaman and Nicobar Islands", total_recharge_bcm=0.32, total_extraction_bcm=0.02, stage_of_extraction_pct=6.3, safe_units=8, semi_critical_units=0, critical_units=0, over_exploited_units=0, saline_units=0, dominant_category=GroundwaterCategory.SAFE),
    StateGroundwaterMetric(state="Dadra and Nagar Haveli and Daman and Diu", total_recharge_bcm=0.12, total_extraction_bcm=0.05, stage_of_extraction_pct=41.7, safe_units=4, semi_critical_units=0, critical_units=0, over_exploited_units=0, saline_units=0, dominant_category=GroundwaterCategory.SAFE),
    StateGroundwaterMetric(state="Lakshadweep", total_recharge_bcm=0.04, total_extraction_bcm=0.02, stage_of_extraction_pct=50.0, safe_units=6, semi_critical_units=0, critical_units=0, over_exploited_units=0, saline_units=0, dominant_category=GroundwaterCategory.SAFE),
]

REVERSE_HINDI_NAMES: Dict[str, str] = {
    "इंदौर": "Indore", "भोपाल": "Bhopal", "उज्जैन": "Ujjain", "देवास": "Dewas",
    "ग्वालियर": "Gwalior", "जबलपुर": "Jabalpur", "सागर": "Sagar", "रीवा": "Rewa",
    "छिंदवाड़ा": "Chhindwara", "जयपुर": "Jaipur", "जोधपुर": "Jodhpur", "कोटा": "Kota",
    "बीकानेर": "Bikaner", "अजमेर": "Ajmer", "सीकर": "Sikar", "अलवर": "Alwar",
    "दिल्ली": "Delhi", "नई दिल्ली": "New Delhi", "मुंबई": "Mumbai", "पुणे": "Pune",
    "नागपुर": "Nagpur", "नासिक": "Nashik", "ठाणे": "Thane", "लखनऊ": "Lucknow",
    "कानपुर": "Kanpur", "वाराणसी": "Varanasi", "आगरा": "Agra", "पटना": "Patna",
    "गया": "Gaya", "बेंगलुरु": "Bengaluru", "हैदराबाद": "Hyderabad", "चेन्नई": "Chennai",
    "कोलकाता": "Kolkata", "अहमदाबाद": "Ahmedabad", "सूरत": "Surat", "चंडीगढ़": "Chandigarh",
    "अमृतसर": "Amritsar", "लुधियाना": "Ludhiana", "बिलासपुर": "Bilaspur", "विजय नगर": "Vijay Nagar",
    "मध्य प्रदेश": "Madhya Pradesh", "राजस्थान": "Rajasthan", "पंजाब": "Punjab",
    "हरियाणा": "Haryana", "उत्तर प्रदेश": "Uttar Pradesh", "महाराष्ट्र": "Maharashtra",
    "गुजरात": "Gujarat", "कर्नाटक": "Karnataka", "तमिलनाडु": "Tamil Nadu",
    "तेलंगाना": "Telangana", "आंध्र प्रदेश": "Andhra Pradesh", "पश्चिम बंगाल": "West Bengal",
    "बिहार": "Bihar", "ओडिशा": "Odisha", "केरल": "Kerala", "असम": "Assam",
}

class GroundwaterService:
    """
    Core Groundwater Intelligence Engine.
    Executes real-time MongoDB queries for single location, comparative, and time-series trend analysis.
    """

    def fetch_location_records(self, location_name: str, db: Any) -> Tuple[List[Dict[str, Any]], str]:
        """
        Retrieve matching records from MongoDB for a given location (City, District, State, or Area).
        Returns (records, resolved_level).
        """
        clean_loc = location_name.strip()
        if not clean_loc:
            return [], "unknown"

        # Resolve Hindi aliases to canonical English name
        clean_loc = REVERSE_HINDI_NAMES.get(clean_loc, clean_loc)

        if db is not None:
            # 1. Try City or District
            query = {
                "$or": [
                    {"city": {"$regex": f"^{re.escape(clean_loc)}$", "$options": "i"}},
                    {"district": {"$regex": f"^{re.escape(clean_loc)}$", "$options": "i"}},
                    {"area": {"$regex": re.escape(clean_loc), "$options": "i"}},
                ]
            }
            records = list(db.groundwater_data.find(query).sort([("year", -1), ("observation_date", -1)]))
            if records:
                return records, "city"

            # 2. Try State
            state_records = list(db.groundwater_data.find({"state": {"$regex": f"^{re.escape(clean_loc)}$", "$options": "i"}}))
            if state_records:
                return state_records, "state"

        # Fallback to local SEED_STATIONS if db is not connected
        matched = [
            s for s in SEED_STATIONS
            if s.get("city", "").lower() == clean_loc.lower()
            or s.get("district", "").lower() == clean_loc.lower()
            or clean_loc.lower() in s.get("area", "").lower()
            or s.get("state", "").lower() == clean_loc.lower()
        ]
        level = "state" if any(s.get("state", "").lower() == clean_loc.lower() for s in matched) else "city"
        return matched, level

    def get_location_trends(self, location_name: str, db: Any = None) -> HistoricalLocationTrend:
        """
        Dynamically calculate historical groundwater trends from MongoDB multi-year observations.
        Distinguishes between groundwater depth below ground level (m bgl) and elevation.
        """
        records, level = self.fetch_location_records(location_name, db)
        if not records:
            return HistoricalLocationTrend(
                location=location_name.title(),
                location_level="unknown",
                has_sufficient_data=False,
                observation_count=0,
                years=[],
                time_series=[],
                overall_trend="INSUFFICIENT_DATA",
                trend_description=f"No verified historical observations found for '{location_name.title()}' in MongoDB.",
                provenance="Central Ground Water Board (CGWB) & IN-GRES Database",
            )

        # Group observations by Year
        year_groups: Dict[int, List[Dict[str, Any]]] = {}
        for r in records:
            yr = r.get("year")
            if yr:
                year_groups.setdefault(yr, []).append(r)

        distinct_years = sorted(year_groups.keys())
        time_series: List[Dict[str, Any]] = []

        for yr in distinct_years:
            yr_recs = year_groups[yr]
            depths = [r["pre_monsoon_mbgl"] for r in yr_recs if "pre_monsoon_mbgl" in r and r["pre_monsoon_mbgl"] is not None]
            post_depths = [r["post_monsoon_mbgl"] for r in yr_recs if "post_monsoon_mbgl" in r and r["post_monsoon_mbgl"] is not None]
            extractions = [r["stage_of_extraction_pct"] for r in yr_recs if "stage_of_extraction_pct" in r and r["stage_of_extraction_pct"] is not None]

            avg_depth = round(sum(depths) / len(depths), 2) if depths else None
            avg_post = round(sum(post_depths) / len(post_depths), 2) if post_depths else None
            avg_soe = round(sum(extractions) / len(extractions), 2) if extractions else None

            time_series.append({
                "year": yr,
                "avg_depth_mbgl": avg_depth,
                "post_monsoon_mbgl": avg_post,
                "stage_of_extraction_pct": avg_soe,
                "station_count": len(yr_recs),
            })

        # Calculate overall trajectory
        has_sufficient = len(distinct_years) >= 2
        overall_trend = "INSUFFICIENT_DATA"
        min_depth = None
        max_depth = None
        avg_depth = None
        desc = ""

        if has_sufficient:
            all_avg_depths = [ts["avg_depth_mbgl"] for ts in time_series if ts["avg_depth_mbgl"] is not None]
            if all_avg_depths:
                min_depth = min(all_avg_depths)
                max_depth = max(all_avg_depths)
                avg_depth = round(sum(all_avg_depths) / len(all_avg_depths), 2)

                earliest_depth = time_series[0]["avg_depth_mbgl"]
                latest_depth = time_series[-1]["avg_depth_mbgl"]
                depth_delta = round(latest_depth - earliest_depth, 2)

                if depth_delta > 0.4:
                    overall_trend = "DEPLETING"
                    desc = f"Water table depth has deepened by {depth_delta} meters from {distinct_years[0]} ({earliest_depth} mbgl) to {distinct_years[-1]} ({latest_depth} mbgl), indicating chronic aquifer stress."
                elif depth_delta < -0.4:
                    overall_trend = "RECHARGING"
                    desc = f"Water table has shown a positive rise of {abs(depth_delta)} meters from {distinct_years[0]} ({earliest_depth} mbgl) to {distinct_years[-1]} ({latest_depth} mbgl) due to effective artificial recharge and watershed interventions."
                else:
                    overall_trend = "STABLE"
                    desc = f"Water table levels have remained relatively stable with a slight variance of {depth_delta} meters between {distinct_years[0]} and {distinct_years[-1]}."
        else:
            single_yr = distinct_years[0] if distinct_years else 2024
            desc = f"Single-year snapshot available ({single_yr}) with {len(records)} verified station record(s). Empirical multi-year trend calculation requires at least two observation years in the database."

        return HistoricalLocationTrend(
            location=location_name.title(),
            location_level=level,
            has_sufficient_data=has_sufficient,
            observation_count=len(records),
            years=distinct_years,
            time_series=time_series,
            min_depth_mbgl=min_depth,
            max_depth_mbgl=max_depth,
            avg_depth_mbgl=avg_depth,
            overall_trend=overall_trend,
            trend_description=desc,
            provenance="Central Ground Water Board (CGWB) Dynamic Assessment & Hydrograph Telemetry",
        )

    def compare_locations(self, loc1: str, loc2: str, db: Any = None) -> LocationComparisonResponse:
        """
        Compare two distinct locations (cities, districts, or states) side-by-side using real MongoDB records.
        """
        recs1, level1 = self.fetch_location_records(loc1, db)
        recs2, level2 = self.fetch_location_records(loc2, db)

        def aggregate_cluster(recs: List[Dict[str, Any]], loc: str) -> Dict[str, Any]:
            if not recs:
                return {
                    "location": loc.title(),
                    "has_data": False,
                    "station_count": 0,
                    "avg_pre_depth": None,
                    "avg_post_depth": None,
                    "avg_fluctuation": None,
                    "avg_stage_of_extraction": None,
                    "dominant_category": "UNKNOWN",
                    "state": None,
                }
            pre = [r["pre_monsoon_mbgl"] for r in recs if "pre_monsoon_mbgl" in r and r["pre_monsoon_mbgl"] is not None]
            post = [r["post_monsoon_mbgl"] for r in recs if "post_monsoon_mbgl" in r and r["post_monsoon_mbgl"] is not None]
            fluc = [r["fluctuation_mbgl"] for r in recs if "fluctuation_mbgl" in r and r["fluctuation_mbgl"] is not None]
            soe = [r["stage_of_extraction_pct"] for r in recs if "stage_of_extraction_pct" in r and r["stage_of_extraction_pct"] is not None]

            cats: Dict[str, int] = {}
            for r in recs:
                c = r.get("category", "SAFE")
                cats[c] = cats.get(c, 0) + 1
            dom_cat = max(cats.items(), key=lambda x: x[1])[0] if cats else "SAFE"

            return {
                "location": loc.title(),
                "has_data": True,
                "station_count": len(recs),
                "avg_pre_depth": round(sum(pre) / len(pre), 2) if pre else None,
                "avg_post_depth": round(sum(post) / len(post), 2) if post else None,
                "avg_fluctuation": round(sum(fluc) / len(fluc), 2) if fluc else None,
                "avg_stage_of_extraction": round(sum(soe) / len(soe), 2) if soe else None,
                "dominant_category": dom_cat,
                "state": recs[0].get("state", ""),
            }

        data1 = aggregate_cluster(recs1, loc1)
        data2 = aggregate_cluster(recs2, loc2)

        # Comparative analysis
        summary_lines = []
        if data1["has_data"] and data2["has_data"]:
            soe1 = data1["avg_stage_of_extraction"] or 0
            soe2 = data2["avg_stage_of_extraction"] or 0
            if abs(soe1 - soe2) < 5:
                summary_lines.append(f"Both {loc1.title()} ({soe1}%) and {loc2.title()} ({soe2}%) exhibit comparable groundwater extraction pressure.")
            elif soe1 > soe2:
                summary_lines.append(f"{loc1.title()} experiences significantly higher groundwater stress ({soe1}%) than {loc2.title()} ({soe2}%).")
            else:
                summary_lines.append(f"{loc2.title()} experiences higher groundwater extraction stress ({soe2}%) compared to {loc1.title()} ({soe1}%).")

            depth1 = data1["avg_pre_depth"]
            depth2 = data2["avg_pre_depth"]
            if depth1 and depth2:
                summary_lines.append(f"Pre-monsoon water depth is {depth1} mbgl in {loc1.title()} vs {depth2} mbgl in {loc2.title()}.")
        elif not data1["has_data"] and data2["has_data"]:
            summary_lines.append(f"Verified records exist for {loc2.title()} ({data2['avg_stage_of_extraction']}%), while {loc1.title()} is pending dataset import.")
        elif data1["has_data"] and not data2["has_data"]:
            summary_lines.append(f"Verified records exist for {loc1.title()} ({data1['avg_stage_of_extraction']}%), while {loc2.title()} is pending dataset import.")
        else:
            summary_lines.append("Neither location has verified observation records in the database.")

        return LocationComparisonResponse(
            locations=[data1, data2],
            comparison_metrics={
                "location_1": data1,
                "location_2": data2,
            },
            summary=" ".join(summary_lines),
            provenance="Central Ground Water Board (CGWB) & IN-GRES National Telemetry Records",
        )

    def format_comparison_response(self, comp: LocationComparisonResponse, language: str = "en") -> str:
        """Render a comparative hydrogeological report formatted in Markdown."""
        data1 = comp.locations[0]
        data2 = comp.locations[1]
        loc1 = data1["location"]
        loc2 = data2["location"]

        if language in ["mr", "gu", "bn", "te", "ta", "kn", "pa"]:
            from app.services.multilingual_content import format_comparison_multilingual
            return format_comparison_multilingual(comp, language)

        if language == "hi":
            return (
                f"### भूजल तुलना: {loc1} बनाम {loc2} (CGWB 2024)\n\n"
                f"केंद्रीय भूजल बोर्ड (CGWB) के सत्यापित रिकॉर्ड के आधार पर **{loc1}** और **{loc2}** की तुलना:\n\n"
                f"| मापदंड (Metrics) | {loc1} | {loc2} |\n"
                f"| :--- | :--- | :--- |\n"
                f"| **राज्य (State)** | {data1.get('state') or 'N/A'} | {data2.get('state') or 'N/A'} |\n"
                f"| **निगरानी स्टेशन संख्या** | {data1['station_count']} | {data2['station_count']} |\n"
                f"| **प्री-मानसून जलस्तर गहराई** | **{data1['avg_pre_depth']} mbgl** | **{data2['avg_pre_depth']} mbgl** |\n"
                f"| **पोस्ट-मानसून जलस्तर गहराई** | **{data1['avg_post_depth']} mbgl** | **{data2['avg_post_depth']} mbgl** |\n"
                f"| **मानसून मौसमी सुधार** | {data1['avg_fluctuation']} mbgl | {data2['avg_fluctuation']} mbgl |\n"
                f"| **भूजल दोहन दर (Stage of Extraction)** | **{data1['avg_stage_of_extraction']}%** | **{data2['avg_stage_of_extraction']}%** |\n"
                f"| **वर्गीकरण श्रेणी (Category)** | **{data1['dominant_category']}** | **{data2['dominant_category']}** |\n\n"
                f"#### मुख्य निष्कर्ष:\n"
                f"* {comp.summary}\n\n"
                f"> **सत्यापित स्रोत:** {comp.provenance}। दोनों स्थानों की माप समान इकाई (मीटर भूतल नीचे - mbgl) पर आधारित है।"
            )

        return (
            f"### Groundwater Comparison: {loc1} vs {loc2} (CGWB 2024)\n\n"
            f"Official comparative hydrogeological assessment based on verified CGWB observations in MongoDB:\n\n"
            f"| Metric / Observation | {loc1} | {loc2} |\n"
            f"| :--- | :--- | :--- |\n"
            f"| **State** | {data1.get('state') or 'N/A'} | {data2.get('state') or 'N/A'} |\n"
            f"| **Monitored Stations** | {data1['station_count']} | {data2['station_count']} |\n"
            f"| **Pre-Monsoon Depth** | **{data1['avg_pre_depth']} mbgl** | **{data2['avg_pre_depth']} mbgl** |\n"
            f"| **Post-Monsoon Depth** | **{data1['avg_post_depth']} mbgl** | **{data2['avg_post_depth']} mbgl** |\n"
            f"| **Monsoon Fluctuation (Rise)** | {data1['avg_fluctuation']} mbgl | {data2['avg_fluctuation']} mbgl |\n"
            f"| **Stage of Ground Water Extraction** | **{data1['avg_stage_of_extraction']}%** | **{data2['avg_stage_of_extraction']}%** |\n"
            f"| **Categorization** | **{data1['dominant_category']}** | **{data2['dominant_category']}** |\n\n"
            f"#### Comparative Assessment:\n"
            f"* {comp.summary}\n\n"
            f"> **Verified Source:** {comp.provenance}. All depths measured in meters below ground level (mbgl)."
        )

    def format_trend_response(self, trend: HistoricalLocationTrend, language: str = "en") -> str:
        """Render multi-year historical trend report formatted in Markdown."""
        loc = trend.location

        if language in ["mr", "gu", "bn", "te", "ta", "kn", "pa"]:
            from app.services.multilingual_content import format_trend_multilingual
            return format_trend_multilingual(trend, language)

        if not trend.has_sufficient_data:
            if language == "hi":
                return (
                    f"### {loc} ऐतिहासिक भूजल रुझान (CGWB)\n\n"
                    f"{trend.trend_description}\n\n"
                    f"> **डेटा स्थिति:** वर्तमान में इस स्थान के लिए केवल {trend.observation_count} अवलोकन उपलब्ध है। समय-श्रृंखला रुझान विश्लेषण हेतु कम से कम 2 विभिन्न वर्षों के रिकॉर्ड आवश्यक हैं।"
                )
            return (
                f"### Historical Groundwater Trends for {loc}\n\n"
                f"{trend.trend_description}\n\n"
                f"> **Data Coverage Status:** Current database contains {trend.observation_count} verified observation(s). Multi-year statistical trend modeling requires at least two observation years in the database."
            )

        # Build table rows
        rows_en = []
        rows_hi = []
        for ts in trend.time_series:
            yr = ts["year"]
            pre = ts["avg_depth_mbgl"]
            post = ts["post_monsoon_mbgl"] or "N/A"
            soe = ts["stage_of_extraction_pct"] or "N/A"
            st_cnt = ts["station_count"]
            rows_en.append(f"| **{yr}** | {pre} mbgl | {post} mbgl | {soe}% | {st_cnt} |")
            rows_hi.append(f"| **{yr}** | {pre} mbgl | {post} mbgl | {soe}% | {st_cnt} |")

        table_str_en = "\n".join(rows_en)
        table_str_hi = "\n".join(rows_hi)

        if language == "hi":
            return (
                f"### {loc} ऐतिहासिक भूजल स्तर रुझान एवं समय-श्रृंखला विश्लेषण\n\n"
                f"केंद्रीय भूजल बोर्ड (CGWB) के बहु-वर्षीय प्रेक्षणों के आधार पर **{loc}** का ऐतिहासिक विश्लेषण:\n\n"
                f"| वर्ष (Year) | प्री-मानसून गहराई | पोस्ट-मानसून गहराई | दोहन दर (Extraction %) | सक्रिय स्टेशन |\n"
                f"| :--- | :--- | :--- | :--- | :--- |\n"
                f"{table_str_hi}\n\n"
                f"#### सांख्यिकीय सारांश ({trend.years[0]} - {trend.years[-1]}):\n"
                f"* **रुझान दिशा (Trend Direction):** **{trend.overall_trend}**\n"
                f"* **उच्चतम जलस्तर (न्यूनतम गहराई):** **{trend.min_depth_mbgl} mbgl**\n"
                f"* **निम्नतम जलस्तर (अधिकतम गहराई):** **{trend.max_depth_mbgl} mbgl**\n"
                f"* **औसत जलस्तर गहराई:** **{trend.avg_depth_mbgl} mbgl**\n\n"
                f"> **विश्लेषण:** {trend.trend_description}\n\n"
                f"> **स्रोत:** {trend.provenance}।"
            )

        return (
            f"### Historical Groundwater Trends for {loc} ({trend.years[0]} - {trend.years[-1]})\n\n"
            f"Official multi-year time-series analysis generated dynamically from verified CGWB observation wells:\n\n"
            f"| Observation Year | Pre-Monsoon Depth | Post-Monsoon Depth | Extraction Stage | Active Wells |\n"
            f"| :--- | :--- | :--- | :--- | :--- |\n"
            f"{table_str_en}\n\n"
            f"#### Statistical Trend Indicators:\n"
            f"* **Historical Trend Trajectory:** **{trend.overall_trend}**\n"
            f"* **Highest Water Table (Shallowest Depth):** **{trend.min_depth_mbgl} mbgl**\n"
            f"* **Lowest Water Table (Deepest Depth):** **{trend.max_depth_mbgl} mbgl**\n"
            f"* **Average Long-Term Depth:** **{trend.avg_depth_mbgl} mbgl**\n\n"
            f"> **Key Finding:** {trend.trend_description}\n\n"
            f"> **Verified Source:** {trend.provenance}. All measurements in meters below ground level (mbgl)."
        )

    def get_districts_summary(self, state_name: str, db: Any = None) -> DistrictSummaryResponse:
        """
        Retrieve district-wise groundwater availability, extraction and categorization summary for a given state.
        Uses verified records in MongoDB.
        """
        clean_state = state_name.strip()
        clean_state = REVERSE_HINDI_NAMES.get(clean_state, clean_state)

        districts_data: List[DistrictSummaryItem] = []
        if db is not None:
            # Query district-level records for this state
            recs = list(db.groundwater_data.find({
                "state": {"$regex": f"^{re.escape(clean_state)}$", "$options": "i"},
                "district": {"$ne": None}
            }).sort("district", 1))

            # Deduplicate by district, picking latest year
            district_map: Dict[str, Dict[str, Any]] = {}
            for r in recs:
                d_name = r.get("district")
                if not d_name or d_name.lower().startswith("total"):
                    continue
                if d_name not in district_map or r.get("year", 0) > district_map[d_name].get("year", 0):
                    district_map[d_name] = r

            for d_name, r in sorted(district_map.items()):
                soe = r.get("stage_of_extraction_pct")
                cat = r.get("category") or "SAFE"
                item = DistrictSummaryItem(
                    district=d_name,
                    state=r.get("state") or clean_state,
                    total_recharge_ham=r.get("recharge_ham"),
                    annual_extractable_ham=r.get("annual_extractable_ham"),
                    total_extraction_ham=r.get("extraction_ham"),
                    irrigation_extraction_ham=r.get("irrigation_extraction_ham"),
                    industrial_extraction_ham=r.get("industrial_extraction_ham"),
                    domestic_extraction_ham=r.get("domestic_extraction_ham"),
                    stage_of_extraction_pct=soe,
                    category=cat,
                    reporting_year=r.get("year", 2024),
                    station_count=1,
                    provenance=r.get("data_source") or "Central Ground Water Board (CGWB)",
                )
                districts_data.append(item)

        oe_count = sum(1 for d in districts_data if d.category == "OVER_EXPLOITED")
        crit_count = sum(1 for d in districts_data if d.category == "CRITICAL")
        sc_count = sum(1 for d in districts_data if d.category == "SEMI_CRITICAL")
        safe_count = sum(1 for d in districts_data if d.category == "SAFE")
        valid_soes = [d.stage_of_extraction_pct for d in districts_data if d.stage_of_extraction_pct is not None]
        avg_soe = round(sum(valid_soes) / len(valid_soes), 2) if valid_soes else 0.0

        return DistrictSummaryResponse(
            state=clean_state,
            reporting_year=districts_data[0].reporting_year if districts_data else 2024,
            total_districts=len(districts_data),
            districts=districts_data,
            over_exploited_count=oe_count,
            critical_count=crit_count,
            semi_critical_count=sc_count,
            safe_count=safe_count,
            avg_stage_of_extraction_pct=avg_soe,
            provenance="Central Ground Water Board (CGWB) & IN-GRES National Telemetry Network",
        )

    def get_all_states_summary(self, db: Any = None) -> List[Dict[str, Any]]:
        """
        Aggregate state-level groundwater extraction stages, total recharge, and categorization
        across all 28 states and 8 Union Territories from MongoDB.
        """
        if db is not None:
            # Query state-level records
            state_recs = list(db.groundwater_data.find({
                "district": None,
                "city": None,
                "state": {"$ne": None}
            }).sort("state", 1))

            if state_recs:
                summaries = []
                for sr in state_recs:
                    st = sr.get("state")
                    if not st:
                        continue
                    summaries.append({
                        "state": st,
                        "recharge_ham": sr.get("recharge_ham"),
                        "extraction_ham": sr.get("extraction_ham"),
                        "stage_of_extraction_pct": sr.get("stage_of_extraction_pct"),
                        "category": sr.get("category", "SAFE"),
                        "year": sr.get("year", 2024),
                        "provenance": sr.get("data_source", "CGWB National Assessment"),
                    })
                return summaries

        # Fallback to STATE_METRICS
        return [
            {
                "state": sm.state,
                "recharge_bcm": sm.total_recharge_bcm,
                "extraction_bcm": sm.total_extraction_bcm,
                "stage_of_extraction_pct": sm.stage_of_extraction_pct,
                "category": sm.dominant_category.value,
                "year": 2024,
                "provenance": "Central Ground Water Board (CGWB) Dynamic Assessment",
            }
            for sm in STATE_METRICS
        ]

groundwater_service = GroundwaterService()
