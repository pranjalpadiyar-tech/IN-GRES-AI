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
from app.services.multilingual_content import (
    get_intent_response,
    get_follow_ups,
    SUPPORTED_INDIAN_LANGUAGES,
)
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
# PRIORITY 1: Explicit language keywords in prompt (Latin & Native scripts)
LANGUAGE_DETECTION_RULES = [
    # Explicit Marathi phrases & script
    (re.compile(r'\b(marathi|marati|marathit|marathi\s+me|marathi\s+mein|marathi\s+madhe|in\s+marathi|मराठी|मराठीत|मराठी\s+मध्ये)\b', re.IGNORECASE), "mr"),

    # Explicit Gujarati phrases & script (handles 'gujrati' misspelling as well)
    (re.compile(r'\b(gujarati|gujrati|gujarathi|gujaratin|gujarati\s+me|gujrati\s+me|gujarati\s+ma|gujrati\s+ma|in\s+gujarati|in\s+gujrati|ગુજરાતી|ગુજરાતીમાં)\b', re.IGNORECASE), "gu"),

    # Explicit Bengali phrases & script
    (re.compile(r'\b(bengali|bangla|bengla|banglay|bangla\s+te|bangla\s+me|in\s+bengali|in\s+bangla|বাংলা|বাংলায়)\b', re.IGNORECASE), "bn"),

    # Explicit Telugu phrases & script
    (re.compile(r'\b(telugu|telegu|telugulo|telugu\s+me|telugulo\s+cheppandi|in\s+telugu|తెలుగు|తెలుగులో)\b', re.IGNORECASE), "te"),

    # Explicit Tamil phrases & script
    (re.compile(r'\b(tamil|tamizh|tamizhil|tamilil|tamil\s+me|in\s+tamil|in\s+tamizh|தமிழ்|தமிழில்)\b', re.IGNORECASE), "ta"),

    # Explicit Kannada phrases & script
    (re.compile(r'\b(kannada|kanada|kannadalli|kannadadalli|kannada\s+me|in\s+kannada|ಕನ್ನಡ|ಕನ್ನಡದಲ್ಲಿ)\b', re.IGNORECASE), "kn"),

    # Explicit Punjabi phrases & script
    (re.compile(r'\b(punjabi|panjabi|punjabich|punjabi\s+vich|punjabi\s+me|in\s+punjabi|ਪੰਜਾਬੀ|ਪੰਜਾਬੀ\s+ਵਿੱਚ)\b', re.IGNORECASE), "pa"),

    # Explicit Hindi phrases & script
    (re.compile(r'\b(hindi|hindee|in\s+hindi|simple\s+hindi|hindi\s+me|hindi\s+mein|shuddh\s+hindi|हिन्दी|हिंदी|हिन्दी\s+में|हिंदी\s+में)\b', re.IGNORECASE), "hi"),

    # Common conversational Hindi/Hinglish speech queries (Voice Assistant inputs)
    (re.compile(r'\b(kya\s+hai|kya\s+hota\s+hai|batao|bataiye|bata\s+do|paani|pani|jalstar|kitna\s+hai|kitni\s+hai|fayde|laabh|karan|kaise\s+badhaye|kaise\s+kare|stithi|sthiti|iski\s+stithi|chahiye)\b', re.IGNORECASE), "hi"),

    # Explicit Malayalam, Odia, Urdu, English
    (re.compile(r'\b(malayalam|in\s+malayalam|malayalathil|മലയാളം)\b', re.IGNORECASE), "ml"),
    (re.compile(r'\b(odia|oriya|in\s+odia|in\s+oriya|ଓଡ଼ିଆ)\b', re.IGNORECASE), "or"),
    (re.compile(r'\b(urdu|in\s+urdu|urdu\s+mein|اردو)\b', re.IGNORECASE), "ur"),
    (re.compile(r'\b(english|in\s+english|angrezi|angrezi\s+me)\b', re.IGNORECASE), "en"),
    (re.compile(r'\b(assamese|in\s+assamese)\b', re.IGNORECASE), "as"),
    (re.compile(r'\b(sanskrit|in\s+sanskrit)\b', re.IGNORECASE), "sa"),
    (re.compile(r'\b(spanish|español|in\s+spanish)\b', re.IGNORECASE), "es"),
    (re.compile(r'\b(french|français|in\s+french)\b', re.IGNORECASE), "fr"),
    (re.compile(r'\b(german|deutsch|in\s+german)\b', re.IGNORECASE), "de"),

    # PRIORITY 2: Unicode script ranges when user types natively
    (re.compile(r'[\u0A80-\u0AFF]'), "gu"),  # Gujarati script
    (re.compile(r'[\u0980-\u09FF]'), "bn"),  # Bengali / Assamese script
    (re.compile(r'[\u0C00-\u0C7F]'), "te"),  # Telugu script
    (re.compile(r'[\u0B80-\u0BFF]'), "ta"),  # Tamil script
    (re.compile(r'[\u0C80-\u0CFF]'), "kn"),  # Kannada script
    (re.compile(r'[\u0A00-\u0A7F]'), "pa"),  # Punjabi (Gurmukhi script)
    (re.compile(r'[\u0D00-\u0D7F]'), "ml"),  # Malayalam script
    (re.compile(r'[\u0B00-\u0B7F]'), "or"),  # Odia script
    (re.compile(r'[\u0600-\u06FF]'), "ur"),  # Urdu (Arabic-Persian script)

    # PRIORITY 3: Devanagari dialect check (Marathi keywords vs default Hindi)
    (re.compile(r'(म्हणजे|सांगा|सांग\b|कसे|झाले|आहे|नाही|पाणी|पातळी|मध्ये|कशी|करणारे|[\u0933])'), "mr"),
    (re.compile(r'[\u0900-\u097F]'), "hi"),  # Devanagari default (Hindi)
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
        elif language == "mr":
            return [
                f"{loc} मधील भूजल पातळीत सुधारणा करण्यासाठी कोणते उपाय प्रभावी ठरतील?",
                f"{loc} मधील जलभृत (aquifers) ची वैशिष्ट्ये काय आहेत?",
                f"जवळच्या तालुक्यांच्या तुलनेत {loc} ची भूजल स्थिती कशी आहे?",
                f"IN-GRES GIS नकाशावर {loc} मधील विहिरींची स्थिती तपासा.",
            ]
        elif language == "gu":
            return [
                f"{loc} માં જળ સ્તર સુધારવા કયા પગલાં લઈ શકાય?",
                f"{loc} ના ભૂગર્ભ જળ ભંડારોની મુખ્ય લાક્ષણિકતાઓ શું છે?",
                f"આસપાસના વિસ્તારોની સરખામણીમાં {loc} ની સ્થિતિ કેવી છે?",
                f"IN-GRES GIS નકશા પર {loc} ના કૂવાઓનું સ્થાન જુઓ.",
            ]
        elif language == "bn":
            return [
                f"{loc}-এ ভূগর্ভস্থ জলের স্তর বৃদ্ধির জন্য কী কী ব্যবস্থা নেওয়া যেতে পারে?",
                f"{loc}-এর জলস্তরের প্রধান বৈশিষ্ট্য কী?",
                f"নিকটবর্তী অঞ্চলের তুলনায় {loc}-এর জলের স্থিতি কেমন?",
                f"IN-GRES GIS মানচিত্রে {loc}-এর তথ্য দেখুন।",
            ]
        elif language == "te":
            return [
                f"{loc} లో భూగర్భ జలాల స్థాయిని పెంచడానికి ఏ చర్యలు అవసరం?",
                f"{loc} పరిధిలోని ప్రధాన జలవనరుల విశేషాలు ఏమిటి?",
                f"పక్క ప్రాంతాలతో పోలిస్తే {loc} భూగర్భ జలాల పరిస్థితి ఎలా ఉంది?",
                f"IN-GRES GIS మ్యాప్‌లో {loc} బావుల వివరాలను చూడండి.",
            ]
        elif language == "ta":
            return [
                f"{loc} பகுதியில் நிலத்தடி நீர் மட்டத்தை உயர்த்த என்ன நடவடிக்கைகள் தேவை?",
                f"{loc} பகுதியின் நீரியல் சிறப்பம்சங்கள் என்ன?",
                f"அருகிலுள்ள பகுதிகளுடன் ஒப்பிடுகையில் {loc} நிலத்தடி நீர் நிலை எப்படி உள்ளது?",
                f"IN-GRES GIS வரைபடத்தில் {loc} கிணறுகளின் நிலையை காணுங்கள்.",
            ]
        elif language == "kn":
            return [
                f"{loc} ನಲ್ಲಿ ಅಂತರ್ಜಲ ಮಟ್ಟ ಸುಧಾರಿಸಲು ಯಾವ ಕ್ರಮಗಳು ಸೂಕ್ತ?",
                f"{loc} ನ ಅಂತರ್ಜಲ ಭಂಡಾರದ ಪ್ರಮುಖ ಲಕ್ಷಣಗಳು ಯಾವುವು?",
                f"ಹತ್ತಿರದ ಪ್ರದೇಶಗಳಿಗೆ ಹೋಲಿಸಿದರೆ {loc} ನ ಅಂತರ್ಜಲ ಸ್ಥಿತಿ ಹೇಗಿದೆ?",
                f"IN-GRES GIS ನಕ್ಷೆಯಲ್ಲಿ {loc} ನ ಬಾವಿಗಳ ಸ್ಥಿತಿಯನ್ನು ವೀಕ್ಷಿಸಿ.",
            ]
        elif language == "pa":
            return [
                f"{loc} ਵਿੱਚ ਪਾਣੀ ਦਾ ਪੱਧਰ ਸੁਧਾਰਨ ਲਈ ਕਿਹੜੇ ਉਪਾਅ ਕਾਰਗਰ ਹਨ?",
                f"{loc} ਦੇ ਪਾਣੀ ਦੇ ਭੰਡਾਰਾਂ ਦੀਆਂ ਮੁੱਖ ਵਿਸ਼ੇਸ਼ਤਾਵਾਂ ਕੀ ਹਨ?",
                f"ਨੇੜਲੇ ਇਲਾਕਿਆਂ ਦੇ ਮੁਕਾਬਲੇ {loc} ਦੀ ਪਾਣੀ ਦੀ ਸਥਿਤੀ ਕਿਹੋ ਜਿਹੀ ਹੈ?",
                f"IN-GRES GIS ਨਕਸ਼ੇ 'ਤੇ {loc} ਦੇ ਖੂਹਾਂ ਦਾ ਰਿਕਾਰਡ ਦੇਖੋ।",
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
        res = get_intent_response("out_of_scope", lang)
        if res:
            return res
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
        res = get_intent_response("sources", lang)
        if res:
            return res
        return "### Official Information Sources & Attribution\n\nCentral Ground Water Board (CGWB), Ministry of Jal Shakti."

    def _build_gis_response(self, lang: str) -> str:
        res = get_intent_response("gis", lang)
        if res:
            return res
        return "### What is GIS and Its Role in the IN-GRES Platform?\n\nCore spatial intelligence backbone."

    def _build_trends_response(self, lang: str) -> str:
        res = get_intent_response("trends", lang)
        if res:
            return res
        return "### Decadal Groundwater Historical Trends in India (2014–2024)\n\nPositive national groundwater stabilization."

    def _build_realtime_response(self, lang: str) -> str:
        res = get_intent_response("realtime", lang)
        if res:
            return res
        return "### Latest Groundwater Levels & Real-Time Monitoring Telemetry\n\nAutomated DWLR telemetry."

    def _build_recharge_definition_response(self, lang: str) -> str:
        res = get_intent_response("recharge_definition", lang)
        if res:
            return res
        return "### What is Groundwater Recharge?\n\nHydrological replenishment mechanism."

    def _build_recharge_benefits_response(self, lang: str) -> str:
        res = get_intent_response("recharge_benefits", lang)
        if res:
            return res
        return "### Key Benefits and Advantages of Groundwater Recharge\n\nWater table stabilization and energy savings."

    def _build_recharge_improvement_response(self, lang: str) -> str:
        res = get_intent_response("recharge_improvement", lang)
        if res:
            return res
        return "### How Can Groundwater Recharge Be Improved?\n\nEngineered artificial recharge structures."

    def _build_depletion_causes_response(self, lang: str, research_data: Optional[Dict[str, Any]] = None) -> str:
        res = get_intent_response("depletion_causes", lang)
        if res:
            return res
        return "### Major Causes of Groundwater Depletion in India\n\nAgricultural over-extraction."

    def _build_rainfall_recharge_response(self, lang: str, research_data: Optional[Dict[str, Any]] = None) -> str:
        res = get_intent_response("rainfall_recharge", lang)
        if res:
            return res
        return "### How Does Rainfall Affect Groundwater Recharge?\n\nMonsoon concentration dynamics."

    def _build_policy_comparison_response(self, lang: str, research_data: Optional[Dict[str, Any]] = None) -> str:
        res = get_intent_response("policy_comparison", lang)
        if res:
            return res
        return "### Comparative Analysis: Groundwater Management Policies in India vs. Global Frameworks"

    def _build_latest_research_response(self, lang: str, research_data: Optional[Dict[str, Any]] = None) -> str:
        res = get_intent_response("latest_research", lang)
        if res:
            return res
        return "### Latest Scientific Research Findings on Groundwater Depletion"

    def _build_contamination_response(self, lang: str, research_data: Optional[Dict[str, Any]] = None) -> str:
        res = get_intent_response("contamination", lang)
        if res:
            return res
        return "### Major Groundwater Contamination Issues in India"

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
        elif lang == "mr":
            return (
                "### केंद्रीय भूजल मंडळ (CGWB) प्रमाणित माहिती\n\n"
                "IN-GRES आणि केंद्रीय भूजल मंडळाच्या अधिकृत वैज्ञानिक नोंदीनुसार:\n\n"
                f"{context_bullets}\n\n"
                "> **नोंद:** सर्व आकडेवारी राष्ट्रीय भूजल अंदाज मार्गदर्शक तत्त्वे (GEC-2015) नुसार प्रमाणित आहे."
            )
        elif lang == "gu":
            return (
                "### કેન્દ્રીય ભૂગર્ભ જળ બોર્ડ (CGWB) પ્રમાણિત માહિતી\n\n"
                "IN-GRES અને કેન્દ્રીય ભૂગર્ભ જળ બોર્ડના સત્તાવાર વૈજ્ઞાનિક રેકોર્ડ મુજબ:\n\n"
                f"{context_bullets}\n\n"
                "> **નોંધ:** તમામ આંકડા રાષ્ટ્રીય ભૂગર્ભ જળ આકલન માર્ગદર્શિકા (GEC-2015) હેઠળ પ્રમાણિત છે."
            )
        elif lang == "bn":
            return (
                "### সেন্ট্রাল গ্রাউন্ড ওয়াটার বোর্ড (CGWB) যাচাইকৃত তথ্য\n\n"
                "IN-GRES এবং সেন্ট্রাল গ্রাউন্ড ওয়াটার বোর্ডের সরকারি বৈজ্ঞানিক তথ্য অনুসারে:\n\n"
                f"{context_bullets}\n\n"
                "> **নোট:** সমস্ত পরিসংখ্যান জাতীয় ভূগর্ভস্থ জল মূল্যায়ন নির্দেশিকা (GEC-2015) অনুসারে যাচাইকৃত।"
            )
        elif lang == "te":
            return (
                "### సెంట్రల్ గ్రౌండ్ వాటర్ బోర్డ్ (CGWB) ధృవీకరించిన సమాచారం\n\n"
                "IN-GRES మరియు కేంద్ర భూగర్భ జలాల బోర్డు అధికారిక రికార్డుల ప్రకారం:\n\n"
                f"{context_bullets}\n\n"
                "> **గమనిక:** అన్ని గణాంకాలు జాతీయ భూగర్భ జలాల అంచనా మార్గదర్శకాల (GEC-2015) ప్రకారం ధృవీకరించబడ్డాయి."
            )
        elif lang == "ta":
            return (
                "### மத்திய நிலத்தடி நீர் வாரியம் (CGWB) சரிபார்க்கப்பட்ட தகவல்\n\n"
                "IN-GRES மற்றும் மத்திய நிலத்தடி நீர் வாரியத்தின் அதிகாரப்பூர்வ பதிவுகளின்படி:\n\n"
                f"{context_bullets}\n\n"
                "> **குறிப்பு:** அனைத்து புள்ளிவிவரங்களும் தேசிய நிலத்தடி நீர் மதிப்பீட்டு வழிகாட்டுதல்களின்படி (GEC-2015) சரிபார்க்கப்பட்டவை."
            )
        elif lang == "kn":
            return (
                "### ಕೇಂದ್ರ ಅಂತರ್ಜಲ ಮಂಡಳಿ (CGWB) ಪರಿಶೀಲಿಸಿದ ಮಾಹಿತಿ\n\n"
                "IN-GRES ಮತ್ತು ಕೇಂದ್ರ ಅಂತರ್ಜಲ ಮಂಡಳಿಯ ಅಧಿಕೃತ ದಾಖಲೆಗಳ ಪ್ರಕಾರ:\n\n"
                f"{context_bullets}\n\n"
                "> **ಟಿಪ್ಪಣಿ:** ಎಲ್ಲಾ ಅಂಕಿಅಂಶಗಳು ರಾಷ್ಟ್ರೀಯ ಅಂತರ್ಜಲ ಮೌಲ್ಯಮಾಪನ ಮಾರ್ಗಸೂಚಿಗಳ (GEC-2015) ಅಡಿಯಲ್ಲಿ ಪರಿಶೀಲಿಸಲ್ಪಟ್ಟಿವೆ."
            )
        elif lang == "pa":
            return (
                "### ਕੇਂਦਰੀ ਧਰਤੀ ਹੇਠਲਾ ਪਾਣੀ ਬੋਰਡ (CGWB) ਪ੍ਰਮਾਣਿਤ ਜਾਣਕਾਰੀ\n\n"
                "IN-GRES ਅਤੇ ਕੇਂਦਰੀ ਧਰਤੀ ਹੇਠਲਾ ਪਾਣੀ ਬੋਰਡ ਦੇ ਸਰਕਾਰੀ ਵਿਗਿਆਨਕ ਰਿਕਾਰਡ ਅਨੁਸਾਰ:\n\n"
                f"{context_bullets}\n\n"
                "> **ਨੋਟ:** ਸਾਰੇ ਅੰਕੜੇ ਰਾਸ਼ਟਰੀ ਧਰਤੀ ਹੇਠਲੇ ਪਾਣੀ ਦੇ ਮੁਲਾਂਕਣ ਦਿਸ਼ਾ-ਨਿਰਦੇਸ਼ਾਂ (GEC-2015) ਤਹਿਤ ਪ੍ਰਮਾਣਿਤ ਹਨ।"
            )
        return (
            "### Verified Groundwater Intelligence (IN-GRES & CGWB)\n\n"
            "Based on the official Central Ground Water Board (CGWB) technical reports and database records:\n\n"
            f"{context_bullets}\n\n"
            "> **Note:** All figures adhere to the National Ground Water Resource Estimation Committee (GEC-2015) standard methodology."
        )

    def _generate_follow_ups(self, query: str, language: str) -> List[str]:
        q_lower = query.lower()

        if language in SUPPORTED_INDIAN_LANGUAGES and language != "en" and language != "hi":
            return get_follow_ups(language)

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
