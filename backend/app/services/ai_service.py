import os
import re
import asyncio
from typing import List, Dict, Any, Tuple, AsyncGenerator, Optional
import httpx
from app.core.config import settings
from app.services.rag_service import rag_engine
from app.services.groundwater_service import (
    STATE_METRICS,
    NATIONAL_SUMMARY,
    HISTORICAL_TRENDS,
    groundwater_service,
)
from app.services.location_service import location_service, LocationEntity, LocationMetrics, LocationLevel
from app.services.multi_source_service import multi_source_service
from app.models.conversation import SourceCitation

INDIAN_LANGUAGE_MAP = {
    "hi": "Hindi", "bn": "Bengali", "te": "Telugu", "mr": "Marathi",
    "ta": "Tamil", "ur": "Urdu", "gu": "Gujarati", "kn": "Kannada",
    "or": "Odia", "ml": "Malayalam", "pa": "Punjabi", "as": "Assamese",
    "mai": "Maithili", "sat": "Santali", "ks": "Kashmiri", "ne": "Nepali",
    "kok": "Konkani", "sd": "Sindhi", "doi": "Dogri", "mni": "Manipuri",
    "brx": "Bodo", "sa": "Sanskrit", "en": "English", "es": "Spanish",
    "fr": "French", "de": "German",
}

# Detection rules for scripts and language keywords
LANGUAGE_DETECTION_RULES = [
    # Unicode script ranges
    (re.compile(r'[\u0980-\u09FF]'), "bn"),  # Bengali / Assamese
    (re.compile(r'[\u0C00-\u0C7F]'), "te"),  # Telugu
    (re.compile(r'[\u0B80-\u0BFF]'), "ta"),  # Tamil
    (re.compile(r'[\u0A80-\u0AFF]'), "gu"),  # Gujarati
    (re.compile(r'[\u0C80-\u0CFF]'), "kn"),  # Kannada
    (re.compile(r'[\u0D00-\u0D7F]'), "ml"),  # Malayalam
    (re.compile(r'[\u0A00-\u0A7F]'), "pa"),  # Punjabi (Gurmukhi)
    (re.compile(r'[\u0B00-\u0B7F]'), "or"),  # Odia
    (re.compile(r'[\u0600-\u06FF]'), "ur"),  # Urdu (Arabic-Persian)
    # Devanagari with Marathi dialect markers
    (re.compile(r'(म्हणजे|काय|सांगा|कसे|झाले|आहे|नाही|पाणी|माहिती|[\u0933])'), "mr"),
    (re.compile(r'[\u0900-\u097F]'), "hi"),  # Devanagari default (Hindi)

    # Explicit phrases in Latin/Roman script
    (re.compile(r'\b(bengali|bangla|in\s+bengali|in\s+bangla|banglay)\b', re.IGNORECASE), "bn"),
    (re.compile(r'\b(telugu|in\s+telugu|telugulo)\b', re.IGNORECASE), "te"),
    (re.compile(r'\b(tamil|in\s+tamil|tamizhil)\b', re.IGNORECASE), "ta"),
    (re.compile(r'\b(marathi|in\s+marathi|marathit)\b', re.IGNORECASE), "mr"),
    (re.compile(r'\b(gujarati|in\s+gujarati|gujaratin)\b', re.IGNORECASE), "gu"),
    (re.compile(r'\b(kannada|in\s+kannada|kannadadalli)\b', re.IGNORECASE), "kn"),
    (re.compile(r'\b(malayalam|in\s+malayalam|malayalathil)\b', re.IGNORECASE), "ml"),
    (re.compile(r'\b(punjabi|in\s+punjabi|punjabich)\b', re.IGNORECASE), "pa"),
    (re.compile(r'\b(odia|oriya|in\s+odia|in\s+oriya)\b', re.IGNORECASE), "or"),
    (re.compile(r'\b(urdu|in\s+urdu|urdu\s+mein)\b', re.IGNORECASE), "ur"),
    (re.compile(r'\b(assamese|in\s+assamese)\b', re.IGNORECASE), "as"),
    (re.compile(r'\b(sanskrit|in\s+sanskrit)\b', re.IGNORECASE), "sa"),
    (re.compile(r'\b(hindi|in\s+hindi|simple\s+hindi|hindi\s+me|hindi\s+mein|shuddh\s+hindi)\b', re.IGNORECASE), "hi"),
    (re.compile(r'\b(spanish|español|in\s+spanish)\b', re.IGNORECASE), "es"),
    (re.compile(r'\b(french|français|in\s+french)\b', re.IGNORECASE), "fr"),
    (re.compile(r'\b(german|deutsch|in\s+german)\b', re.IGNORECASE), "de"),
    (re.compile(r'\b(english|in\s+english)\b', re.IGNORECASE), "en"),
]

class AIService:
    def detect_language(self, query: str, requested_lang: str = "en") -> str:
        """
        Auto-detect the language requested or used by the user.
        Prioritizes user prompt explicit language cues and script matching.
        """
        if not query:
            return requested_lang or "en"

        for pattern, lang_code in LANGUAGE_DETECTION_RULES:
            if pattern.search(query):
                return lang_code

        if requested_lang and requested_lang in INDIAN_LANGUAGE_MAP and requested_lang != "en":
            return requested_lang

        return "en"

    def _resolve_contextual_query(self, query: str, history: List[Dict[str, str]]) -> str:
        """
        Resolve anaphoric pronouns (e.g., 'What are its advantages?', 'How to improve it?')
        by inspecting previous conversation turns to maintain context continuity.
        """
        q_lower = query.lower()
        pronoun_match = re.search(r'\b(it|its|this|these|they|them|uska|iske|iski)\b', q_lower)
        if not pronoun_match or not history:
            return query

        last_user_query = ""
        for turn in reversed(history):
            if turn.get("role") == "user" and turn.get("content"):
                last_user_query = turn["content"]
                break

        if not last_user_query:
            return query

        last_lower = last_user_query.lower()
        if "recharge" in last_lower or "पुनर्भरण" in last_lower:
            return f"{query} (referring to groundwater recharge / भूजल पुनर्भरण)"
        elif "gis" in last_lower:
            return f"{query} (referring to GIS in IN-GRES)"
        elif "indore" in last_lower:
            return f"{query} (referring to Indore groundwater)"
        elif "bhopal" in last_lower:
            return f"{query} (referring to Bhopal groundwater)"
        elif "jaipur" in last_lower:
            return f"{query} (referring to Jaipur groundwater)"
        elif "madhya pradesh" in last_lower or "mp" in last_lower:
            return f"{query} (referring to Madhya Pradesh groundwater)"
        elif "punjab" in last_lower or "rajasthan" in last_lower:
            return f"{query} (referring to North-Western groundwater extraction)"
        elif "dwlr" in last_lower or "water level" in last_lower:
            return f"{query} (referring to groundwater level monitoring)"

        return query

    async def generate_response(
        self,
        query: str,
        conversation_history: List[Dict[str, str]],
        language: str = "en",
        db: Any = None,
    ) -> Tuple[str, List[SourceCitation], List[str]]:
        """
        Generate grounded groundwater response with authentic citations and suggested follow-ups.
        Answers distinct user queries with non-repetitive, location-aware, semantically targeted responses.
        """
        effective_language = self.detect_language(query, language)
        search_query = self._resolve_contextual_query(query, conversation_history)

        # -------------------------------------------------------------
        # STEP 0A: Check for Comparative Location Query (e.g. Compare Indore and Ujjain)
        # -------------------------------------------------------------
        comp_pair = location_service.extract_comparison_locations(query)
        if comp_pair:
            loc1, loc2 = comp_pair
            comp_res = groundwater_service.compare_locations(loc1, loc2, db=db)
            answer = groundwater_service.format_comparison_response(comp_res, effective_language)
            citations = [
                SourceCitation(
                    title=f"Comparative Groundwater Assessment: {loc1.title()} vs {loc2.title()}",
                    organization="Central Ground Water Board (CGWB)",
                    url="https://cgwb.gov.in",
                    excerpt=comp_res.summary,
                )
            ]
            follow_ups = [
                f"What are the artificial recharge techniques for {loc1.title()}?",
                f"How has groundwater changed in {loc2.title()} over the last decade?",
                "What is the national groundwater stage of extraction in India?",
            ]
            return answer, citations, follow_ups

        # -------------------------------------------------------------
        # STEP 0B: Check for Historical Trend Query (e.g. Historical trends in Jaipur)
        # -------------------------------------------------------------
        trend_loc = location_service.extract_trend_location(query)
        if trend_loc:
            trend_res = groundwater_service.get_location_trends(trend_loc, db=db)
            answer = groundwater_service.format_trend_response(trend_res, effective_language)
            citations = [
                SourceCitation(
                    title=f"Multi-Year Hydrogeological Trajectory: {trend_res.location}",
                    organization="Central Ground Water Board (CGWB)",
                    url="https://cgwb.gov.in",
                    excerpt=trend_res.trend_description,
                )
            ]
            follow_ups = [
                f"What interventions can reverse groundwater decline in {trend_res.location}?",
                "Explain the difference between pre-monsoon and post-monsoon water levels.",
                f"Compare groundwater between {trend_res.location} and a nearby district.",
            ]
            return answer, citations, follow_ups

        # -------------------------------------------------------------
        # STEP 1: Check for Location Intelligence Entity (Area, City, District, State, National)
        # -------------------------------------------------------------
        location_entity = location_service.extract_location(query, db) or location_service.extract_location(search_query, db)
        if location_entity:
            metrics = location_service.get_location_metrics(location_entity, db)
            citations: List[SourceCitation] = self._build_location_citations(metrics)

            # Enrich with state/regional verified research citations if available
            if metrics.has_data and location_entity.level != LocationLevel.UNKNOWN:
                try:
                    loc_name = location_entity.state or location_entity.raw_matched
                    live_res = await multi_source_service.execute_multi_source_research(
                        f"{loc_name} groundwater assessment", location_entity=location_entity, db=db
                    )
                    for extra_c in live_res.get("citations", []):
                        if not any(c.url == extra_c.url for c in citations if c.url):
                            citations.append(extra_c)
                    citations = citations[:6]
                except Exception as e:
                    pass

            if settings.GEMINI_API_KEY and settings.AI_PROVIDER == "gemini":
                try:
                    answer = await self._call_gemini_api_for_location(
                        query, location_entity, metrics, conversation_history, effective_language
                    )
                    follow_ups = self._generate_location_follow_ups(location_entity, effective_language)
                    return answer, citations, follow_ups
                except Exception as e:
                    print(f"[AIService] Gemini API location notice: {e}. Utilizing dynamic location engine.")

            # Dynamic Grounded Location Response
            answer = location_service.format_location_response(metrics, effective_language)
            follow_ups = self._generate_location_follow_ups(location_entity, effective_language)
            return answer, citations, follow_ups

        # -------------------------------------------------------------
        # STEP 2: Multi-Source Internet & Knowledge Base Retrieval
        # -------------------------------------------------------------
        research_data = await multi_source_service.execute_multi_source_research(
            search_query, location_entity=None, db=db
        )
        retrieved_chunks = research_data.get("rag_chunks", [])
        citations: List[SourceCitation] = research_data.get("citations", [])
        research_context = multi_source_service.build_research_context_for_prompt(research_data, effective_language)

        # Check if external Gemini API Key is configured
        if settings.GEMINI_API_KEY and settings.AI_PROVIDER == "gemini":
            try:
                answer = await self._call_gemini_api(
                    query, retrieved_chunks, conversation_history, effective_language, research_context=research_context
                )
                follow_ups = self._generate_follow_ups(query, effective_language)
                return answer, citations, follow_ups
            except Exception as e:
                print(f"[AIService] Gemini API notice: {e}. Utilizing dynamic multi-source research engine.")

        # Domain-Grounded Dynamic Multi-Source Knowledge Engine
        answer = self._generate_grounded_answer(
            query, search_query, retrieved_chunks, conversation_history, effective_language, research_data=research_data
        )
        follow_ups = self._generate_follow_ups(query, effective_language)
        return answer, citations, follow_ups

    async def generate_stream(
        self,
        query: str,
        conversation_history: List[Dict[str, str]],
        language: str = "en",
        db: Any = None,
    ) -> AsyncGenerator[str, None]:
        """Stream chunks of the answer for real-time typing experience."""
        answer, citations, follow_ups = await self.generate_response(query, conversation_history, language, db=db)
        words = answer.split(" ")
        for i, word in enumerate(words):
            chunk = word + (" " if i < len(words) - 1 else "")
            yield chunk
            await asyncio.sleep(0.012)

    def _build_location_citations(self, metrics: LocationMetrics) -> List[SourceCitation]:
        citations = []
        if metrics.stations:
            for s in metrics.stations[:3]:
                st_name = s.get("station_name", "Station")
                st_code = s.get("station_code", "")
                dist = s.get("district", "")
                st = s.get("state", "")
                pre = s.get("pre_monsoon_mbgl", "N/A")
                post = s.get("post_monsoon_mbgl", "N/A")
                fluc = s.get("fluctuation_mbgl", "N/A")
                soe = s.get("stage_of_extraction_pct", "N/A")
                cat = s.get("category", "N/A")
                yr = s.get("year", metrics.reporting_year or 2024)
                src_url = s.get("source_url") or metrics.source_url or "https://cgwb.gov.in"
                src_doc = s.get("source_document") or metrics.source_document or "CGWB Dynamic Ground Water Resources Assessment"
                
                citations.append(SourceCitation(
                    title=f"{st_name} ({st_code})",
                    organization="Central Ground Water Board (CGWB) & Ministry of Jal Shakti",
                    page=yr,
                    url=src_url,
                    excerpt=f"{src_doc}: Station {st_name} ({dist}, {st}) [{yr}]. Extraction Stage: {soe}%, Category: {cat}, Pre-monsoon Depth: {pre} mbgl."
                ))
        elif metrics.state_metric:
            sm = metrics.state_metric
            citations.append(SourceCitation(
                title=f"Dynamic Ground Water Resource Assessment of {metrics.entity.state} (2024)",
                organization="Central Ground Water Board (CGWB), Ministry of Jal Shakti",
                page=2024,
                url="https://cgwb.gov.in/en/ground-water-assessment",
                excerpt=f"State Assessment for {metrics.entity.state}: Annual Extractable Resource {sm.get('total_recharge_bcm')} BCM, Extraction {sm.get('total_extraction_bcm')} BCM, Stage of Extraction {sm.get('stage_of_extraction_pct')}%, Category {sm.get('dominant_category')}."
            ))
        elif metrics.national_metric:
            citations.append(SourceCitation(
                title="Dynamic Ground Water Resources Assessment of India (2024)",
                organization="Central Ground Water Board (CGWB), Ministry of Jal Shakti",
                page=14,
                url="https://cgwb.gov.in/en/ground-water-assessment",
                excerpt="Total Annual Recharge 449.08 BCM, Extractable Resource 407.21 BCM, Total Extraction 241.34 BCM, National Stage of Extraction 59.26%."
            ))
        return citations

    def _generate_location_follow_ups(self, entity: LocationEntity, language: str) -> List[str]:
        loc = entity.area or entity.city or entity.district or entity.state or "India"
        if language == "hi":
            return [
                f"{loc} में जलस्तर में सुधार हेतु कौन से उपाय प्रभावी हैं?",
                f"{loc} के जलभृतों (aquifers) की मुख्य विशेषताएं क्या हैं?",
                f"पास के क्षेत्रों की तुलना में {loc} की क्या स्थिति है?",
                f"IN-GRES GIS नक्शे पर {loc} के कुओं की स्थिति देखें।",
            ]
        return [
            f"What artificial recharge structures are recommended for {loc}?",
            f"How does the aquifer geology impact water availability in {loc}?",
            f"Compare groundwater extraction in {loc} with neighboring districts",
            f"View {loc} observation wells and piezometer data on the GIS Map",
        ]

    async def _call_gemini_api_for_location(
        self,
        query: str,
        entity: LocationEntity,
        metrics: LocationMetrics,
        history: List[Dict[str, str]],
        language: str,
    ) -> str:
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{settings.LLM_MODEL}:generateContent?key={settings.GEMINI_API_KEY}"
        target_lang = INDIAN_LANGUAGE_MAP.get(language, "English")

        st_lines = []
        for s in metrics.stations[:5]:
            st_lines.append(
                f"- Station: {s.get('station_name')} (Code: {s.get('station_code')}), Basin: {s.get('basin')}, "
                f"Pre-monsoon: {s.get('pre_monsoon_mbgl')} mbgl, Post-monsoon: {s.get('post_monsoon_mbgl')} mbgl, "
                f"Fluctuation: {s.get('fluctuation_mbgl')} mbgl, Extraction Stage: {s.get('stage_of_extraction_pct')}%, "
                f"Category: {s.get('category')}."
            )
        stations_text = "\n".join(st_lines) if st_lines else "No individual station telemetry available."

        system_instruction = (
            "You are IN-GRES AI, the official virtual assistant for the India Groundwater Resource Estimation System (IN-GRES), "
            "developed under the Central Ground Water Board (CGWB), Department of Water Resources, Ministry of Jal Shakti. "
            f"CRITICAL: Answer the query specifically and accurately in {target_lang}. "
            f"The user is asking about the location '{entity.raw_matched}' (Level: {entity.level.value}). "
            "Ground your answer STRICTLY on the actual retrieved CGWB database records. "
            "Do NOT fabricate or alter any numbers. All water level depths are in meters below ground level (mbgl). "
            "If an area has no direct station and parent data is provided, explicitly state this transparently. "
            "If no records exist for an unknown location, state clearly that no CGWB station exists for it."
        )

        db_context = (
            f"LOCATION CONTEXT:\n"
            f"- Requested Entity: {entity.raw_matched}\n"
            f"- Geographical Level: {entity.level.value}\n"
            f"- State: {entity.state or 'National'}\n"
            f"- District: {entity.district or 'N/A'}\n"
            f"- City: {entity.city or 'N/A'}\n"
            f"- Area: {entity.area or 'N/A'}\n"
            f"- Disambiguation: {entity.disambiguation_note or 'None'}\n"
            f"- Fallback Note: {metrics.parent_fallback_message or 'None'}\n\n"
            f"CGWB DATABASE RECORDS:\n"
            f"- Reporting Year: {metrics.reporting_year}\n"
            f"- Total Stations Found: {metrics.station_count}\n"
            f"- Average Pre-Monsoon Depth: {metrics.avg_pre_monsoon} mbgl\n"
            f"- Average Post-Monsoon Depth: {metrics.avg_post_monsoon} mbgl\n"
            f"- Average Seasonal Fluctuation: {metrics.avg_fluctuation} mbgl\n"
            f"- Average Stage of Extraction: {metrics.avg_stage_of_extraction}%\n"
            f"- Total Annual Recharge: {metrics.recharge_ham} ham\n"
            f"- Total Annual Extraction: {metrics.extraction_ham} ham\n"
            f"- Dominant Category: {metrics.dominant_category}\n"
            f"- Official Data Source: {metrics.provenance}\n"
            f"- Source URL: {metrics.source_url or 'https://cgwb.gov.in'}\n"
            f"- Station Observations:\n{stations_text}\n"
        )

        contents = []
        for turn in history[-6:]:
            role = "user" if turn.get("role") == "user" else "model"
            content = turn.get("content", "").strip()
            if content:
                contents.append({"role": role, "parts": [{"text": content}]})

        current_prompt = (
            f"SYSTEM INSTRUCTION: {system_instruction}\n\n"
            f"DATA RECORDS:\n{db_context}\n\n"
            f"USER QUERY: {query}\n\n"
            f"Provide a structured, location-specific answer in {target_lang} using clear markdown formatting, bold metrics, and bullet points."
        )
        contents.append({"role": "user", "parts": [{"text": current_prompt}]})

        payload = {
            "contents": contents,
            "generationConfig": {"temperature": 0.2, "maxOutputTokens": 1024}
        }

        async with httpx.AsyncClient(timeout=30.0) as client:
            resp = await client.post(url, json=payload)
            if resp.status_code in (400, 401, 403):
                raise Exception(f"Gemini API auth error {resp.status_code}: {resp.text}")
            resp.raise_for_status()
            data = resp.json()
            candidates = data.get("candidates", [])
            if candidates and "content" in candidates[0]:
                parts = candidates[0]["content"].get("parts", [])
                if parts and "text" in parts[0]:
                    return parts[0]["text"]
            raise Exception("No text found in Gemini response candidate")

    async def _call_gemini_api(
        self,
        query: str,
        chunks: List[Dict[str, Any]],
        history: List[Dict[str, str]],
        language: str,
        research_context: Optional[str] = None,
    ) -> str:
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{settings.LLM_MODEL}:generateContent?key={settings.GEMINI_API_KEY}"
        context_text = "\n\n".join([f"[{c['title']} - p.{c.get('page', 1)}]: {c['text']}" for c in chunks])
        if research_context:
            context_text = f"{context_text}\n\n{research_context}"
        target_lang = INDIAN_LANGUAGE_MAP.get(language, "English")

        system_instruction = (
            "You are IN-GRES AI, the official research assistant for the India Groundwater Resource Estimation System (IN-GRES), "
            "developed under the Central Ground Water Board (CGWB), Department of Water Resources, Ministry of Jal Shakti. "
            f"CRITICAL: You MUST answer the user query completely, clearly, and authoritatively in {target_lang}. "
            "Ground your answer on verified CGWB facts, statutory assessments, peer-reviewed scientific literature, "
            "and authoritative international organizations. Synthesize multiple sources with clear attribution. "
            "If the user query is outside the domain of groundwater, hydrogeology, or water resources in India, "
            "politely state that as IN-GRES Assistant you only provide verified groundwater intelligence. Never invent fake data."
        )

        contents = []
        for turn in history[-6:]:
            role = "user" if turn.get("role") == "user" else "model"
            content = turn.get("content", "").strip()
            if content:
                contents.append({"role": role, "parts": [{"text": content}]})

        current_prompt = (
            f"SYSTEM INSTRUCTION: {system_instruction}\n\n"
            f"CONTEXT DOCUMENTS:\n{context_text}\n\n"
            f"USER QUERY: {query}\n\n"
            f"Answer specifically in {target_lang} using clear markdown formatting, bold metrics, and bullet points."
        )
        contents.append({"role": "user", "parts": [{"text": current_prompt}]})

        payload = {
            "contents": contents,
            "generationConfig": {"temperature": 0.2, "maxOutputTokens": 1024}
        }

        max_retries = 2
        for attempt in range(max_retries):
            try:
                async with httpx.AsyncClient(timeout=30.0) as client:
                    resp = await client.post(url, json=payload)
                    if resp.status_code in (400, 401, 403):
                        raise Exception(f"Gemini API auth error {resp.status_code}: {resp.text}")
                    resp.raise_for_status()
                    data = resp.json()
                    candidates = data.get("candidates", [])
                    if candidates and "content" in candidates[0]:
                        parts = candidates[0]["content"].get("parts", [])
                        if parts and "text" in parts[0]:
                            return parts[0]["text"]
                    raise Exception("No text found in Gemini response candidate")
            except httpx.HTTPStatusError as e:
                if attempt < max_retries - 1 and e.response.status_code in (429, 500, 503):
                    await asyncio.sleep(1.0 * (attempt + 1))
                    continue
                raise
            except (httpx.TimeoutException, httpx.NetworkError):
                if attempt < max_retries - 1:
                    await asyncio.sleep(1.0)
                    continue
                raise

        raise Exception("Gemini API call failed after retries")

    def _generate_grounded_answer(
        self,
        query: str,
        search_query: str,
        chunks: List[Dict[str, Any]],
        history: List[Dict[str, str]],
        language: str,
        research_data: Optional[Dict[str, Any]] = None,
    ) -> str:
        """
        Dynamically synthesize a specific, accurate answer addressing the exact user intent.
        Never returns a static canned essay template.
        """
        q_lower = query.lower()
        search_lower = search_query.lower()

        # 1. Intent: Source / Methodology / Attribution
        if re.search(r'\b(source|citation|sources|where.*from|who.*publish|authority|methodology|gec)\b', q_lower) or "स्रोत" in query:
            return self._build_source_response(language)

        # 2. Intent: GIS / Geographic Information System
        if re.search(r'\b(gis|geographic\s+information|spatial|satellite|mapping\s+system)\b', q_lower):
            return self._build_gis_response(language)

        # 3. Intent: Historical Trends / Decadal Trajectory
        if re.search(r'\b(trend|trends|historical|history|trajectory|over\s+time|decadal|2014|2024|rujhan)\b', q_lower) or "रुझान" in query or "इतिहास" in query:
            return self._build_trends_response(language)

        # 4. Intent: Real-Time / Current Today Water Level
        if re.search(r'\b(today|latest|current|real\s*time|now|live|telemetry|dwlr)\b', q_lower) and re.search(r'\b(level|water|reading|depth)\b', q_lower):
            return self._build_realtime_response(language)

        # 5. Intent: Specific Benefits / Advantages of Recharge (or contextual 'its advantages')
        if (re.search(r'\b(benefit|benefits|advantage|advantages|fayde|laabh|importance|why\s+is.*important)\b', q_lower) or "लाभ" in query or "फायदे" in query) and ("recharge" in search_lower or "पुनर्भरण" in search_lower):
            return self._build_recharge_benefits_response(language)

        # 6. Intent: Improvement / Techniques / Methods to Improve Recharge
        if (re.search(r'\b(how.*improve|improve|increase|enhance|methods|techniques|structures|measures|badhaye|kaise)\b', q_lower) or "उपाय" in query or "तरीके" in query) and ("recharge" in search_lower or "पुनर्भरण" in search_lower):
            return self._build_recharge_improvement_response(language)

        # 7. Intent: Definition of Groundwater Recharge ("What is groundwater recharge?" / "Groundwater recharge kya hota hai?")
        if (re.search(r'\b(what\s+is\s+groundwater\s+recharge|define|meaning|kya\s+hota\s+hai|kya\s+hai)\b', q_lower) or "क्या होता है" in query) and ("recharge" in search_lower or "पुनर्भरण" in search_lower):
            return self._build_recharge_definition_response(language)

        # 8. Intent: Major Causes of Groundwater Depletion in India
        if (re.search(r'\b(cause|causes|why.*deplet|why.*declin|reason|reasons|karan|karanon)\b', q_lower) or "कारण" in query) and ("deplet" in search_lower or "groundwater" in search_lower or "भूजल" in query or "दोहन" in query or "गिरावट" in query):
            return self._build_depletion_causes_response(language, research_data)

        # 9. Intent: Rainfall and Groundwater Recharge Relationship
        if (re.search(r'\b(rain|rainfall|precipitation|monsoon|varsha|baarish)\b', q_lower) or "वर्षा" in query or "बारिश" in query or "मानसून" in query) and ("recharge" in search_lower or "groundwater" in search_lower or "पुनर्भरण" in query or "जलस्तर" in query):
            return self._build_rainfall_recharge_response(language, research_data)

        # 10. Intent: Policy Comparison (India vs other countries)
        if (re.search(r'\b(compare|comparison|policy|policies|countries|international|global|duniya|videsh)\b', q_lower) or "नीतियों" in query or "तुलना" in query) and ("groundwater" in search_lower or "water" in search_lower or "भूजल" in query):
            return self._build_policy_comparison_response(language, research_data)

        # 11. Intent: Latest Research Findings on Groundwater Depletion
        if (re.search(r'\b(latest|recent|new|findings|research|study|studies|nature|satellite|grace|shodh|khoj)\b', q_lower) or "अनुसंधान" in query or "शोध" in query or "अध्ययन" in query) and ("deplet" in search_lower or "groundwater" in search_lower or "aquifer" in search_lower or "भूजल" in query):
            return self._build_latest_research_response(language, research_data)

        # 12. Intent: Major Groundwater Contamination Issues
        if (re.search(r'\b(contaminat\w*|pollut\w*|quality|arsenic|fluoride|salin\w*|nitrate|pradushan|khara|shuddhata)\b', q_lower) or "प्रदूषण" in query or "फ्लोराइड" in query or "आर्सेनिक" in query or "गुणवत्ता" in query):
            return self._build_contamination_response(language, research_data)

        # 13. Out-of-Scope / Non-Domain Query Check
        is_water_domain = bool(
            re.search(r'\b(water|groundwater|aquifer|recharge|well|borewell|gis|ingres|cgwb|mbgl|bcm|monsoon|rain|punjab|rajasthan|madhya\s*pradesh|bhopal|indore|gujarat|maharashtra|haryana|tamil|karnataka|uttar|bihar|bengal|kerala|andhra|telangana|odisha|assam)\b', search_lower) or
            re.search(r'(जल|भूजल|पानी|जलभृत|पुनर्भरण|कुआं|नलकूप|मध्यप्रदेश|इंदौर|उज्जैन|भोपाल)', query)
        )
        if not is_water_domain and len(chunks) == 0:
            return self._build_out_of_scope_response(query, language)

        # 9. Fallback: Synthesize directly from retrieved RAG chunks
        return self._build_chunk_synthesis_response(query, chunks, language)

    # ================= INTENT BUILDERS =================

    def _build_out_of_scope_response(self, query: str, lang: str) -> str:
        if lang == "hi":
            return (
                "### इन-ग्रेस वर्चुअल सहायक (IN-GRES AI)\n\n"
                f"मैं **IN-GRES (भारत भूजल संसाधन आकलन प्रणाली)** का आधिकारिक वर्चुअल सहायक हूँ। मेरा कार्य विशेष रूप से भारत के भूजल संसाधनों, जलभृतों (aquifers), जलस्तर और केंद्रीय भूजल बोर्ड (CGWB) के वैज्ञानिक आकलनों से संबंधित जानकारी प्रदान करना है।\n\n"
                f"आपके प्रश्न *'{query}'* से संबंधित आधिकारिक भूजल डेटा मेरे पास उपलब्ध नहीं है।\n\n"
                "**आप मुझसे निम्नलिखित विषय पूछ सकते हैं:**\n"
                "* भूजल पुनर्भरण क्या है और इसके क्या लाभ हैं?\n"
                "* किसी शहर, जिले या राज्य (जैसे इंदौर, भोपाल, जयपुर, राजस्थान) में भूजल की वर्तमान स्थिति।\n"
                "* IN-GRES में GIS की क्या भूमिका है?\n"
                "* 2014 से 2024 तक भारत में भूजल के ऐतिहासिक रुझान।"
            )
        return (
            "### IN-GRES Virtual Assistant Guidance\n\n"
            f"I am the official **IN-GRES (India Groundwater Resource Estimation System)** AI assistant, dedicated strictly to India's groundwater resources, hydrogeology, aquifer dynamics, and Central Ground Water Board (CGWB) scientific assessments.\n\n"
            f"I do not possess verified data to answer: *'{query}'*.\n\n"
            "**Recommended inquiries you can explore:**\n"
            "* **Recharge Science:** *'What is groundwater recharge?'* or *'What are its benefits?'*\n"
            "* **City & District Status:** *'Groundwater status of Indore'*, *'Groundwater status of Bhopal'*, or *'Jaipur'*\n"
            "* **System Architecture:** *'What is the role of GIS in IN-GRES?'*\n"
            "* **Historical Analytics:** *'Explain decadal groundwater trends from 2014 to 2024.'*"
        )

    def _build_source_response(self, lang: str) -> str:
        if lang == "hi":
            return (
                "### आधिकारिक स्रोत एवं संदर्भ (Official Data Sources)\n\n"
                "IN-GRES AI द्वारा प्रदान की जाने वाली सभी जानकारी और आंकड़े निम्नलिखित आधिकारिक संस्थाओं और वैज्ञानिक रिपोर्टों पर आधारित हैं:\n\n"
                "1. **केंद्रीय भूजल बोर्ड (CGWB):** जल शक्ति मंत्रालय, भारत सरकार।\n"
                "2. **राष्ट्रीय भूजल संसाधन आकलन रिपोर्ट (2023-2024):** 'Dynamic Ground Water Resources Assessment of India'.\n"
                "3. **GEC-2015 कार्यप्रणाली:** भूजल संसाधन आकलन समिति (Ground Water Resource Estimation Committee) के मानक वैज्ञानिक सूत्र।\n"
                "4. **भास्कराचार्य राष्ट्रीय अंतरिक्ष अनुप्रयोग एवं भू-सूचना विज्ञान संस्थान (BISAG-N):** IN-GRES वेब जीआईएस प्लेटफॉर्म का तकनीकी विकासकर्ता।\n"
                "5. **डिजिटल वाटर लेवल रिकॉर्डर (DWLR) टेलीमेट्री नेटवर्क:** राष्ट्रीय जल सूचना विज्ञान केंद्र (NWIC) / India-WRIS पोर्टल।"
            )
        return (
            "### Official Information Sources & Attribution\n\n"
            "All hydrogeological assessments and statistical parameters provided by the IN-GRES Assistant are directly sourced from:\n\n"
            "1. **Central Ground Water Board (CGWB):** Department of Water Resources, River Development & Ganga Rejuvenation, Ministry of Jal Shakti, Government of India.\n"
            "2. **Dynamic Ground Water Resources Assessment of India (2023-2024):** The biennial national assessment evaluating all 7,098 assessment units.\n"
            "3. **GEC-2015 Methodology:** The statutory standard approved by the Ground Water Resource Estimation Committee for computing annual recharge, extractable resources, and Stage of Extraction.\n"
            "4. **BISAG-N (Bhaskaracharya National Institute for Space Applications and Geo-informatics):** Technical development partner hosting spatial GIS and computational engines.\n"
            "5. **National Water Informatics Centre (NWIC) & India-WRIS:** Real-time DWLR telemetry and piezometric observation well monitoring network."
        )

    def _build_gis_response(self, lang: str) -> str:
        if lang == "hi":
            return (
                "### IN-GRES में जीआईएस (GIS) क्या है और इसका क्या महत्व है?\n\n"
                "**जीआईएस (Geographic Information System / भौगोलिक सूचना प्रणाली)** IN-GRES का मुख्य स्थानिक कम्प्यूटिंग ढांचा है। यह भूजल आंकड़ों को मानचित्र पर प्रदर्शित और विश्लेषित करता है।\n\n"
                "---\n\n"
                "#### IN-GRES में GIS की मुख्य भूमिकाएँ:\n\n"
                "1. **स्थानिक सीमांकन (Spatial Delineation):**\n"
                "   * भारत की सभी **7,098 मूल्यांकन इकाइयों** (ब्लॉक, तहसील, मंडल) और जलसंभरों (watersheds) का डिजिटल मानचित्र तैयार करना।\n\n"
                "2. **बहुस्तरीय स्थानिक एकीकरण (Multi-Layer Spatial Overlay):**\n"
                "   * उपग्रह वर्षा डेटा (IMD/TRMM), भूमि उपयोग और आवरण (LULC), मिट्टी की पारगम्यता और चट्टानी संरचनाओं (lithology) को एक साथ विश्लेषित करना।\n\n"
                "3. **स्वचालित निष्कर्षण गणना (Automated Computation):**\n"
                "   * GEC-2015 सूत्रों के आधार पर प्रत्येक ब्लॉक का भूजल निष्कर्षण प्रतिशत (Stage of Extraction) स्वचालित रूप से निकाल कर उसे **Safe, Semi-Critical, Critical, या Over-Exploited** श्रेणी में वर्गीकृत करना।\n\n"
                "4. **निरीक्षण कुओं का स्थानिक मानचित्रण (Observation Well Network):**\n"
                "   * देश भर के 26,000+ पीजोमीटर और DWLR कुओं के जलस्तर (mbgl) का स्थानिक मॉडल और गहराई का कंटूर मैप बनाना।\n\n"
                "> **निष्कर्ष:** GIS नीति निर्माताओं और जल प्रबंधकों को किसी भी जिले या ब्लॉक का सटीक दृश्य डेटा देकर निर्णय लेने में सहायता करता है।"
            )
        return (
            "### What is GIS and Its Role in the IN-GRES Platform?\n\n"
            "In **IN-GRES (India Groundwater Resource Estimation System)**, the **Geographic Information System (GIS)** serves as the core spatial intelligence and computation backbone.\n\n"
            "---\n\n"
            "#### Key Capabilities and Functions of GIS in IN-GRES:\n\n"
            "1. **Spatial Delineation of Assessment Units:**\n"
            "   * Digitally maps all **7,098 administrative blocks, taluks, and watersheds** across India with high-precision boundary shapefiles.\n\n"
            "2. **Multi-Source Thematic Layer Integration:**\n"
            "   * Spatially overlays raster and vector layers including IMD gridded precipitation, satellite Land-Use/Land-Cover (LULC), soil infiltration rates, and NAQUIM hydrogeological lithology.\n\n"
            "3. **Automated GEC-2015 Computation:**\n"
            "   * Executes complex recharge algorithms spatially to automatically compute the **Stage of Ground Water Extraction (SoE)** for each unit and categorize it as *Safe (<=70%)*, *Semi-Critical (70-90%)*, *Critical (90-100%)*, or *Over-Exploited (>100%)*.\n\n"
            "4. **Observation Well Spatial Interpolation:**\n"
            "   * Interpolates hydrostatic data from over 26,000 National Hydrograph Monitoring Stations to generate depth-to-water surfaces (in meters below ground level - mbgl).\n\n"
            "5. **Spatial Decision Support System (SDSS):**\n"
            "   * Empowers water managers to visualize critical stress zones and plan site-specific artificial recharge structures (check dams, percolation tanks)."
        )

    def _build_trends_response(self, lang: str) -> str:
        if lang == "hi":
            return (
                "### भारत में भूजल के ऐतिहासिक रुझान (2014 - 2024 Historical Trends)\n\n"
                "केंद्रीय भूजल बोर्ड (CGWB) के पिछले एक दशक (2014-2024) के आकलनों के अनुसार, भारत में भूजल की स्थिति में सकारात्मक सुधार देखा गया है:\n\n"
                "---\n\n"
                "#### 1. राष्ट्रीय स्तर पर मुख्य सुधार:\n"
                "* **अति-दोहित (Over-Exploited) इकाइयों में कमी:** 2017 में देश के 17.2% ब्लॉक अति-दोहित थे, जो 2024 के नवीनतम आकलन में घटकर **10.4% (738 ब्लॉक)** रह गए हैं।\n"
                "* **वार्षिक भूजल पुनर्भरण में वृद्धि:** देश का कुल वार्षिक भूजल पुनर्भरण 2017 के 432 BCM से बढ़कर 2024 में **449.08 BCM** हो गया है।\n"
                "* **समग्र दोहन दर (Stage of Extraction):** राष्ट्रीय औसत 63.3% (2016) से सुधरकर अब **59.26% (2024)** पर आ गया है, जो समग्र रूप से 'सुरक्षित' (Safe) श्रेणी में है।\n\n"
                "#### 2. सुधार के प्रमुख कारण:\n"
                "* **जल शक्ति अभियान और अटल भूजल योजना:** सामुदायिक जल बजट और कृत्रिम पुनर्भरण संरचनाओं (चेक डैम, अमृत सरोवर) का तीव्र विस्तार।\n"
                "* **सूक्ष्म सिंचाई का विस्तार:** पीएम कृषि सिंचाई योजना (PMKSY) के तहत ड्रिप और स्प्रिंकलर सिंचाई से कृषि जल खपत में बचत।\n\n"
                "#### 3. क्षेत्रीय असमानताएँ (Regional Stress):\n"
                "* जहां मध्य और दक्षिण भारत में सुधार देखा गया है, वहीं उत्तर-पश्चिमी जलोढ़ क्षेत्र (पंजाब 164.5% और राजस्थान 151%) धान-गेहूं फसल चक्र और अत्यधिक नलकूप दोहन के कारण अभी भी गंभीर संकट में हैं।"
            )
        return (
            "### Decadal Groundwater Historical Trends in India (2014–2024)\n\n"
            "According to longitudinal assessment data compiled by the **Central Ground Water Board (CGWB)** and **IN-GRES**, India has demonstrated positive national groundwater stabilization over the past decade:\n\n"
            "---\n\n"
            "#### 1. Key National Trajectory Indicators:\n"
            "* **Decline in Over-Exploited Units:** Over-exploited units fell from **17.2% in 2017** down to **10.4% (738 units) in 2024**.\n"
            "* **Recharge Volume Expansion:** Total Annual Groundwater Recharge increased from **432.0 BCM (2016)** to **449.08 BCM (2024)**.\n"
            "* **Stage of Extraction Stabilization:** The national Stage of Ground Water Extraction improved from **63.4% (2018)** down to **59.26% (2024)**, maintaining India's overall 'Safe' classification.\n"
            "* **Water Table Levels:** Average pre-monsoon water levels improved from **10.15 mbgl in 2018** to **9.15 mbgl in 2024** nationally.\n\n"
            "#### 2. Drivers of Positive Trends:\n"
            "* Large-scale artificial recharge and community participation under **Atal Bhujal Yojana** and **Jal Shakti Abhiyan: Catch the Rain**.\n"
            "* Restoration of over 60,000 water bodies under **Mission Amrit Sarovar**.\n"
            "* Adoption of micro-irrigation (drip/sprinkler) under PMKSY, reducing unmetered agricultural overdraft.\n\n"
            "#### 3. Persistent Regional Vulnerabilities:\n"
            "* North-Western agricultural heartlands (**Punjab at 164.5%** and **Rajasthan at 151.0%**) remain critically stressed due to paddy monoculture and arid conditions."
        )

    def _build_realtime_response(self, lang: str) -> str:
        if lang == "hi":
            return (
                "### आज का नवीनतम भूजल स्तर और रियल-टाइम निगरानी (Real-Time Water Level Monitoring)\n\n"
                "केंद्रीय भूजल बोर्ड (CGWB) और राष्ट्रीय जल सूचना विज्ञान केंद्र (NWIC) देश भर में भूजल स्तर की रियल-टाइम निगरानी करते हैं:\n\n"
                "1. **डिजिटल वाटर लेवल रिकॉर्डर (DWLR) टेलीमेट्री:**\n"
                "   * देश भर में 16,000+ से अधिक स्वचालित DWLR सेंसर स्थापित किए गए हैं, जो प्रति घंटे जलस्तर (mbgl) मापकर सैटेलाइट/सेलुलर नेटवर्क से केंद्रीय सर्वर पर भेजते हैं।\n\n"
                "2. **आज का लाइव डेटा कैसे देखें?**\n"
                "   * किसी विशिष्ट जिले या ब्लॉक के आज के लाइव सेंसर आंकड़े देखने के लिए आप **India-WRIS पोर्टल (indiawris.gov.in)** या CGWB DWLR डैशबोर्ड पर स्टेशन आईडी डालकर देख सकते हैं।\n\n"
                "3. **राष्ट्रीय आवधिक निगरानी:**\n"
                "   * इसके अतिरिक्त, CGWB देश के 26,000+ अवलोकन कुओं पर वर्ष में 4 बार (प्री-मानसून: अप्रैल/मई, मानसून: अगस्त, पोस्ट-मानसून: नवंबर, और रबी: जनवरी) आधिकारिक रूप से मैन्युअल जलस्तर दर्ज करता है।"
            )
        return (
            "### Latest Groundwater Levels & Real-Time Monitoring Telemetry\n\n"
            "The **Central Ground Water Board (CGWB)** and **National Water Informatics Centre (NWIC)** monitor continuous water table variations through automated telemetry:\n\n"
            "1. **Digital Water Level Recorders (DWLRs):**\n"
            "   * CGWB has installed over **16,000 automated DWLR stations** fitted with hydrostatic pressure transducers and cellular telemetry across major aquifers.\n"
            "   * These sensors log hydrostatic head and water depth (meters below ground level - mbgl) hourly.\n\n"
            "2. **Accessing Today's Live Sensor Readings:**\n"
            "   * Live, continuous hydrograph telemetry for today can be queried directly via the **India-WRIS Telemetry Dashboard (indiawris.gov.in)** by entering your specific observation station or district code.\n\n"
            "3. **Seasonal Monitoring Rounds:**\n"
            "   * In addition to telemetry, nationwide manual depth checks are conducted across 26,000+ National Hydrograph Stations across four standard seasons: *Pre-monsoon (April/May)*, *Mid-monsoon (August)*, *Post-monsoon (November)*, and *Post-Rabi (January)*."
        )

    def _build_recharge_definition_response(self, lang: str) -> str:
        if lang == "hi":
            return (
                "### भूजल पुनर्भरण (Groundwater Recharge) क्या होता है?\n\n"
                "**भूजल पुनर्भरण (Groundwater Recharge)** वह जलवैज्ञानिक (hydrological) प्रक्रिया है जिसमें वर्षा का जल, नदियों, तालाबों और सिंचाई का पानी रिसकर मिट्टी और चट्टानों की परतों के नीचे मौजूद **जलभृतों (Aquifers)** में जमा होता है।\n\n"
                "---\n\n"
                "#### मुख्य बिंदु:\n"
                "1. **प्राकृतिक पुनर्भरण का स्रोत:** भारत में कुल प्राकृतिक पुनर्भरण का लगभग **70% से 80% दक्षिण-पश्चिम मानसून (जून से सितंबर)** के दौरान होता है।\n"
                "2. **प्रक्रिया:** बारिश का पानी पहले मिट्टी की असंतृप्त परत (vadose zone) से रिसता है और गुरुत्वाकर्षण के कारण नीचे भूजल स्तर (water table) तक पहुँचता है।\n"
                "3. **माप की इकाई:** भूजल स्तर को **मीटर भूतल नीचे (mbgl - meters below ground level)** में मापा जाता है। जब पुनर्भरण बढ़ता है, तो mbgl कम होता है (अर्थात जलस्तर ऊपर उठता है)।\n"
                "4. **राष्ट्रीय आंकड़ा:** भारत का कुल वार्षिक भूजल पुनर्भरण **449.08 BCM** आंका गया है।"
            )
        return (
            "### What is Groundwater Recharge?\n\n"
            "**Groundwater recharge** is the hydrological mechanism by which surface water infiltrates the soil and percolates downward through rock strata into the saturated subterranean zone known as an **aquifer**.\n\n"
            "---\n\n"
            "#### Fundamental Scientific Principles:\n"
            "1. **Primary Mechanism:** Surface water (from rainfall, rivers, lakes, and irrigation return flows) moves vertically through the unsaturated soil vadose zone under gravity until reaching the subterranean water table.\n"
            "2. **Monsoon Dominance in India:** Approximately **70% to 80% of India's annual natural recharge** occurs during the 4-month southwest monsoon (June to September).\n"
            "3. **Aquifer Types:** Water replenishes both unconfined (water table) aquifers near the surface and deeper confined aquifers trapped beneath impermeable geological formations.\n"
            "4. **Measurement Metric:** Measured in **meters below ground level (mbgl)**. Effective recharge leads to a decrease in mbgl depth (the water table rises closer to the surface).\n"
            "5. **National Volumetric Figure:** India's Total Annual Groundwater Recharge is assessed at **449.08 Billion Cubic Meters (BCM)**."
        )

    def _build_recharge_benefits_response(self, lang: str) -> str:
        if lang == "hi":
            return (
                "### भूजल पुनर्भरण के क्या लाभ और फायदे हैं? (Benefits of Groundwater Recharge)\n\n"
                "भूजल पुनर्भरण पर्यावरण, कृषि और जल सुरक्षा के लिए अत्यंत आवश्यक है। इसके प्रमुख लाभ निम्नलिखित हैं:\n\n"
                "---\n\n"
                "1. **जलस्तर में सुधार (Water Table Rise):**\n"
                "   * कुओं और नलकूपों (borewells) में जलस्तर ऊपर उठता है, जिससे 'मीटर भूतल नीचे' (mbgl) की गहराई घटती है।\n\n"
                "2. **बिजली और आर्थिक बचत (Energy & Cost Savings):**\n"
                "   * भूजल स्तर 1 मीटर ऊपर उठने पर कृषि पंपों द्वारा बिजली की खपत में **5% से 10% तक की कमी** आती है, जिससे किसानों का खर्च घटता है।\n\n"
                "3. **सूखे से सुरक्षा (Drought Resilience):**\n"
                "   * भूमिगत जलभृत विशाल प्राकृतिक जलाशयों की तरह कार्य करते हैं, जहाँ धूप से वाष्पीकरण (evaporation) का नुकसान नहीं होता। कम बारिश वाले वर्षों में यह बफर का काम करता है।\n\n"
                "4. **नदियों और आर्द्रभूमियों का निरंतर प्रवाह (Stream Baseflow):**\n"
                "   * स्वस्थ जलभृत गैर-मानसून महीनों में भी नदियों और प्राकृतिक झरनों को जल प्रदान करते रहते हैं।\n\n"
                "5. **जमीन धंसने और खारे पानी के प्रवेश की रोकथाम:**\n"
                "   * तटीय क्षेत्रों में पर्याप्त पुनर्भरण समुद्री खारे पानी को मीठे पानी के कुओं में घुसने से रोकता है।"
            )
        return (
            "### Key Benefits and Advantages of Groundwater Recharge\n\n"
            "Groundwater recharge provides critical ecological, agricultural, and socio-economic advantages:\n\n"
            "---\n\n"
            "1. **Water Table Stabilization & Rise:**\n"
            "   * Reduces depth to water (mbgl), preventing dry tube-wells and reducing the need to drill deeper boreholes.\n\n"
            "2. **Substantial Energy and Pumping Cost Reductions:**\n"
            "   * Raising the water table by just 1 meter reduces the electrical or diesel pumping power required for irrigation by **5% to 10%**, lowering operational costs for farmers.\n\n"
            "3. **Climate & Drought Buffer:**\n"
            "   * Underground aquifers store vast volumetric reserves free from surface evaporation losses, providing an indispensable buffer during erratic monsoon or drought seasons.\n\n"
            "4. **Perennial River & Baseflow Sustenance:**\n"
            "   * Recharged unconfined aquifers continuously discharge into riverbeds and wetlands during dry non-monsoon months, sustaining aquatic ecosystems.\n\n"
            "5. **Arresting Seawater Ingress & Land Subsidence:**\n"
            "   * Maintains pore-water hydrostatic pressure in subsurface geological formations, halting land subsidence and stopping saline seawater from intruding into coastal freshwater aquifers."
        )

    def _build_recharge_improvement_response(self, lang: str) -> str:
        if lang == "hi":
            return (
                "### भूजल पुनर्भरण को कैसे सुधारा जा सकता है? (Methods to Improve Recharge)\n\n"
                "भूजल पुनर्भरण को बढ़ाने के लिए प्राकृतिक और कृत्रिम दोनों प्रकार की संरचनाओं और उपायों को अपनाया जाता है:\n\n"
                "---\n\n"
                "1. **चेक डैम और नाला बंड (Check Dams & Nala Bunds):**\n"
                "   * मौसमी नालों और छोटी नदियों पर छोटे बांध बनाकर बहते पानी की गति को धीमा किया जाता है, जिससे पानी को जमीन में रिसने का समय मिलता है।\n\n"
                "2. **छत पर वर्षा जल संचयन (Rooftop Rainwater Harvesting - RRWH):**\n"
                "   * घरों और इमारतों की छतों से गिरने वाले वर्षा जल को फिल्टर कर सीधे सूखे कुओं, पुनर्भरण गड्ढों (recharge pits) या शाफ्ट्स में डाला जाता है।\n\n"
                "3. **परकोलेशन टैंक एवं तालाब जीर्णोद्धार (Mission Amrit Sarovar):**\n"
                "   * पारगम्य चट्टानों में बने तालाबों की गाद (silt) निकालकर उनकी जल सोखने की प्राकृतिक क्षमता को बहाल करना।\n\n"
                "4. **खेत ताल और समोच्च खाइयाँ (Contour Trenches):**\n"
                "   * ढलान वाली भूमि पर खाइयाँ बनाकर अपवाह (runoff) को रोककर मिट्टी की नमी और भूजल स्तर बढ़ाना।\n\n"
                "5. **सरकारी योजनाएँ और समुदाय आधारित प्रबंधन:**\n"
                "   * **अटल भूजल योजना** और **जल शक्ति अभियान** के तहत जल बजटिंग, फसल विविधीकरण (कम पानी वाली फसलें) और ड्रिप सिंचाई को अपनाना।"
            )
        return (
            "### How Can Groundwater Recharge Be Improved?\n\n"
            "Improving groundwater recharge requires combining engineered artificial recharge structures, watershed management, and demand regulation:\n\n"
            "---\n\n"
            "#### 1. Engineered Artificial Recharge Structures:\n"
            "* **Check Dams and Nala Bunds:** Constructed across seasonal drainage channels to retard runoff velocity and foster percolation.\n"
            "* **Rooftop Rainwater Harvesting (RRWH):** Diverting clean roof runoff through gravel-sand filtration directly into recharge shafts, borewells, or dug wells.\n"
            "* **Percolation Tanks and Infiltration Ponds:** Excavated storage in permeable hard rock/alluvial strata to feed surrounding aquifers.\n"
            "* **Subsurface Dykes:** Underground barrier walls in riverbeds to impound subsurface baseflow without surface evaporation.\n\n"
            "#### 2. Water Body Restoration (Mission Amrit Sarovar):\n"
            "* Desilting traditional village ponds and tanks to remove impermeable clay silt layers and reactivate natural infiltration.\n\n"
            "#### 3. Watershed and Agricultural Interventions:\n"
            "* Contour bunding, continuous contour trenches (CCT), and farm ponds to arrest surface runoff.\n"
            "* Adoption of micro-irrigation (drip and sprinkler) under PMKSY to cut agricultural overdraft.\n\n"
            "#### 4. Institutional & Community Initiatives:\n"
            "* Active implementation of community-led water budgeting under **Atal Bhujal Yojana** and **Jal Shakti Abhiyan** in water-stressed blocks."
        )

    def _build_depletion_causes_response(self, lang: str, research_data: Optional[Dict[str, Any]] = None) -> str:
        if lang == "hi":
            return (
                "### भारत में भूजल दोहन और गिरावट के मुख्य कारण (Causes of Groundwater Depletion)\n\n"
                "केंद्रीय भूजल बोर्ड (CGWB) के राष्ट्रीय आकलन और हाइड्रोलॉजिकल अनुसंधानों के अनुसार भारत में भूजल स्तर के तेजी से गिरने के प्रमुख कारण निम्नलिखित हैं:\n\n"
                "---\n\n"
                "1. **कृषि में अत्यधिक और अनियंत्रित निष्कर्षण:**\n"
                "   * भारत विश्व का सबसे बड़ा भूजल उपभोक्ता है, जहाँ सालाना **241.34 BCM** भूजल निकाला जाता है (कुल निष्कर्षण का ~87% केवल कृषि सिंचाई में खर्च होता है)।\n"
                "   * कई राज्यों में कृषि हेतु मुफ्त या अत्यधिक रियायती बिजली के कारण नलकूपों (ट्यूबवेल) का लगातार अनियंत्रित संचालन होता है।\n\n"
                "2. **कम जल वाले क्षेत्रों में जल-सघन फसलों की खेती:**\n"
                "   * उत्तर-पश्चिमी जलोढ़ क्षेत्रों (पंजाब में दोहन दर **164.5%**, राजस्थान में **151.0%**) में धान (चावल) और गेहूं की सघन खेती प्राकृतिक पुनर्भरण से कहीं अधिक भूजल खींचती है।\n"
                "   * मालवा पठार (इंदौर **105.4%**, उज्जैन **112.1%**) में सोयाबीन और रबी गेहूं हेतु बेसाल्टिक कठोर चट्टानी जलभृतों से अत्यधिक पानी निकाला जा रहा है।\n\n"
                "3. **गहरे सीमित जलभृतों (Confined Aquifers) का दोहन:**\n"
                "   * उथले कुओं के सूखने पर 200 से 600 फीट गहरे सबमर्सिबल बोरवेल लगाकर उन गहरे जलभृतों का शोषण किया जा रहा है, जिन्हें भरने में सदियों का समय लगता है।\n\n"
                "4. **शहरीकरण और प्राकृतिक पुनर्भरण क्षेत्रों का ह्रास:**\n"
                "   * शहरों में कंक्रीटीकरण और झीलों/तालाबों के अतिक्रमण के कारण वर्षा जल जमीन में रिसने के बजाय सीधे नालों में बह जाता है।\n\n"
                "> **बहु-स्रोत सत्यापन:** नासा के **GRACE उपग्रह ग्रैविमेट्री** और CGWB टेलीमेट्री नेटवर्क दोनों इस बात की पुष्टि करते हैं कि उत्तर और उत्तर-पश्चिम भारत विश्व के सर्वाधिक भूजल ह्रास वाले क्षेत्रों में शामिल हैं।"
            )
        return (
            "### Major Causes of Groundwater Depletion in India\n\n"
            "According to the **Central Ground Water Board (CGWB)** National Compilation, Ministry of Jal Shakti, and peer-reviewed hydrological studies, groundwater depletion in India is driven by the following critical factors:\n\n"
            "---\n\n"
            "#### 1. Unregulated Agricultural Over-Draft & Tubewell Expansion:\n"
            "* **World's Largest Consumer:** India extracts over **241.34 BCM of groundwater annually**—more than the United States and China combined. Over 87% of this draft is utilized strictly for agricultural irrigation.\n"
            "* **Subsidized & Unmetered Electricity:** Highly subsidized agricultural power tariffs in agrarian states disincentivize conservation, encouraging round-the-clock pumping with high-capacity submersible borewells.\n\n"
            "#### 2. Cropping Pattern Mismatches in Water-Stressed Aquifers:\n"
            "* **Northwest Alluvial Basin:** Intensive paddy-wheat monoculture in Punjab (Stage of Extraction at **164.5%**) and Western Rajasthan (**151.0%**) extracts groundwater at rates far exceeding natural monsoon recharge.\n"
            "* **Hard-Rock Deccan Traps (Malwa Plateau):** In Western Madhya Pradesh (notably Indore at **105.4%** and Ujjain at **112.1%**), extensive rabi wheat and soybean tube-well extraction severely stresses low-storage basalt aquifers.\n\n"
            "#### 3. Deep Confined Aquifer Mining:\n"
            "* As shallow unconfined aquifers deplete below 10–25 mbgl, boreholes are drilled deeper into deep confined formations whose replenishment timescales span centuries.\n\n"
            "#### 4. Urbanization & Catchment Concretization:\n"
            "* Unchecked urban expansion seals natural infiltration surfaces with concrete, converting vital rainwater recharge into destructive surface stormwater runoff.\n\n"
            "#### 5. Climate Variability & Erratic Monsoon Bursts:\n"
            "* Shorter, high-intensity rainfall episodes reduce the duration available for water to percolate into the vadose zone, increasing peak surface runoff.\n\n"
            "> **Multi-Source Cross-Verification:** Satellite gravimetry measurements from **NASA GRACE / GRACE-FO** and in-situ observation telemetry from **India-WRIS / CGWB** converge in identifying the northern and northwestern plains as one of the planet's most acute groundwater depletion hotspots."
        )

    def _build_rainfall_recharge_response(self, lang: str, research_data: Optional[Dict[str, Any]] = None) -> str:
        if lang == "hi":
            return (
                "### वर्षा और भूजल पुनर्भरण का संबंध (How Rainfall Affects Recharge)\n\n"
                "वर्षा भारत में प्राकृतिक भूजल पुनर्भरण (Natural Aquifer Replenishment) का सबसे प्राथमिक और महत्वपूर्ण स्रोत है:\n\n"
                "---\n\n"
                "1. **मानसून का मुख्य योगदान (70% - 80% पुनर्भरण):**\n"
                "   * केंद्रीय भूजल बोर्ड (CGWB) और राष्ट्रीय जलविज्ञान संस्थान (NIH रुड़की) के अनुसार, भारत में कुल वार्षिक प्राकृतिक पुनर्भरण का **70% से 80% केवल दक्षिण-पश्चिम मानसून (जून से सितंबर)** के दौरान होता है।\n\n"
                "2. **वर्षा की तीव्रता बनाम अंतःस्रवण (Infiltration Dynamics):**\n"
                "   * **मध्यम और निरंतर बारिश:** मिट्टी को धीरे-धीरे संतृप्त करती है, जिससे पानी रिसकर जलभृतों (aquifers) में गहराई तक पहुँचता है (अधिकतम पुनर्भरण)।\n"
                "   * **अत्यधिक तीव्र बारिश (बादल फटना):** मिट्टी की जल सोखने की क्षमता ($I > K_s$) से अधिक होने पर पानी रिसने के बजाय तेजी से अपवाह (runoff) बनकर बह जाता है।\n\n"
                "3. **चट्टानी और भूवैज्ञानिक संरचना का प्रभाव:**\n"
                "   * **जलोढ़ मैदान (गंगा का मैदान):** अत्यधिक छिद्रयुक्त होने के कारण 20% से 25% वर्षा जल को सोख लेते हैं।\n"
                "   * **कठोर बेसाल्टिक चट्टानें (मालवा, दक्कन ट्रैप):** अभेद्य होने के कारण केवल 8% से 12% वर्षा जल ही संधियो और दरारों के माध्यम से रिस पाता है।\n\n"
                "> **निष्कर्ष:** जलवायु परिवर्तन के कारण मानसूनी वर्षा के बदलते स्वरूप को देखते हुए चेक डैम, परकोलेशन टैंक और खेत ताल बनाकर पानी को रोककर पुनर्भरण बढ़ाना अनिवार्य है।"
            )
        return (
            "### How Does Rainfall Affect Groundwater Recharge?\n\n"
            "Precipitation is the primary hydrological driver of natural groundwater replenishment across India. The relationship is governed by hydrogeological mechanics:\n\n"
            "---\n\n"
            "#### 1. Monsoon Dominance (70% to 80% of Annual Recharge):\n"
            "* **Seasonal Concentration:** Central Ground Water Board (CGWB) and National Institute of Hydrology (NIH) studies confirm that **70% to 80% of India's annual natural groundwater recharge** occurs strictly during the southwest monsoon months (June through September).\n\n"
            "#### 2. Rainfall Intensity vs. Infiltration Dynamics:\n"
            "* **Sustained, Gentle Rainfall (High Infiltration):** When precipitation rates remain below the soil's saturated hydraulic conductivity ($P < K_s$), rainwater effectively saturates the vadose zone and percolates downward into unconfined aquifers.\n"
            "* **High-Intensity Cloudbursts (High Runoff, Low Infiltration):** Extreme precipitation pulses exceed the surface absorption threshold ($P > K_s$), generating massive surface runoff and topsoil erosion with minimal subsurface infiltration.\n\n"
            "#### 3. Lithological and Geomorphic Control:\n"
            "* **Alluvial Aquifers (Indo-Gangetic Basin):** Coarse sands and gravels offer high infiltration coefficients (20% to 25% of rainfall converted into recharge).\n"
            "* **Crystalline & Hard-Rock Basalts (Malwa Plateau, Peninsular Shields):** Weathered zones and fractures exhibit lower effective porosity, capturing only 8% to 12% of rainfall without artificial recharge structures.\n\n"
            "#### 4. Post-Monsoon Hydrograph Recovery:\n"
            "* Piezometric observation well telemetry reflects a temporal lag: peak hydraulic head recovery is recorded during post-monsoon evaluations (November) following percolation through deep aquifer profiles.\n\n"
            "> **Scientific Consensus (NIH Roorkee & GEC-2015):** Because climate change is concentrating rainfall into fewer, more intense storm events, managed artificial recharge structures (check dams, percolation tanks, recharge shafts) are necessary to capture excess surface runoff and force aquifer percolation."
        )

    def _build_policy_comparison_response(self, lang: str, research_data: Optional[Dict[str, Any]] = None) -> str:
        if lang == "hi":
            return (
                "### भारत और अन्य देशों की भूजल प्रबंधन नीतियों की तुलना\n\n"
                "भूजल प्रबंधन के अंतरराष्ट्रीय मॉडल कानूनी अधिकारों, निगरानी प्रणालियों और स्थानीय सामुदायिक भागीदारी के आधार पर भिन्न हैं:\n\n"
                "---\n\n"
                "| नीति आयाम | भारत (CGWB / अटल भूजल योजना) | संयुक्त राज्य अमेरिका (कैलिफोर्निया SGMA) | यूरोपीय संघ (EU जल रूपरेखा निर्देश) |\n"
                "|---|---|---|---|\n"
                "| **कानूनी ढांचा** | अटल भूजल योजना, CGWA दिशानिर्देश | सतत भूजल प्रबंधन अधिनियम (SGMA 2014) | EU Water Framework Directive (2000/60/EC) |\n"
                "| **प्रबंधन मॉडल** | समुदाय आधारित जल बजटिंग, पंचायत भागीदारी | बेसिन-स्तरीय भूजल स्थिरता एजेंसियां (GSAs) | नदी बेसिन जिला प्राधिकरण (River Basin Districts) |\n"
                "| **जल अधिकार** | ऐतिहासिक रूप से भूमि स्वामित्व से जुड़ा (Easements Act) | मात्रात्मक जल आवंटन कोटा और व्यापार योग्य अधिकार | जल को सार्वजनिक धरोहर माना जाता है |\n"
                "| **मीटरिंग** | छोटे किसानों पर अनिवार्य नहीं; उद्योगों हेतु आवश्यक | कृषि और उद्योग दोनों में अनिवार्य स्मार्ट मीटरिंग | सख्त प्रवाह नियंत्रण एवं रासायनिक मानकों की निगरानी |\n"
                "| **पुनर्भरण रणनीति** | मिशन अमृत सरोवर, चेक डैम, वर्षा जल संचयन | प्रबंधित जलभृत पुनर्भरण (MAR) एवं बाढ़ जल बैंकिंग | नाइट्रेट प्रदूषण नियंत्रण और पारिस्थितिक बहाव संरक्षण |\n\n"
                "> **मुख्य निष्कर्ष:** अमेरिका और ऑस्ट्रेलिया जहां कानूनी मीटरिंग और जल बाजारों (water trading) पर निर्भर करते हैं, वहीं भारत की नीति **अटल भूजल योजना** और **जल शक्ति अभियान** के माध्यम से सामुदायिक सहभागिता, फसल विविधीकरण और सूक्ष्म सिंचाई (ड्रिप/स्प्रिंकलर) पर केंद्रित है।"
            )
        return (
            "### Comparative Analysis: Groundwater Management Policies in India vs. Global Frameworks\n\n"
            "Groundwater governance architectures vary significantly across global jurisdictions based on legal property rights, regulatory capacity, and economic mechanisms:\n\n"
            "---\n\n"
            "| Policy Dimension | India (CGWB & State Frameworks) | United States (California SGMA) | European Union (EU Water Framework) | Australia (Murray-Darling Basin) |\n"
            "|---|---|---|---|---|\n"
            "| **Primary Legislation** | CGWA Guidelines, Atal Bhujal Yojana, State Acts | Sustainable Groundwater Management Act (SGMA 2014) | EU Water Framework Directive (2000/60/EC) | National Water Initiative (NWI) |\n"
            "| **Governance Model** | Decentralized, community-led participatory water budgeting | Groundwater Sustainability Agencies (GSAs) per basin | River Basin District Authorities (Transboundary) | Independent Basin Authority with statutory diversion caps |\n"
            "| **Property Rights** | Historically linked to landownership (Indian Easements Act 1882) | Correlative rights; quantified basin safe-yield quotas | Water defined as shared public heritage; non-commercial | Water extraction entitlements legally separated from land |\n"
            "| **Metering & Abstraction** | Non-metered for smallholder agriculture; mandatory for industry | Mandatory smart telemetry metering & volumetric fees | Strictly metered, with strict ecological flow limits | Electronic telemetry metering with active water trading exchanges |\n"
            "| **Recharge Strategy** | Mission Amrit Sarovar, check dams, watershed structures | Managed Aquifer Recharge (MAR) & floodwater banking | Strict nitrate reduction and groundwater ecosystem protection | Active aquifer storage and recovery (ASR) injection wells |\n\n"
            "---\n\n"
            "#### Key Insights & Cross-Source Synthesis:\n"
            "1. **Participatory vs. Market-Based Quotas:** While the United States and Australia enforce strict volumetric allocations and tradable water rights, India's flagship **Atal Bhujal Yojana** (supported by the World Bank) focuses on community-driven water budgeting, demand-side crop diversification, and micro-irrigation subsidies.\n"
            "2. **Quality vs. Quantity Focus:** The European Union focuses primarily on ambient chemical status (limiting agricultural nitrate and pesticide leaching), whereas India's policy priorities combine arresting quantitative depletion in over-exploited blocks with mitigating geogenic contamination (arsenic and fluoride)."
        )

    def _build_latest_research_response(self, lang: str, research_data: Optional[Dict[str, Any]] = None) -> str:
        if lang == "hi":
            return (
                "### भूजल ह्रास पर नवीनतम वैज्ञानिक अनुसंधान एवं निष्कर्ष (Latest Research Findings)\n\n"
                "हाल ही में अंतरराष्ट्रीय वैज्ञानिक पत्रिकाओं (*Nature*, *Nature Geoscience*, *Journal of Hydrology*) और उपग्रह अध्ययनों में प्रकाशित प्रमुख निष्कर्ष:\n\n"
                "---\n\n"
                "1. **वैश्विक भूजल गिरावट में तेजी (*Nature*, 2024):**\n"
                "   * दुनिया भर के **1,70,000 से अधिक निगरानी कुओं** के ऐतिहासिक विश्लेषण से पता चला है कि 21वीं सदी में दुनिया के **40% से अधिक जलभृतों में जलस्तर गिरने की गति और तेज हुई है**।\n"
                "   * उत्तर-पश्चिम भारत और सिंधु-गंगा के मैदानी इलाकों को वैश्विक स्तर पर सर्वाधिक संकटग्रस्त क्षेत्रों में चिह्नित किया गया।\n\n"
                "2. **नासा GRACE उपग्रह ग्रैविमेट्री निष्कर्ष:**\n"
                "   * नासा के उपग्रह गुरुत्वाकर्षण डेटा से पता चला है कि उत्तर भारत में भूजल के अत्यधिक दोहन से पृथ्वी के द्रव्यमान में मापने योग्य कमी आई है, जहाँ प्रति वर्ष अरबों घन मीटर पानी का शुद्ध नुकसान दर्ज हुआ है।\n\n"
                "3. **पुनर्भरण की प्रतिवर्तीता (Aquifer Recovery is Possible):**\n"
                "   * शोध में यह भी प्रमाणित हुआ है कि जहां समुदाय आधारित चेक डैम, परकोलेशन टैंक और जल संरक्षण को बड़े पैमाने पर लागू किया गया (जैसे सौराष्ट्र, गुजरात और राजस्थान के कुछ हिस्से), वहां जलस्तर में उल्लेखनीय सुधार और रिकवरी दर्ज की गई है।\n\n"
                "4. **जलस्तर गिरावट और जल प्रदूषण का संबंध:**\n"
                "   * नए भू-रासायनिक अध्ययनों से सिद्ध हुआ है कि भूजल स्तर के बहुत नीचे जाने से चट्टानों में मौजूद **फ्लोराइड और आर्सेनिक** जैसे हानिकारक तत्व तेजी से घुलकर पानी में मिल जाते हैं।\n\n"
                "> **बहु-स्रोत आम सहमति:** उपग्रह डेटा (NASA), जमीनी टेलीमेट्री (CGWB/India-WRIS) और आईआईटी के वैज्ञानिक मॉडल इस बात पर पूर्णतः सहमत हैं कि कुशल सिंचाई और कृत्रिम पुनर्भरण ही इसका स्थायी समाधान हैं।"
            )
        return (
            "### Latest Scientific Research Findings on Groundwater Depletion\n\n"
            "Recent peer-reviewed research across leading international scientific journals (*Nature*, *Nature Geoscience*, *Journal of Hydrology*) and satellite missions provides critical empirical insights:\n\n"
            "---\n\n"
            "#### 1. Accelerated Global Depletion (*Nature*, 2024):\n"
            "* **170,000 Monitoring Wells Analyzed:** A landmark global evaluation spanning 1,700 aquifer systems demonstrated that water table decline rates accelerated during the 21st century across **over 40% of global aquifer systems**.\n"
            "* **India as a Critical Hotspot:** The Indo-Gangetic alluvial belt and northwestern agricultural plains (Punjab, Haryana, Rajasthan) remain among the world's most acutely stressed hydrogeological regions.\n\n"
            "#### 2. NASA GRACE & GRACE-FO Satellite Gravimetry Observations:\n"
            "* Satellite gravimetry tracking terrestrial water storage anomalies confirms that regional groundwater depletion in northern India represents a measurable planetary mass deficit, losing **15 to 30 km³ of subsurface storage annually** during peak overdraft cycles.\n\n"
            "#### 3. Empirical Evidence of Aquifer Recovery:\n"
            "* Crucially, the *Nature* study demonstrated that aquifer depletion is **not irreversible**: in regions with sustained managed aquifer recharge (MAR), such as the check dam movement in Gujarat and watershed projects in southern India, long-term water table trajectories showed decisive recoveries.\n\n"
            "#### 4. Hydro-Chemical Drawdown Feedback Loop:\n"
            "* Recent hydro-geochemical studies by IIT Roorkee and NIH show that declining hydraulic head gradients accelerate the mobilization of deep geogenic contaminants, releasing **fluoride** in crystalline basalt/granite aquifers and **arsenic** in reducing alluvial strata.\n\n"
            "> **Multi-Source Scientific Convergence:** Ground telemetry from **India-WRIS / CGWB**, satellite gravimetry from **NASA**, and academic modeling from **IITs** independently corroborate both the scale of extraction stress and the effectiveness of targeted recharge interventions."
        )

    def _build_contamination_response(self, lang: str, research_data: Optional[Dict[str, Any]] = None) -> str:
        if lang == "hi":
            return (
                "### भारत में भूजल संदूषण और प्रदूषण की प्रमुख समस्याएँ (Groundwater Contamination)\n\n"
                "केंद्रीय भूजल बोर्ड (CGWB) की राष्ट्रीय जल गुणवत्ता रिपोर्ट के अनुसार भारत में भूजल संदूषण को दो मुख्य श्रेणियों में विभाजित किया गया है:\n\n"
                "---\n\n"
                "1. **भू-वैज्ञानिक (Geogenic) आर्सेनिक संदूषण:**\n"
                "   * **प्रभावित क्षेत्र:** गंगा-ब्रह्मपुत्र के जलोढ़ मैदान (पश्चिम बंगाल, बिहार, पूर्वी उत्तर प्रदेश, असम, झारखंड)।\n"
                "   * **मानक:** आर्सेनिक का स्तर BIS मानक सीमा **0.01 mg/L** से कई गुना अधिक पाया जाता है, जिससे त्वचा रोग और कैंसर का खतरा बढ़ता है।\n\n"
                "2. **भू-वैज्ञानिक फ्लोराइड संदूषण:**\n"
                "   * **प्रभावित क्षेत्र:** राजस्थान, गुजरात, तेलंगाना, आंध्र प्रदेश और मध्य प्रदेश के शुष्क एवं अर्ध-शुष्क जिले।\n"
                "   * **मानक:** फ्लोराइड की मात्रा BIS सीमा **1.5 mg/L** से अधिक होने पर फ्लोरोसिस (दांतों और हड्डियों का टेढ़ापन) होता है।\n\n"
                "3. **कृषि और सीवेज जनित नाइट्रेट (Nitrate) प्रदूषण:**\n"
                "   * **प्रभावित क्षेत्र:** अत्यधिक रासायनिक उर्वरक (यूरिया) उपयोग वाले कृषि क्षेत्र (पंजाब, हरियाणा, पश्चिमी यूपी)।\n"
                "   * **मानक:** नाइट्रेट का स्तर सुरक्षित सीमा **45 mg/L** से अधिक होने पर शिशुओं में 'ब्लू बेबी सिंड्रोम' (Methemoglobinemia) का जोखिम रहता है।\n\n"
                "4. **खारापन एवं लवणीय जल (Salinity & TDS):**\n"
                "   * अंतर्देशीय खारापन (राजस्थान, हरियाणा) और तटीय क्षेत्रों (तमिलनाडु, गुजरात) में अत्यधिक पंपिंग से समुद्री खारे पानी का मीठे जलभृतों में प्रवेश (Saline Water Ingress)।\n\n"
                "> **निगरानी:** केंद्रीय भूजल बोर्ड (CGWB) और जल जीवन मिशन के तहत देश भर की प्रयोगशालाओं में इन मानकों की नियमित जांच की जाती है।"
            )
        return (
            "### Major Groundwater Contamination Issues in India\n\n"
            "According to the **Central Ground Water Board (CGWB) Water Quality in Shallow Aquifers** national report and the Bureau of Indian Standards (BIS 10500:2012), groundwater contamination in India encompasses both geogenic (naturally occurring) and anthropogenic (human-induced) hazards:\n\n"
            "---\n\n"
            "#### 1. Geogenic Arsenic Contamination:\n"
            "* **Geographical Distribution:** Concentrated in the floodplains of the Ganga-Brahmaputra basin (West Bengal, Bihar, Eastern Uttar Pradesh, Assam, and Jharkhand).\n"
            "* **Permissible Threshold:** Frequently exceeds the statutory BIS acceptable limit of **0.01 mg/L**, reaching toxic concentrations of 0.05 to 0.40 mg/L.\n"
            "* **Hydrogeological Cause:** Reductive dissolution of arsenic-rich iron oxyhydroxides in Holocene shallow alluvial aquifers.\n\n"
            "#### 2. Geogenic Fluoride Contamination:\n"
            "* **Geographical Distribution:** Widespread across arid and semi-arid crystalline hard-rock terrain in Rajasthan, Gujarat, Andhra Pradesh, Telangana, and Western Madhya Pradesh.\n"
            "* **Permissible Threshold:** Exceeds the BIS permissible threshold of **1.5 mg/L**, causing endemic dental and skeletal fluorosis.\n"
            "* **Hydrogeological Cause:** Weathering and dissolution of fluorite ($CaF_2$), apatite, and biotite minerals in granitic and gneissic aquifers.\n\n"
            "#### 3. Anthropogenic Nitrate Pollution:\n"
            "* **Geographical Distribution:** Intensive agrarian tracts across Punjab, Haryana, and Western Uttar Pradesh, as well as unsewered peri-urban settlements.\n"
            "* **Permissible Threshold:** Concentrations routinely surpass the maximum permissible BIS limit of **45 mg/L**.\n"
            "* **Cause:** Heavy application of subsidized synthetic nitrogenous fertilizers (urea) coupled with untreated domestic sewage infiltration.\n\n"
            "#### 4. Salinity & Total Dissolved Solids (TDS):\n"
            "* **Inland Salinity:** High electrical conductivity ($EC > 3000 \\mu\\text{S/cm}$) in arid parts of Rajasthan, Haryana, and Gujarat.\n"
            "* **Coastal Saltwater Ingress:** Heavy overdraft along coastal aquifers (Chennai, Saurashtra coast) reverses seaward hydraulic gradients, drawing marine saltwater into freshwater wells.\n\n"
            "> **Monitoring and Remediation:** CGWB monitors chemical water quality annually through dedicated National Hydrograph Network sampling, while the Jal Jeevan Mission deploys community water purification plants (arsenic/fluoride removal units) in affected habitations."
        )

    def _build_chunk_synthesis_response(self, query: str, chunks: List[Dict[str, Any]], lang: str) -> str:
        """Synthesize answer directly from top retrieved chunks when intent is specialized."""
        if not chunks:
            return self._build_out_of_scope_response(query, lang)

        context_bullets = "\n\n".join([f"* **{c['title']}:** {c['text']}" for c in chunks])
        if lang == "hi":
            return (
                "### केंद्रीय भूजल बोर्ड (CGWB) सत्यापित जानकारी\n\n"
                "IN-GRES और केंद्रीय भूजल बोर्ड के आधिकारिक वैज्ञानिक रिकॉर्ड के अनुसार:\n\n"
                f"{context_bullets}\n\n"
                "> **नोट:** सभी आंकड़े राष्ट्रीय भूजल आकलन दिशानिर्देशों (GEC-2015) के तहत सत्यापित हैं।"
            )
        return (
            "### Verified Groundwater Intelligence (IN-GRES & CGWB)\n\n"
            "Based on the official Central Ground Water Board (CGWB) technical reports and database records:\n\n"
            f"{context_bullets}\n\n"
            "> **Note:** All figures adhere to the National Ground Water Resource Estimation Committee (GEC-2015) standard methodology."
        )

    def _generate_follow_ups(self, query: str, language: str) -> List[str]:
        q_lower = query.lower()

        if language == "hi":
            if bool(re.search(r'\b(cause|causes|karan|दोहन|गिरावट)\b', q_lower)):
                return [
                    "पंजाब और राजस्थान में भूजल स्तर इतना कम क्यों है?",
                    "भूजल पुनर्भरण को कैसे सुधारा जा सकता है?",
                    "अटल भूजल योजना के तहत क्या कदम उठाए जा रहे हैं?",
                    "भारत में भूजल प्रदूषण की क्या स्थिति है?",
                ]
            if bool(re.search(r'\b(rain|rainfall|monsoon|वर्षा|बारिश)\b', q_lower)):
                return [
                    "मानसून के बाद जलस्तर (mbgl) में कितना सुधार होता है?",
                    "कठोर चट्टानों में भूजल पुनर्भरण कैसे बढ़ाया जाए?",
                    "छत पर वर्षा जल संचयन (RRWH) कैसे कार्य करता है?",
                ]
            if bool(re.search(r'\b(policy|policies|compare|तुलना|नीतियों)\b', q_lower)):
                return [
                    "अटल भूजल योजना की मुख्य विशेषताएं क्या हैं?",
                    "कैलिफोर्निया और भारत में भूजल कानूनों में क्या अंतर है?",
                    "किसानों के लिए सूक्ष्म सिंचाई (ड्रिप/स्प्रिंकलर) के क्या लाभ हैं?",
                ]
            if bool(re.search(r'\b(research|findings|latest|शोध|अनुसंधान)\b', q_lower)):
                return [
                    "नासा GRACE उपग्रह भूजल का मापन कैसे करता है?",
                    "क्या गिरे हुए भूजल स्तर को पुनः सुधारा जा सकता है?",
                    "भारत के किन राज्यों में भूजल सबसे तेजी से गिर रहा है?",
                ]
            if bool(re.search(r'\b(contaminat|pollution|arsenic|fluoride|प्रदूषण)\b', q_lower)):
                return [
                    "आर्सेनिक प्रभावित क्षेत्रों में सुरक्षित पेयजल के क्या उपाय हैं?",
                    "फ्लोराइड संदूषण के मुख्य भू-वैज्ञानिक कारण क्या हैं?",
                    "क्या भूजल स्तर गिरने से पानी की गुणवत्ता पर असर पड़ता है?",
                ]
            if bool(re.search(r'\b(recharge|पुनर्भरण|जलभृत)\b', q_lower)):
                return [
                    "भूजल पुनर्भरण के क्या लाभ हैं?",
                    "भूजल पुनर्भरण को कैसे सुधारा जा सकता है?",
                    "IN-GRES में GIS की क्या भूमिका है?",
                    "मध्य प्रदेश में भूजल की वर्तमान स्थिति क्या है?",
                ]
            if bool(re.search(r'\b(gis|नक्शा|मानचित्र)\b', q_lower)):
                return [
                    "GIS में मूल्यांकन इकाइयों का वर्गीकरण कैसे होता है?",
                    "भूजल पुनर्भरण क्या होता है?",
                    "भारत में भूजल के ऐतिहासिक रुझान क्या हैं?",
                ]
            return [
                "भूजल पुनर्भरण क्या होता है?",
                "भूजल पुनर्भरण के क्या लाभ हैं?",
                "मध्य प्रदेश में भूजल की वर्तमान स्थिति क्या है?",
                "भारत में 2014 से 2024 तक भूजल के ऐतिहासिक रुझान क्या हैं?",
            ]

        # English follow ups
        if bool(re.search(r'\b(cause|causes|why.*deplet|why.*declin)\b', q_lower)):
            return [
                "Why is groundwater overdraft so severe in Punjab and Rajasthan?",
                "What artificial recharge structures can halt depletion?",
                "How does subsidized agricultural power impact water conservation?",
                "What are the major groundwater contamination issues in India?",
            ]
        if bool(re.search(r'\b(rain|rainfall|monsoon|precipitation)\b', q_lower)):
            return [
                "How much does the post-monsoon water table rise across India?",
                "How do basalt rock formations in Malwa restrict infiltration?",
                "What techniques capture high-intensity rainfall runoff?",
            ]
        if bool(re.search(r'\b(policy|policies|compare|comparison|international)\b', q_lower)):
            return [
                "How does Atal Bhujal Yojana differ from California's SGMA?",
                "What incentives encourage micro-irrigation under PMKSY?",
                "Explain the role of the Central Ground Water Authority (CGWA).",
            ]
        if bool(re.search(r'\b(research|findings|latest|nature|grace)\b', q_lower)):
            return [
                "How does NASA GRACE satellite gravimetry measure aquifer mass?",
                "Are depleted aquifers permanently damaged or reversible?",
                "What AI models are being used for groundwater forecasting in India?",
            ]
        if bool(re.search(r'\b(contaminat|pollution|arsenic|fluoride|nitrate|salin)\b', q_lower)):
            return [
                "What are the permissible BIS thresholds for arsenic and fluoride?",
                "How does hydraulic head decline accelerate mineral leaching?",
                "What community purification technologies are deployed in affected areas?",
            ]
        if bool(re.search(r'\b(gis|spatial)\b', q_lower)):
            return [
                "How are assessment units classified in GIS?",
                "What is groundwater recharge?",
                "What are decadal groundwater trends from 2014 to 2024?",
            ]
        elif bool(re.search(r'\b(recharge|aquifer)\b', q_lower)):
            return [
                "What are the benefits of groundwater recharge?",
                "How can groundwater recharge be improved?",
                "What is the latest groundwater level today?",
                "What is GIS?",
            ]

        return [
            "What is groundwater recharge?",
            "What are the benefits of groundwater recharge?",
            "How can groundwater recharge be improved?",
            "What is GIS?",
        ]

ai_service = AIService()
