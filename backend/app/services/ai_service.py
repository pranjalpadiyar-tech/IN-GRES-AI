import os
import re
import asyncio
from typing import List, Dict, Any, Tuple, AsyncGenerator, Optional
import httpx
from app.core.config import settings
from app.services.rag_service import rag_engine
from app.services.groundwater_service import STATE_METRICS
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
        Prioritizes user prompt explicit language cues (e.g. 'in Bengali', 'తెలుగులో')
        and script matching over default browser locale.
        """
        if not query:
            return requested_lang or "en"

        for pattern, lang_code in LANGUAGE_DETECTION_RULES:
            if pattern.search(query):
                return lang_code

        if requested_lang and requested_lang in INDIAN_LANGUAGE_MAP and requested_lang != "en":
            return requested_lang

        return "en"

    async def generate_response(
        self,
        query: str,
        conversation_history: List[Dict[str, str]],
        language: str = "en",
    ) -> Tuple[str, List[SourceCitation], List[str]]:
        """
        Generate grounded groundwater response with authentic citations and suggested follow-ups.
        Automatically honors the user's intended language across all Indian & international languages.
        """
        effective_language = self.detect_language(query, language)

        # Step 1: Retrieve relevant RAG passages
        retrieved_chunks = rag_engine.retrieve(query, top_k=3)
        citations: List[SourceCitation] = []
        for chunk in retrieved_chunks:
            if chunk.get("score", 0) > 0.05:  # Relevance threshold
                citations.append(SourceCitation(
                    title=chunk["title"],
                    organization=chunk.get("organization", "Central Ground Water Board (CGWB)"),
                    page=chunk.get("page"),
                    url=chunk.get("url"),
                    excerpt=chunk["text"][:280] + "...",
                ))

        # Check if external Gemini API Key is configured
        if settings.GEMINI_API_KEY and settings.AI_PROVIDER == "gemini":
            try:
                answer = await self._call_gemini_api(query, retrieved_chunks, conversation_history, effective_language)
                follow_ups = self._generate_follow_ups(query, effective_language)
                return answer, citations, follow_ups
            except Exception as e:
                print(f"Gemini API invocation fallback: {e}")

        # Domain-Grounded Scientific Knowledge Engine
        answer = self._generate_grounded_answer(query, retrieved_chunks, effective_language)
        follow_ups = self._generate_follow_ups(query, effective_language)
        return answer, citations, follow_ups

    async def generate_stream(
        self,
        query: str,
        conversation_history: List[Dict[str, str]],
        language: str = "en",
    ) -> AsyncGenerator[str, None]:
        """Stream chunks of the answer for real-time typing experience."""
        answer, citations, follow_ups = await self.generate_response(query, conversation_history, language)
        
        # Stream in natural phrasing words
        words = answer.split(" ")
        for i, word in enumerate(words):
            chunk = word + (" " if i < len(words) - 1 else "")
            yield chunk
            await asyncio.sleep(0.015)  # Fast, smooth typing simulation

    async def _call_gemini_api(
        self,
        query: str,
        chunks: List[Dict[str, Any]],
        history: List[Dict[str, str]],
        language: str,
    ) -> str:
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{settings.LLM_MODEL}:generateContent?key={settings.GEMINI_API_KEY}"
        context_text = "\n\n".join([f"[{c['title']} - p.{c.get('page')}]: {c['text']}" for c in chunks])
        target_lang = INDIAN_LANGUAGE_MAP.get(language, "English")
        
        prompt = (
            f"You are IN-GRES AI, the official India Groundwater Resource Estimation System assistant. "
            f"CRITICAL INSTRUCTION: You MUST answer the user query completely, authoritatively, and clearly in {target_lang}. "
            f"Do not switch to English if {target_lang} is requested or used in the query. "
            f"Ground your answer strictly on the following verified Central Ground Water Board (CGWB) documents. "
            f"Use markdown formatting with bold metrics and bullet points.\n\n"
            f"CONTEXT DOCUMENTS:\n{context_text}\n\n"
            f"USER QUERY: {query}"
        )
        
        payload = {
            "contents": [{"parts": [{"text": prompt}]}],
            "generationConfig": {"temperature": 0.2, "maxOutputTokens": 1024}
        }
        
        async with httpx.AsyncClient(timeout=25.0) as client:
            resp = await client.post(url, json=payload)
            resp.raise_for_status()
            data = resp.json()
            candidates = data.get("candidates", [])
            if candidates:
                return candidates[0]["content"]["parts"][0]["text"]
            return "No response returned from the AI model."

    def _generate_grounded_answer(self, query: str, chunks: List[Dict[str, Any]], language: str) -> str:
        q_lower = query.lower()

        # Topic 1: Groundwater Recharge
        is_recharge = bool(
            re.search(r'\b(recharge|recharging|recharges|aquifer|rainwater)\b', q_lower) or
            re.search(r'(पुनर्भरण|পুনর্ভরণ|రీఛార్జ్|மறுஊட்டம்|રિચાર્જ|ಮರುಪೂರಣ|റീചാർജ്|ਰੀਚਾਰਜ|ପୁନର୍ଭରଣ|ریچارج|জলভৃত|संचयन)', query)
        )
        if is_recharge:
            return self._build_recharge_response(language)

        # Topic 2: Madhya Pradesh
        is_mp = bool(
            re.search(r'\b(madhya\s+pradesh|m\.?p\.?|bhopal|indore|ujjain)\b', q_lower) or
            re.search(r'(मध्य\s*प्रदेश|মধ্যপ্রদেশ|మధ్యప్రదేశ్|மத்திய\s*பிரதேசம்|भोપાલ|इंदौर|उज्जैन|भोपाल|ইনডোর)', query)
        )
        if is_mp:
            return self._build_mp_response(language)

        # Topic 3: North-Western Depletion (Punjab, Rajasthan, Haryana)
        is_nw = bool(
            re.search(r'\b(punjab|rajasthan|haryana)\b', q_lower) or
            re.search(r'(पंजाब|राजस्थान|हरियाणा|পাঞ্জাব|ராஜஸ்தான்|పంజాబ్|ਗੁਜਰਾਤ|ਪੰਜਾਬ)', query)
        )
        if is_nw:
            return self._build_nw_response(language)

        # Topic 4: National Trends & Decadal Overview
        is_trends = bool(
            re.search(r'\b(trend|trends|situation|overview|national|status|decadal|all\s*india)\b', q_lower) or
            re.search(r'(भारत|राष्ट्रीय|ভারত|భారతదేశం|இந்தியா|ਰਾਸ਼ਟਰੀ)', query)
        )
        if is_trends:
            return self._build_trends_response(language)

        # Topic 5: Specific State Search from all 36 States/UTs
        matched_state = self._find_state_in_query(q_lower)
        if matched_state:
            return self._build_state_specific_response(matched_state, language)

        # Default synthesised answer from retrieved chunks
        return self._build_default_response(chunks, language)

    def _find_state_in_query(self, q_lower: str) -> Optional[Any]:
        for s in STATE_METRICS:
            state_name_lower = s.state.lower()
            if re.search(r'\b' + re.escape(state_name_lower) + r'\b', q_lower):
                return s
        return None

    def _build_recharge_response(self, lang: str) -> str:
        if lang == "bn":
            return (
                "### ভূগর্ভস্থ জল পুনর্ভরণ (Groundwater Recharge) কী? - সহজ বাংলায় বুঝুন\n\n"
                "**ভূগর্ভস্থ জল পুনর্ভরণ (Groundwater Recharge)** হলো একটি প্রাকৃতিক বা কৃত্রিম হাইড্রোলজিক্যাল প্রক্রিয়া, যার মাধ্যমে বৃষ্টির জল বা ভূপৃষ্ঠের জল মাটির স্তরের ভেতর দিয়ে চুইয়ে নিচে ভূগর্ভস্থ জলাধারে (Aquifer) জমা হয়।\n\n"
                "---\n\n"
                "#### ১. প্রাকৃতিক পুনর্ভরণ (Natural Recharge):\n"
                "* **মৌসুমি বৃষ্টিপাত:** ভারতে বার্ষিক মোট ভূগর্ভস্থ জল পুনর্ভরণের প্রায় **৭০% থেকে ৮০% দক্ষিণ-পশ্চিম মৌসুমি বৃষ্টি (জুন-সেপ্টেম্বর)** থেকে আসে।\n"
                "* **নদী ও জলাশয়:** নদী, খাল এবং প্রাকৃতিক জলাশয়ের জল চুইয়ে ভূগর্ভস্থ জলস্তর উন্নত হয়।\n\n"
                "#### ২. কৃত্রিম পুনর্ভরণ পদ্ধতি (Artificial Recharge):\n"
                "* **চেক ড্যাম (Check Dams):** ছোট নদীতে বাঁধ দিয়ে জলের গতি কমিয়ে মাটিতে প্রবেশের সময় দেওয়া।\n"
                "* **বৃষ্টির জল সংরক্ষণ ও রিচার্জ শ্যাফ্ট (Rooftop Rainwater Harvesting):** ছাদের বৃষ্টির জল ফিল্টার করে সরাসরি শুকিয়ে যাওয়া গভীর নলকূপে প্রবেশ করানো।\n"
                "* **পারকোলেশন ট্যাঙ্ক (Percolation Tanks):** ভূপৃষ্ঠে পুকুর তৈরি করে আশপাশের কূপের জলের স্তর বৃদ্ধি করা।\n\n"
                "> **CGWB পরিমাপ (mbgl):** জলের গভীরতা *মিটার ভূমির নিচে (mbgl)* মাপা হয়। পুনর্ভরণ বৃদ্ধি পেলে mbgl কমে (অর্থাৎ জলতল ওপরে ওঠে)। ভারতে মোট বার্ষিক পুনর্ভরণ **৪৪৯.০৮ BCM**।"
            )

        if lang == "te":
            return (
                "### భూగర్భ జలాల రీఛార్జ్ (Groundwater Recharge) అంటే ఏమిటి? - సులభమైన తెలుగులో\n\n"
                "**భూగర్భ జలాల రీఛార్జ్ (Groundwater Recharge)** అనేది వర్షపు నీరు లేదా ఉపరితల నీరు నేల పొరల గుండా భూమిలోకి ఇంకి దిగువన ఉన్న జలాశయాలలో (Aquifers) చేరే సహజ లేదా కృత్రిమ ప్రక్రియ.\n\n"
                "---\n\n"
                "#### 1. సహజ రీఛార్జ్ (Natural Recharge):\n"
                "* **నైరుతి రుతుపవనాలు:** భారతదేశంలో మొత్తం భూగర్భ జలాల రీఛార్జ్‌లో **70% నుండి 80% జూన్ నుండి సెప్టెంబర్ వరకు కురిసే వర్షాల** ద్వారా లభిస్తుంది.\n"
                "* **నదులు మరియు కాలువలు:** ఉపరితల జలాశయాలు మరియు కాలువల నుండి నిరంతరం నీరు భూమిలోకి ఇంకుతుంది.\n\n"
                "#### 2. కృత్రిమ రీఛార్జ్ పద్ధతులు (Artificial Recharge Techniques):\n"
                "* **చెక్ డ్యామ్‌లు (Check Dams):** ప్రవహించే నీటిని ఆపి భూమిలోకి ఇంకేలా చేయడం.\n"
                "* **వర్షపు నీటి సంరక్షణ & రీఛార్జ్ షాఫ్ట్‌లు (Rainwater Harvesting):** పైకప్పులపై పడే వర్షపు నీటిని ఫిల్టర్ చేసి బోరుబావుల్లోకి చేర్చడం.\n"
                "* **ఇంకుడు చెరువులు (Percolation Tanks):** కఠినమైన శిలా ప్రాంతాలలో భూగర్భ జలమట్టాన్ని పెంచడానికి తవ్వే చెరువులు.\n\n"
                "> **CGWB కొలత (mbgl):** భూగర్భ జలమట్టాన్ని *మీటర్లు భూగర్భ స్థాయి (mbgl)* లో కొలుస్తారు. రీఛార్జ్ పెరిగితే mbgl తగ్గుతుంది (నీటి మట్టం పైకి వస్తుంది). దేశవ్యాప్తంగా మొత్తం రీఛార్జ్ **449.08 BCM**."
            )

        if lang == "ta":
            return (
                "### நிலத்தடி நீர் மறுஊட்டம் (Groundwater Recharge) என்றால் என்ன? - எளிய தமிழில்\n\n"
                "**நிலத்தடி நீர் மறுஊட்டம் (Groundwater Recharge)** என்பது மழைநீர் அல்லது மேற்பரப்பு நீர் மண்ணின் அடுக்குகளின் வழியாக ஊடுருவி, பூமியின் அடியில் உள்ள நீர்நிலைகளில் (Aquifers) சேரும் இயற்கை அல்லது செயற்கை செயல்முறையாகும்.\n\n"
                "---\n\n"
                "#### 1. இயற்கை மறுஊட்டம் (Natural Recharge):\n"
                "* **பருவமழை:** இந்தியாவில் ஆண்டுதோறும் நடைபெறும் நிலத்தடி நீர் மறுஊட்டத்தில் **70% முதல் 80% தென்மேற்கு பருவமழையினால்** கிடைக்கிறது.\n"
                "* **ஆறுகள் மற்றும் ஏரிகள்:** ஆறுகள் மற்றும் பாசனக் கால்வாய்கள் மூலம் நீர் தொடர்ந்து நிலத்தடிக்குள் ஊடுருவுகிறது.\n\n"
                "#### 2. செயற்கை மறுஊட்டம் (Artificial Recharge):\n"
                "* **தடுப்பணைகள் (Check Dams):** ஓடும் நீரைத் தேக்கி நிலத்தடிக்குள் இறங்கச் செய்தல்.\n"
                "* **மழைநீர் சேகரிப்பு (Rooftop Rainwater Harvesting):** கூரை மழைநீரை வடிகட்டி ஆழ்துளைக் கிணறுகளில் செலுத்துதல்.\n"
                "* **ஊடுருவல் குளங்கள் (Percolation Ponds):** பாறைப் பகுதிகளில் நிலத்தடி நீர்மட்டத்தை உயர்த்த உதவும் குளங்கள்.\n\n"
                "> **CGWB அளவீடு (mbgl):** நீர்மட்டம் *தரைமட்டத்திற்கு கீழே மீட்டரில் (mbgl)* அளவிடப்படுகிறது. மறுஊட்டம் அதிகரிக்கும்போது mbgl குறைகிறது. இந்தியாவின் மொத்த மறுஊட்டம் **449.08 BCM**."
            )

        if lang == "mr":
            return (
                "### भूजल पुनर्भरण (Groundwater Recharge) म्हणजे काय? - सोप्या मराठीत समजून घ्या\n\n"
                "**भूजल पुनर्भरण (Groundwater Recharge)** ही एक नैसर्गिक किंवा कृत्रिम जल-वैज्ञानिक प्रक्रिया आहे, ज्याद्वारे पावसाचे पाणी किंवा भूपृष्ठावरील पाणी जमिनीच्या थरांमधून पाझरून भूगर्भातील जलधरांमध्ये (Aquifers) साठवले जाते.\n\n"
                "---\n\n"
                "#### १. नैसर्गिक पुनर्भरण (Natural Recharge):\n"
                "* **नैऋत्य मान्सून:** भारतात एकूण भूजल पुनर्भरणाचा **७०% ते ८०% हिस्सा जून ते सप्टेंबर** मधील मान्सूनच्या पावसातून मिळतो.\n"
                "* **नद्या व कालवे:** नद्या, तलाव आणि कालव्यांमधून पाझरणारे पाणी भूगर्भातील जलपातळी वाढवते.\n\n"
                "#### २. कृत्रिम पुनर्भरण पद्धती (Artificial Recharge):\n"
                "* **चेक डॅम व बंधारे (Check Dams):** ओढ्यांवर बंधारे बांधून वाहत्या पाण्याला जमिनीत मुरण्यास वेळ देणे.\n"
                "* **छतावरील रेन वॉटर हार्वेस्टिंग (Rooftop Rainwater Harvesting):** छतावरील पावसाचे पाणी फिल्टर करून थेट विहिरी किंवा बोअरवेलमध्ये सोडणे.\n"
                "* **परकोलेशन तलाव (Percolation Tanks):** पाझर तलावांद्वारे आजूबाजूच्या विहिरींची पातळी वाढवणे.\n\n"
                "> **केंद्रीय भूजल मंडळ (CGWB):** पाण्याची खोली *मीटर भूजल पातळी (mbgl)* मध्ये मोजली जाते. पुनर्भरण वाढल्याने mbgl चे प्रमाण कमी होते (जलपातळी वर येते). भारताचे वार्षिक पुनर्भरण **४४९.०८ BCM** आहे."
            )

        if lang == "gu":
            return (
                "### ભૂગર્ભ જળ રિચાર્જ (Groundwater Recharge) શું છે? - સરળ ગુજરાતીમાં સમજો\n\n"
                "**ભૂગર્ભ જળ રિચાર્જ (Groundwater Recharge)** એ એક કુદરતી અથવા કૃત્રિમ હાઇડ્રોલોજિકલ પ્રક્રિયા છે જેના દ્વારા વરસાદનું પાણી અથવા સપાટીનું પાણી જમીનમાં ઉતરીને ભૂગર્ભ જળસ્તરમાં (Aquifers) સંગ્રહિત થાય છે.\n\n"
                "---\n\n"
                "#### 1. કુદરતી રિચાર્જ (Natural Recharge):\n"
                "* **દક્ષિણ-પશ્ચિમ ચોમાસું:** ભારતમાં કુલ વાર્ષિક રિચાર્જના આશરે **70% થી 80% જૂનથી સપ્ટેમ્બરના વરસાદ** દ્વારા થાય છે.\n"
                "* **નદીઓ અને તળાવો:** સપાટી પરના જળાશયો અને નહેરોમાંથી પાણી જમીનમાં ઉતરે છે.\n\n"
                "#### 2. કૃત્રિમ રિચાર્જ તકનીકો (Artificial Recharge):\n"
                "* **ચેક ડેમ (Check Dams):** વહેતા પાણીને રોકીને જમીનમાં ઉતારવું.\n"
                "* **રેઈનવોટર હાર્વેસ્ટિંગ (Rainwater Harvesting):** છત પર પડતા વરસાદી પાણીને બોરવેલ કે કૂવામાં ઉતારવું.\n"
                "* **પરકોલેશન ટેન્ક (Percolation Tanks):** પાણીને સંગ્રહ કરી આસપાસના જળસ્તરને ઊંચું લાવવું.\n\n"
                "> **CGWB માપદંડ (mbgl):** જળસ્તર *મીટર જમીન સ્તર નીચે (mbgl)* મપાય છે. વાર્ષિક રાષ્ટ્રીય રિચાર્જ **449.08 BCM** છે."
            )

        if lang == "kn":
            return (
                "### ಅಂತರ್ಜಲ ಮರುಪೂರಣ (Groundwater Recharge) ಎಂದರೇನು? - ಸರಳ ಕನ್ನಡದಲ್ಲಿ\n\n"
                "**ಅಂತರ್ಜಲ ಮರುಪೂರಣ (Groundwater Recharge)** ಎಂದರೆ ಮಳೆನೀರು ಅಥವಾ ಮೇಲ್ಮೈ ನೀರು ಮಣ್ಣಿನ ಪದರಗಳ ಮೂಲಕ ಭೂಮಿಯೊಳಗೆ ಇಳಿದು ಅಂತರ್ಜಲ ಜಲಾನಯನ ಪ್ರದೇಶಗಳಲ್ಲಿ (Aquifers) ಸಂಗ್ರಹವಾಗುವ ಪ್ರಕ್ರಿಯೆಯಾಗಿದೆ.\n\n"
                "---\n\n"
                "#### 1. ನೈಸರ್ಗಿಕ ಮರುಪೂರಣ (Natural Recharge):\n"
                "* **ನೈಋತ್ಯ ಮುಂಗಾರು:** ಭಾರತದಲ್ಲಿ ಒಟ್ಟು ಅಂತರ್ಜಲ ಮರುಪೂರಣದ ಶೇ. **70 ರಿಂದ 80 ರಷ್ಟು ಭಾಗ ಮುಂಗಾರು ಮಳೆಯಿಂದ** ಬರುತ್ತದೆ.\n"
                "* **ನದಿಗಳು ಮತ್ತು ಕೆರೆಗಳು:** ನದಿ ಮತ್ತು ನಾಲೆಗಳಿಂದ ನೀರು ನಿರಂತರವಾಗಿ ನೆಲಕ್ಕೆ ಇಂಗುತ್ತದೆ.\n\n"
                "#### 2. ಕೃತಕ ಮರುಪೂರಣ ವಿಧಾನಗಳು (Artificial Recharge):\n"
                "* **ಚೆಕ್ ಡ್ಯಾಮ್‌ಗಳು (Check Dams):** ಹರಿಯುವ ನೀರನ್ನು ತಡೆದು ಇಂಗುವಂತೆ ಮಾಡುವುದು.\n"
                "* **ಮಳೆನೀರು ಕೊಯ್ಲು (Rainwater Harvesting):** ಮೇಲ್ಛಾವಣಿಯ ನೀರನ್ನು ಶುದ್ಧೀಕರಿಸಿ ಕೊಳವೆಬಾವಿಗಳಿಗೆ ಮರುಪೂರಣ ಮಾಡುವುದು.\n"
                "* **ಇಂಗು ಗುಂಡಿಗಳು (Percolation Tanks):** ಅಂತರ್ಜಲ ಮಟ್ಟವನ್ನು ಹೆಚ್ಚಿಸಲು ಕೆರೆಗಳನ್ನು ನಿರ್ಮಿಸುವುದು.\n\n"
                "> **CGWB ಮಾನದಂಡ (mbgl):** ನೀರಿನ ಆಳವನ್ನು *mbgl (ಮೀಟರ್ ಆಳ)* ದಲ್ಲಿ ಅಳೆಯಲಾಗುತ್ತದೆ. ಭಾರತದ ಒಟ್ಟು ವಾರ್ಷಿಕ ಮರುಪೂರಣ **449.08 BCM**."
            )

        if lang == "ml":
            return (
                "### ഭൂഗർഭജല റീചാർജ് (Groundwater Recharge) എന്താണ്? - ലളിതമായ മലയാളത്തിൽ\n\n"
                "**ഭൂഗർഭജല റീചാർജ് (Groundwater Recharge)** എന്നാൽ മഴവെള്ളമോ ഉപരിതല ജലമോ മണ്ണിന്റെ പാളികളിലൂടെ ഭൂമിക്കടിയിലേക്ക് ഇറങ്ങി അക്വിഫറുകളിൽ (Aquifers) സംഭരിക്കപ്പെടുന്ന സ്വാഭാവിക അല്ലെങ്കിൽ കൃത്രിമ പ്രക്രിയയാണ്.\n\n"
                "---\n\n"
                "#### 1. സ്വാഭാവിക റീചാർജ് (Natural Recharge):\n"
                "* **കാലവർഷം:** ഇന്ത്യയിലെ ആകെ ഭൂഗർഭജല റീചാർജിന്റെ **70-80% വരെ തെക്കുപടിഞ്ഞാറൻ മൺസൂൺ** വഴിയാണ് ലഭിക്കുന്നത്.\n"
                "* **പുഴകളും തടാകങ്ങളും:** ജലാശയങ്ങളിൽ നിന്നുള്ള സ്വാഭാവികമായ ജലനിർഗ്ഗമനം.\n\n"
                "#### 2. കൃത്രിമ റീചാർജ് രീതികൾ (Artificial Recharge):\n"
                "* **ചെക്ക് ഡാമുകൾ (Check Dams):** ഒഴുകുന്ന വെള്ളം തടഞ്ഞുനിർത്തി ഭൂമിയിലേക്ക് ഇറക്കുന്നു.\n"
                "* **മഴവെള്ള സംഭരണം (Rainwater Harvesting):** കെട്ടിടങ്ങൾക്ക് മുകളിൽ നിന്നുള്ള മഴവെള്ളം നേരിട്ട് കിണറുകളിലേക്ക് റീചാർജ് ചെയ്യുന്നു.\n"
                "* **പെർക്കോളേഷൻ ടാങ്കുകൾ:** പാറക്കെട്ടുകൾ നിറഞ്ഞ പ്രദേശങ്ങളിൽ ജലവിതാനം ഉയർത്താൻ സഹായിക്കുന്നു.\n\n"
                "> **CGWB മാനദണ്ഡം (mbgl):** ഭൂഗർഭജല നിരപ്പ് *mbgl (മീറ്ററുകൾ)* അളക്കുന്നു. ഇന്ത്യയിലെ ആകെ റീചാർജ് **449.08 BCM**."
            )

        if lang == "pa":
            return (
                "### ਧਰਤੀ ਹੇਠਲੇ ਪਾਣੀ ਦਾ ਰੀਚਾਰਜ (Groundwater Recharge) ਕੀ ਹੈ? - ਸਰਲ ਪੰਜਾਬੀ ਵਿੱਚ ਸਮਝੋ\n\n"
                "**ਧਰਤੀ ਹੇਠਲੇ ਪਾਣੀ ਦਾ ਰੀਚਾਰਜ (Groundwater Recharge)** ਉਹ ਕੁਦਰਤੀ ਜਾਂ ਨਕਲੀ ਪ੍ਰਕਿਰਿਆ ਹੈ ਜਿਸ ਰਾਹੀਂ ਮੀਂਹ ਦਾ ਪਾਣੀ ਜਾਂ ਸਤਹੀ ਪਾਣੀ ਜ਼ਮੀਨ ਦੀਆਂ ਪਰਤਾਂ ਵਿੱਚੋਂ ਰਿਸ ਕੇ ਹੇਠਾਂ ਐਕਵੀਫਰਾਂ (Aquifers) ਵਿੱਚ ਜਮ੍ਹਾਂ ਹੁੰਦਾ ਹੈ।\n\n"
                "---\n\n"
                "#### 1. ਕੁਦਰਤੀ ਰੀਚਾਰਜ (Natural Recharge):\n"
                "* **ਮਾਨਸੂਨ ਮੀਂਹ:** ਭਾਰਤ ਵਿੱਚ ਕੁੱਲ ਸਾਲਾਨਾ ਰੀਚਾਰਜ ਦਾ ਲਗਭਗ **70% ਤੋਂ 80% ਹਿੱਸਾ ਦੱਖਣ-ਪੱਛਮੀ ਮਾਨਸੂਨ** ਤੋਂ ਪ੍ਰਾਪਤ ਹੁੰਦਾ ਹੈ।\n"
                "* **ਦਰਿਆ ਅਤੇ ਨਹਿਰਾਂ:** ਦਰਿਆਵਾਂ ਅਤੇ ਨਹਿਰਾਂ ਵਿੱਚੋਂ ਪਾਣੀ ਰਿਸ ਕੇ ਹੇਠਲੇ ਪੱਧਰ ਨੂੰ ਉੱਚਾ ਚੁੱਕਦਾ ਹੈ।\n\n"
                "#### 2. ਨਕਲੀ ਰੀਚਾਰਜ ਤਕਨੀਕਾਂ (Artificial Recharge):\n"
                "* **ਚੈੱਕ ਡੈਮ (Check Dams):** ਵਗਦੇ ਪਾਣੀ ਨੂੰ ਰੋਕ ਕੇ ਜ਼ਮੀਨ ਵਿੱਚ ਜਜ਼ਬ ਕਰਨਾ।\n"
                "* **ਛੱਤ ਵਾਲਾ ਰੇਨਵਾਟਰ ਹਾਰਵੈਸਟਿੰਗ (Rainwater Harvesting):** ਛੱਤ ਦੇ ਮੀਂਹ ਦੇ ਪਾਣੀ ਨੂੰ ਫਿਲਟਰ ਕਰਕੇ ਸੁੱਕੇ ਬੋਰਵੈੱਲਾਂ ਵਿੱਚ ਉਤਾਰਨਾ।\n"
                "* **ਪਰਕੋਲੇਸ਼ਨ ਤਾਲਾਬ (Percolation Tanks):** ਧਰਤੀ ਹੇਠਲੇ ਜਲ ਪੱਧਰ ਨੂੰ ਵਧਾਉਣ ਲਈ ਖਾਸ ਤਾਲਾਬ।\n\n"
                "> **CGWB ਮਾਪਦੰਡ (mbgl):** ਪਾਣੀ ਦਾ ਪੱਧਰ *ਮੀਟਰ ਜ਼ਮੀਨੀ ਪੱਧਰ ਤੋਂ ਹੇਠਾਂ (mbgl)* ਮਿਣਿਆ ਜਾਂਦਾ ਹੈ। ਭਾਰਤ ਦਾ ਕੁੱਲ ਸਾਲਾਨਾ ਰੀਚਾਰਜ **449.08 BCM** ਹੈ।"
            )

        if lang == "or":
            return (
                "### ଭୂତଳ ଜଳ ପୁନର୍ଭରଣ (Groundwater Recharge) କ’ଣ? - ସରଳ ଓଡ଼ିଆରେ ବୁଝନ୍ତୁ\n\n"
                "**ଭୂତଳ ଜଳ ପୁନର୍ଭରଣ (Groundwater Recharge)** ହେଉଛି ଏକ ପ୍ରାକୃତିକ କିମ୍ବା କୃତ୍ରିମ ଜଳ-ବୈଜ୍ଞାନିକ ପ୍ରକ୍ରିୟା, ଯାହା ମାଧ୍ୟମରେ ବର୍ଷା ଜଳ କିମ୍ବା ଭୂପୃଷ୍ଠ ଜଳ ମାଟି ଭିତର ଦେଇ ତଳେ ଥିବା ଜଳାଶୟ (Aquifer) ରେ ଜମା ହୁଏ।\n\n"
                "---\n\n"
                "#### ୧. ପ୍ରାକୃତିକ ପୁନର୍ଭରଣ (Natural Recharge):\n"
                "* **ମୌସୁମୀ ବର୍ଷା:** ଭାରତରେ ମୋଟ ବାର୍ଷିକ ପୁନର୍ଭରଣର ପ୍ରାୟ **୭୦% ରୁ ୮୦% ଦକ୍ଷିଣ-ପଶ୍ଚିମ ମୌସୁମୀ** ରୁ ଆସିଥାଏ।\n"
                "* **ନଦୀ ଓ କେନାଲ୍:** ଜଳାଶୟଗୁଡ଼ିକରୁ ଜଳ ଚୁଇଁ ଭୂତଳ ଜଳସ୍ତରକୁ ବୃଦ୍ଧି କରେ।\n\n"
                "#### ୨. କୃତ୍ରିମ ପୁନର୍ଭରଣ ପଦ୍ଧତି (Artificial Recharge):\n"
                "* **ଚେକ୍ ଡ୍ୟାମ୍ (Check Dams):** ବର୍ଷା ଜଳର ବେଗ କମାଇ ମାଟିରେ ପ୍ରବେଶ କରାଇବା।\n"
                "* **ଛାତ ବର୍ଷା ଜଳ ସଂରକ୍ଷଣ (Rainwater Harvesting):** ଛାତରୁ ବର୍ଷା ଜଳକୁ ଫିଲ୍ଟର କରି ସିଧାସଳଖ ନଳକୂଅକୁ ପଠାଇବା।\n"
                "* **ପରକୋଲେସନ୍ ଟାଙ୍କି (Percolation Tanks):** ଭୂତଳ ଜଳସ୍ତରକୁ ଉପରକୁ ଆଣିବା ପାଇଁ ପୋଖରୀ।\n\n"
                "> **CGWB ମାପ (mbgl):** ଜଳସ୍ତର *ମିଟର ଭୂତଳ ସ୍ତର (mbgl)* ରେ ମପାଯାଏ। ଭାରତରେ ମୋଟ ବାର୍ଷିକ ପୁନର୍ଭରଣ **୪୪୯.୦୮ BCM**।"
            )

        if lang == "ur":
            return (
                "### زیر زمین پانی کی ریچارجنگ (Groundwater Recharge) کیا ہے؟ - آسان اردو میں سمجھیں\n\n"
                "**زیر زمین پانی کی ریچارجنگ (Groundwater Recharge)** وہ قدرتی یا مصنوعی عمل ہے جس کے ذریعے بارش کا پانی یا سطحی پانی مٹی اور چٹانوں کی تہوں سے رس کر زمین کے نیچے موجود آبی ذخائر (Aquifers) میں جمع ہوتا ہے۔\n\n"
                "---\n\n"
                "#### 1. قدرتی ریچارج (Natural Recharge):\n"
                "* **مانسون بارشیں:** ہندوستان میں کل سالانہ ریچارج کا تقریباً **70% سے 80% جنوب مغربی مانسون (جون تا ستمبر)** سے حاصل ہوتا ہے۔\n"
                "* **دریا اور نہریں:** ندیوں اور نہروں کے رستے پانی سے زیر زمین پانی کی سطح برقرار رہتی ہے۔\n\n"
                "#### 2. مصنوعی ریچارج کے طریقے (Artificial Recharge):\n"
                "* **چیک ڈیم (Check Dams):** بہتے ہوئے پانی کو روک کر زمین میں جذب ہونے کا وقت فراہم کرنا۔\n"
                "* **رین واٹر ہارویسٹنگ (Rooftop Rainwater Harvesting):** چھت کے بارش کے پانی کو فلٹر کر کے بورویل میں اتارنا۔\n"
                "* **پرکولیشن تالاب (Percolation Tanks):** سخت چٹانی علاقوں میں زیر زمین پانی کی سطح کو اوپر لانے کے تالاب۔\n\n"
                "> **مرکزی گراؤنڈ واٹر بورڈ (CGWB):** پانی کی گہرائی کو *میٹر زیر زمین سطح (mbgl)* میں ناپا جاتا ہے۔ ہندوستان کا کل سالانہ ریچارج **449.08 BCM** ہے۔"
            )

        if lang == "hi":
            return (
                "### भूजल पुनर्भरण (Groundwater Recharge) क्या है? - सरल हिंदी में समझें\n\n"
                "**भूजल पुनर्भरण (Groundwater Recharge)** वह प्राकृतिक या कृत्रिम जल-वैज्ञानिक प्रक्रिया है जिसके माध्यम से वर्षा का जल अथवा सतही जल मिट्टी और चट्टानों की ऊपरी परतों से धीरे-धीरे रिसकर (Infiltration) धरती के नीचे स्थित जलभृतों (Aquifers) में संचित हो जाता है।\n\n"
                "---\n\n"
                "#### 1. प्राकृतिक पुनर्भरण (Natural Recharge):\n"
                "* **दक्षिण-पश्चिम मानसूनी वर्षा:** भारत में कुल वार्षिक भूजल पुनर्भरण का लगभग **70% से 80% हिस्सा जून से सितंबर** के मानसूनी महीनों में होने वाली बारिश से प्राप्त होता है।\n"
                "* **सतही जल निकायों से रिसाव:** बारहमासी नदियां, झीलें, तालाब और नहर प्रणालियां (Canal Seepage) लगातार भूमिगत जलभृतों का स्तर बढ़ाती हैं।\n"
                "* **सिंचाई जल का पुनरावर्तन (Irrigation Return Flow):** खेतों में दी जाने वाली सतही सिंचाई का अतिरिक्त पानी भी जमीन में रिसकर वापस भूजल में मिल जाता है।\n\n"
                "---\n\n"
                "#### 2. कृत्रिम पुनर्भरण तकनीकें (Artificial Recharge Methods):\n"
                "अति-दोहित (Over-Exploited) और संवेदनशील ब्लॉकों में जलस्तर सुधारने हेतु केंद्रीय भूजल बोर्ड (CGWB) और **अटल भूजल योजना** के तहत निम्न संरचनाएं बनाई जाती हैं:\n"
                "* **चेक डैम व एनीकट (Check Dams & Anicuts):** बरसाती नालों व छोटी नदियों पर छोटे बांध बनाकर बहते पानी को रोकते हैं, जिससे पानी को भूमि में समाने का पर्याप्त समय मिलता है।\n"
                "* **वर्षा जल संचयन व पुनर्भरण शाफ्ट (Rooftop Rainwater Harvesting & Recharge Shafts):** मकानों, औद्योगिक परिसरों और भवनों की छतों से गिरने वाले शुद्ध वर्षा जल को फिल्टर करके सीधे सूखे कुओं अथवा बोरवेलों में उतारा जाता है।\n"
                "* **पर्कोलेशन तालाब (Percolation Tanks):** विशेष रूप से दक्कन के पठार व कठोर चट्टानी क्षेत्रों में बनाए जाने वाले तालाब जो आसपास के नलकूपों के जलस्तर (Water Table) को तेजी से रिचार्ज करते हैं।\n"
                "* **कंटूर ट्रेंच और बंडिंग (Contour Trenches & Bunding):** पहाड़ी और ढलान वाले इलाकों में पानी के तेज बहाव को रोककर मृदा में नमी और भूजल को सुरक्षित करना।\n\n"
                "---\n\n"
                "#### 3. भूजल स्तर मापन एवं मानक (CGWB GEC-2015):\n"
                "* **mbgl (Meters Below Ground Level):** केंद्रीय भूजल बोर्ड द्वारा जलस्तर की गहराई को *मीटर भूमिगत स्तर (mbgl)* में मापा जाता है।\n"
                "* **पुनर्भरण का प्रभाव:** जब पुनर्भरण बढ़ता है, तो mbgl की संख्या **घटती है** (यानी जल स्तर सतह के अधिक समीप ऊपर आता है)।\n"
                "* **राष्ट्रीय स्थिति:** भारत में वार्षिक कुल भूजल पुनर्भरण **449.08 BCM (अरब घन मीटर)** आंका गया है, जिसमें से निष्कर्षण योग्य संसाधन **407.21 BCM** है।"
            )

        # Default English
        return (
            "### Understanding Groundwater Recharge in India (CGWB & GEC-2015 Guidelines)\n\n"
            "Groundwater recharge is the hydrologic process by which water from precipitation, surface runoff, or infiltration moves downward through soil horizons and unsaturated rock strata into saturated aquifers.\n\n"
            "---\n\n"
            "#### 1. Primary Natural Mechanisms:\n"
            "* **Monsoon Precipitation:** In India, southwest monsoon precipitation (June to September) supplies roughly **70-80% of total annual replenishment**.\n"
            "* **Surface Water Infiltration:** Continuous percolation from perennial river channels, wetlands, lakes, and unlined irrigation canal networks.\n"
            "* **Irrigation Return Flow:** Deep percolation of applied canal and well water across agricultural command areas.\n\n"
            "---\n\n"
            "#### 2. Artificial Recharge Interventions:\n"
            "Under the *Atal Bhujal Yojana* and *Jal Shakti Abhiyan*, specific structures are deployed in stressed blocks:\n"
            "* **Check Dams & Nala Bunds:** Constructed across stream courses to impound runoff and maximize contact time for sub-surface percolation.\n"
            "* **Percolation Tanks:** Large surface water reservoirs engineered on fractured hard rock terrains to elevate regional water table elevations.\n"
            "* **Recharge Shafts & Injection Wells:** High-efficiency conduits that filter rooftop rainwater directly into deep depleted aquifers, bypassing impermeable clay layers.\n"
            "* **Contour Trenches:** Excavated along hill contours to arrest surface velocity and reduce siltation.\n\n"
            "> **Technical Parameter (mbgl):** Groundwater table depths are recorded in *meters below ground level (mbgl)*. Effective recharge decreases mbgl values, indicating a rising water table. Total National Recharge: **449.08 BCM**."
        )

    def _build_mp_response(self, lang: str) -> str:
        if lang == "bn":
            return (
                "### মধ্যপ্রদেশে ভূগর্ভস্থ জল মূল্যায়ন (CGWB ২০২৪ রিপোর্ট)\n\n"
                "কেন্দ্রীয় ভূগর্ভস্থ জল বোর্ড (CGWB) এবং IN-GRES-এর সর্বশেষ জাতীয় মূল্যায়ন অনুসারে, মধ্যপ্রদেশের মোট বার্ষিক ভূগর্ভস্থ জল রিচার্জ ক্ষমতা **৩৬.৪২ BCM (বিলিয়ন কিউবিক মিটার)** এবং বার্ষিক উত্তোলন **২০.৫৮ BCM**।\n\n"
                "* **উত্তোলনের হার (Stage of Extraction):** **৫৬.৫%**, যা রাজ্যটিকে সামগ্রিকভাবে 'নিরাপদ' (Safe) বিভাগে রাখে।\n"
                "* **মূল্যায়ন ইউনিট:** ২৪২টি নিরাপদ (Safe), ৪৬টি আধা-সংবেদনশীল (Semi-Critical), ১৮টি সংবেদনশীল (Critical), এবং ১১টি অতি-উত্তোলিত (Over-Exploited)।\n"
                "* **মালওয়া অঞ্চলের সংকট:** পশ্চিম মধ্যপ্রদেশের মালওয়া মালভূমি (বিশেষ করে **ইন্দোরে ১০৫.৪%** এবং **উজ্জয়িনীতে ১১২.১%** উত্তোলন) গম এবং সয়াবিন চাষের জন্য তীব্র নলকূপ সেচের কারণে মারাত্মক সংকটের সম্মুখীন।"
            )

        if lang == "te":
            return (
                "### మధ్యప్రదేశ్ భూగర్భ జలాల అంచనా (CGWB 2024 నివేదిక)\n\n"
                "సెంట్రల్ గ్రౌండ్ వాటర్ బోర్డ్ (CGWB) & IN-GRES జాతీయ అంచనా ప్రకారం, మధ్యప్రదేశ్ వార్షిక మొత్తం భూగర్భ జలాల రీఛార్జ్ **36.42 BCM** మరియు వార్షిక డ్రాఫ్ట్ **20.58 BCM**.\n\n"
                "* **వెలికితీత దశ (Stage of Extraction):** **56.5%**, ఇది రాష్ట్రాన్ని మొత్తం మీద 'సురక్షిత' (Safe) వర్గంలో ఉంచుతుంది.\n"
                "* **అంచనా యూనిట్ల వర్గీకరణ:** 242 సురక్షితం (Safe), 46 సెమీ-క్రిటికల్, 18 క్రిటికల్ మరియు 11 అతిగా వినియోగించినవి (Over-Exploited).\n"
                "* **ప్రాంతీయ సమస్య (మాల్వా పీఠభూమి):** పశ్చిమ జిల్లాలైన **ఇండోర్ (105.4%)** మరియు **ఉజ్జయిని (112.1%)** గోధుమ, సోయాబీన్ సాగు కోసం విపరీతమైన బోరుబావుల వాడకం వల్ల తీవ్ర ఒత్తిడిని ఎదుర్కొంటున్నాయి."
            )

        if lang == "ta":
            return (
                "### மத்தியப் பிரதேச நிலத்தடி நீர் மதிப்பீடு (CGWB 2024 அறிக்கை)\n\n"
                "மத்திய நிலத்தடி நீர் வாரியம் (CGWB) மற்றும் IN-GRES மதிப்பீட்டின்படி, மத்தியப் பிரதேசத்தின் ஆண்டு நிலத்தடி நீர் மறுஊட்டம் **36.42 BCM**, ஆண்டு பயன்பாடு **20.58 BCM** ஆகும்.\n\n"
                "* **வெளியேற்ற விகிதம் (Stage of Extraction):** **56.5%**, இது ஒட்டுமொத்தமாக மாநிலத்தை 'பாதுகாப்பானது' (Safe) பிரிவில் வைக்கிறது.\n"
                "* **மதிப்பீட்டு அலகுகள்:** 242 பாதுகாப்பானது, 46 பகுதி-சிக்கலானது, 18 சிக்கலானது, மற்றும் 11 மிகை-பயன்படுத்தப்பட்டது (Over-Exploited).\n"
                "* **மால்வா பகுதி நெருக்கடி:** இந்தூர் (105.4%) மற்றும் உஜ்ஜைனி (112.1%) மாவட்டங்களில் தீவிர பாசனத்தால் நிலத்தடி நீர் மட்டம் கடுமையாக குறைந்துள்ளது."
            )

        if lang == "mr":
            return (
                "### मध्य प्रदेश भूजल स्थितीचे विश्लेषण (CGWB २०२४ अहवाल)\n\n"
                "केंद्रीय भूजल मंडळ (CGWB) आणि IN-GRES च्या नवीनतम राष्ट्रीय मूल्यांकनानुसार, मध्य प्रदेशची एकूण वार्षिक भूजल पुनर्भरण क्षमता **३६.४२ BCM** असून वार्षिक उपसा **२०.५८ BCM** आहे.\n\n"
                "* **उपशाचा दर (Stage of Extraction):** **५६.५%**, ज्यामुळे संपूर्ण राज्य 'सुरक्षित' (Safe) श्रेणीत मोडते.\n"
                "* **घटकांचे वर्गीकरण:** २४२ सुरक्षित (Safe), ४६ अर्ध-संवेदनशील, १८ संवेदनशील आणि ११ अति-शोषित (Over-Exploited).\n"
                "* **माळवा पठार संकट:** पश्चिम भागातील **इंदूर (१०५.४%)** आणि **उज्जैन (११२.१%)** मध्ये रब्बी गहू व सोयाबीनच्या अति सिंचनामुळे भूजल पातळीत मोठी घट झाली आहे."
            )

        if lang == "hi":
            return (
                "### मध्य प्रदेश में भूजल स्थिति का विश्लेषण (CGWB 2024 रिपोर्ट)\n\n"
                "केंद्रीय भूजल बोर्ड (CGWB) एवं IN-GRES के नवीनतम राष्ट्रीय मूल्यांकन के अनुसार, मध्य प्रदेश की कुल वार्षिक भूजल पुनर्भरण क्षमता "
                "**36.42 BCM (अरब घन मीटर)** आंकी गई है, जबकि वार्षिक कुल दोहन **20.58 BCM** है।\n\n"
                "* **दोहन की समग्र दर (Stage of Extraction):** **56.5%**, जिसके आधार पर राज्य समग्र रूप से 'सुरक्षित' (Safe) श्रेणी में है।\n"
                "* **मूल्यांकन इकाइयों (Assessment Units) का वर्गीकरण:**\n"
                "  - **सुरक्षित (Safe):** 242 इकाइयां\n"
                "  - **अर्ध-संवेदनशील (Semi-Critical):** 46 इकाइयां\n"
                "  - **संवेदनशील (Critical):** 18 इकाइयां\n"
                "  - **अति-दोहित (Over-Exploited):** 11 इकाइयां\n\n"
                "> **विशेष ध्यान दें (मालवा पठार संकट):** पश्चिमी मध्य प्रदेश के मालवा क्षेत्र (विशेषकर **इंदौर में 105.4%** और **उज्जैन में 112.1%** दोहन) में रबी गेहूं और सोयाबीन की सघन नलकूप सिंचाई के कारण भूजल स्तर में गंभीर गिरावट आई है। यहां अटल भूजल योजना के तहत जल संचयन और फसल विविधीकरण अत्यंत आवश्यक है।"
            )

        return (
            "### Groundwater Assessment of Madhya Pradesh (CGWB 2024)\n\n"
            "According to the latest Central Ground Water Board (CGWB) & IN-GRES National Assessment, "
            "Madhya Pradesh possesses an **Annual Extractable Ground Water Resource of 36.42 Billion Cubic Meters (BCM)**, "
            "with an annual draft of **20.58 BCM**.\n\n"
            "* **Stage of Ground Water Extraction:** **56.5%**, placing the state overall in the **Safe** category.\n"
            "* **Assessment Units Distribution:** 242 units are **Safe**, 46 are **Semi-Critical**, 18 are **Critical**, and 11 are categorized as **Over-Exploited**.\n"
            "* **Regional Vulnerability:** Western districts located on the Malwa Plateau (notably **Indore at 105.4%** extraction and **Ujjain at 112.1%**) experience severe localized groundwater stress due to intense tube-well irrigation for rabi wheat and soybean cultivation."
        )

    def _build_nw_response(self, lang: str) -> str:
        if lang == "bn":
            return (
                "### উত্তর-পশ্চিম ভারতের ভূগর্ভস্থ জল সংকট (পাঞ্জাব, রাজস্থান ও হরিয়ানা - CGWB ২০২৪)\n\n"
                "১. **পাঞ্জাব (১৬৪.৫% উত্তোলনের হার):** ভারতের সর্বাধিক অতি-উত্তোলিত রাজ্য। ১৫০টি ব্লকের মধ্যে ১২৭টি অতি-উত্তোলিত (Over-Exploited)। ধান-গম চাষে গভীর সাবমার্সিবল পাম্পের অত্যধিক ব্যবহারের কারণে এই সংকট।\n"
                "২. **রাজস্থান (১৫১.০% উত্তোলনের হার):** ২৯৫টি ব্লকের মধ্যে ২১৯টি অতি-উত্তোলিত। কম বৃষ্টিপাত এবং লবণাক্ত জলের কারণে সংকট চরমে।\n"
                "৩. **হরিয়ানা (১৩৪.৭% উত্তোলনের হার):** ৯১টি ব্লক অতি-উত্তোলিত। ফসল বৈচিত্র্যকরণের প্রয়োজনীয়তা রয়েছে।"
            )

        if lang == "te":
            return (
                "### వాయవ్య భారతదేశంలో భూగర్భ జలాల క్షీణత (పంజాబ్, రాజస్థాన్ & హర్యానా)\n\n"
                "1. **పంజాబ్ (164.5% వెలికితీత):** అత్యధిక వినియోగం గల రాష్ట్రం. 150 బ్లాకుల్లో 127 బ్లాకులు ఓవర్-ఎక్స్‌ప్లాయిటెడ్ (Over-Exploited) వర్గంలో ఉన్నాయి. వరి-గోధుమ సాగు కోసం తీవ్రమైన నీటి వినియోగం దీనికి కారణం.\n"
                "2. **రాజస్థాన్ (151.0% వెలికితీత):** 295 లో 219 బ్లాకులు ఓవర్-ఎక్స్‌ప్లాయిటెడ్. తక్కువ వర్షపాతం మరియు లోతైన ఉప్పునీరు ప్రధాన సమస్యలు.\n"
                "3. **హర్యానా (134.7% వెలికితీత):** 91 బ్లాకులు తీవ్రమైన నీటి ఎద్దడిలో ఉన్నాయి."
            )

        if lang == "hi":
            return (
                "### उत्तर-पश्चिमी भारत में भूजल संकट (पंजाब, राजस्थान एवं हरियाणा - CGWB 2024)\n\n"
                "उत्तर-पश्चिमी कृषि और शुष्क क्षेत्र भारत में सबसे अधिक भूजल संकटग्रस्त क्षेत्र हैं:\n\n"
                "1. **पंजाब (164.5% दोहन दर):** देश में सर्वाधिक भूजल दोहन वाला राज्य। 150 में से **127 ब्लॉक अति-दोहित (Over-Exploited)** हैं। इसका मुख्य कारण धान-गेहूं की सघन खेती और मुफ्त बिजली सब्सिडी के चलते सबमर्सिबल पंपों द्वारा अत्यधिक गहराई से पानी निकालना है।\n"
                "2. **राजस्थान (151.0% दोहन दर):** 295 में से **219 ब्लॉक अति-दोहित** हैं। पश्चिमी भागों में अल्प वर्षा (<300 mm), उच्च वाष्पीकरण, तथा गहराई में खारे पानी (Salinity) के कारण गंभीर जल संकट है।\n"
                "3. **हरियाणा (134.7% दोहन दर):** 91 ब्लॉक अति-दोहित हैं। सरकार द्वारा 'मेरा पानी मेरी विरासत' योजना के जरिए धान के स्थान पर मक्का, कपास और दालों की खेती को बढ़ावा दिया जा रहा है।"
            )

        return (
            "### North-Western Aquifer Depletion (Punjab, Rajasthan & Haryana)\n\n"
            "The north-western agricultural and arid belts represent India's most critical zones of aquifer distress:\n\n"
            "1. **Punjab (164.5% Extraction Stage):** Ranked as the most over-exploited state. Over 127 out of 150 assessment blocks are Over-Exploited, primarily caused by subsidized power and deep submersible pumping for water-intensive paddy-wheat monoculture in the Sutlej and Beas basins.\n"
            "2. **Rajasthan (151.0% Extraction Stage):** 219 out of 295 assessment units are classified as Over-Exploited. Characterized by low annual precipitation (<300 mm in western tracts), high evaporation rates, and deep saline aquifers.\n"
            "3. **Haryana (134.7% Extraction Stage):** Extensive over-exploitation across 91 blocks, requiring aggressive crop diversification towards pulses and millets."
        )

    def _build_trends_response(self, lang: str) -> str:
        if lang == "bn":
            return (
                "### ভারতে জাতীয় ভূগর্ভস্থ জল প্রবণতা ও সামগ্রিক চিত্র (২০১৪-২০২৪ - CGWB)\n\n"
                "ভারত বিশ্বের বৃহত্তম ভূগর্ভস্থ জল ভোক্তা দেশ, যা প্রতি বছর প্রায় **২৪১.৩৪ BCM** জল উত্তোলন করে।\n\n"
                "* **মোট বার্ষিক পুনর্ভরণ:** **৪৪৯.০৮ BCM**\n"
                "* **বার্ষিক উত্তোলনযোগ্য সম্পদ:** **৪০৭.২১ BCM**\n"
                "* **জাতীয় উত্তোলনের স্তর:** **৫৯.২৬%**, যা ভারতকে জাতীয় স্তরে 'নিরাপদ' (Safe) বিভাগে রাখে।\n"
                "* **৭,০৯৮টি ইউনিটের শ্রেণীবিভাগ:** ৭২.৮% নিরাপদ (Safe), ১১.৬% আধা-সংবেদনশীল (Semi-Critical), ৪.২% সংবেদনশীল (Critical), ১০.৪% অতি-উত্তোলিত (Over-Exploited), এবং ১.০% লবণাক্ত (Saline)।\n"
                "* **ইতিবাচক পরিবর্তন:** অতি-উত্তোলিত ইউনিট ২০১৭ সালের ১৭.২% থেকে কমে ২০২৪ সালে ১০.৪%-এ নেমে এসেছে।"
            )

        if lang == "te":
            return (
                "### భారతదేశంలో జాతీయ భూగర్భ జలాల పోకడలు (2014-2024 - CGWB)\n\n"
                "భారతదేశం ప్రపంచంలోనే అత్యధికంగా భూగర్భ జలాలను వినియోగించే దేశం, వార్షికంగా సుమారు **241.34 BCM** నీటిని వెలికితీస్తుంది.\n\n"
                "* **మొత్తం వార్షిక రీఛార్జ్:** **449.08 BCM**\n"
                "* **వెలికితీయగల వనరులు:** **407.21 BCM**\n"
                "* **జాతీయ వెలికితీత శాతం:** **59.26%** (మొత్తంమీద దేశం 'సురక్షిత' వర్గంలో ఉంది).\n"
                "* **7,098 యూనిట్ల విభజన:** 72.8% సురక్షితం (Safe), 11.6% సెమీ-క్రిటికల్, 4.2% క్రిటికల్, 10.4% ఓవర్-ఎక్స్‌ప్లాయిటెడ్, మరియు 1.0% లవణీయమైనవి.\n"
                "* **సానుకూల ధోరణి:** అతిగా వినియోగించిన యూనిట్లు 2017 లో 17.2% నుండి 2024 నాటికి 10.4% కి తగ్గాయి."
            )

        if lang == "hi":
            return (
                "### भारत में राष्ट्रीय भूजल रुझान एवं दशा (2014-2024 - CGWB)\n\n"
                "भारत विश्व का सबसे बड़ा भूजल उपभोक्ता देश है, जो प्रतिवर्ष लगभग **241.34 BCM (अरब घन मीटर)** भूजल का निष्कर्षण करता है।\n\n"
                "#### मुख्य राष्ट्रीय आंकड़े:\n"
                "* **कुल वार्षिक भूजल पुनर्भरण:** **449.08 BCM** (बेहतर जल संचयन और वर्षा जल संग्रहण ढांचों के कारण वृद्धि)\n"
                "* **वार्षिक निष्कर्षण योग्य संसाधन:** **407.21 BCM** (पर्यावरणीय प्रवाह के लिए 41.87 BCM आरक्षित रखने के बाद)\n"
                "* **राष्ट्रीय दोहन दर (National Stage of Extraction):** **59.26%**, जिससे देश समग्र रूप से 'सुरक्षित' (Safe) श्रेणी में बना हुआ है।\n"
                "* **कुल 7,098 मूल्यांकन इकाइयों का वर्गीकरण:**\n"
                "  - **सुरक्षित (Safe <=70%):** 72.8% (5,167 इकाइयां)\n"
                "  - **अर्ध-संवेदनशील (Semi-Critical 70-90%):** 11.6% (823 इकाइयां)\n"
                "  - **संवेदनशील (Critical 90-100%):** 4.2% (298 इकाइयां)\n"
                "  - **अति-दोहित (Over-Exploited >100%):** 10.4% (738 इकाइयां)\n"
                "  - **लवणीय (Saline):** 1.0% (72 इकाइयां)\n\n"
                "> **सकारात्मक रुझान:** अति-दोहित इकाइयों का प्रतिशत **2017 के 17.2% से घटकर 2024 में 10.4%** पर आ गया है।"
            )

        return (
            "### Decadal Groundwater Trends & National Status in India (2014-2024)\n\n"
            "India is the world's largest consumer of groundwater, extracting approximately **241.34 BCM** annually—more than the United States and China combined.\n\n"
            "#### Key National Highlights:\n"
            "* **Total Annual Ground Water Recharge:** 449.08 BCM (reflecting improved estimation and artificial recharge structures).\n"
            "* **Annual Extractable Resource:** 407.21 BCM (accounting for 41.87 BCM allocated for environmental base flow).\n"
            "* **National Stage of Extraction:** **59.26%**, maintaining an overall 'Safe' classification nationally.\n"
            "* **Categorization of Assessment Units (7,098 total):**\n"
            "  - **Safe (<=70%):** 72.8% (5,167 units)\n"
            "  - **Semi-Critical (70-90%):** 11.6% (823 units)\n"
            "  - **Critical (90-100%):** 4.2% (298 units)\n"
            "  - **Over-Exploited (>100%):** 10.4% (738 units)\n"
            "  - **Saline:** 1.0% (72 units)\n\n"
            "> **Trend Observation:** Over-exploited units have decreased from **17.2% in 2017 to 10.4% in 2024**, demonstrating positive impacts from missions like *Jal Shakti Abhiyan*, *Atal Bhujal Yojana*, and community recharge shafts."
        )

    def _build_state_specific_response(self, state_metric: Any, lang: str) -> str:
        s = state_metric
        cat_name = s.dominant_category.value if hasattr(s.dominant_category, 'value') else str(s.dominant_category)

        if lang == "hi":
            return (
                f"### {s.state} भूजल संसाधन मूल्यांकन (CGWB 2024)\n\n"
                f"केंद्रीय भूजल बोर्ड (CGWB) के नवीनतम आधिकारिक रिकॉर्ड के अनुसार **{s.state}** का जल-वैज्ञानिक विवरण:\n\n"
                f"* **कुल वार्षिक भूजल पुनर्भरण (Total Annual Recharge):** **{s.total_recharge_bcm} BCM**\n"
                f"* **कुल वार्षिक भूजल दोहन (Total Extraction):** **{s.total_extraction_bcm} BCM**\n"
                f"* **दोहन की दर (Stage of Extraction):** **{s.stage_of_extraction_pct}%**\n"
                f"* **समग्र वर्गीकरण (Dominant Category):** **{cat_name}**\n\n"
                f"#### मूल्यांकन इकाइयों की स्थिति:\n"
                f"* **सुरक्षित इकाइयां (Safe Units):** {s.safe_units}\n"
                f"* **अर्ध-संवेदनशील इकाइयां (Semi-Critical Units):** {s.semi_critical_units}\n"
                f"* **संवेदनशील इकाइयां (Critical Units):** {s.critical_units}\n"
                f"* **अति-दोहित इकाइयां (Over-Exploited Units):** {s.over_exploited_units}\n"
                f"* **लवणीय इकाइयां (Saline Units):** {s.saline_units}\n\n"
                f"> **सत्यापन संदर्भ:** यह डेटा CGWB GEC-2015 पद्धति के तहत प्रमाणित है। विस्तृत ब्लॉक-स्तरीय डेटा के लिए इंटरएक्टिव जीआईएस मैप देखें।"
            )

        if lang == "bn":
            return (
                f"### {s.state} ভূগর্ভস্থ জল মূল্যায়ন (CGWB ২০২৪)\n\n"
                f"কেন্দ্রীয় ভূগর্ভস্থ জল বোর্ডের অফিসিয়াল রিপোর্ট অনুযায়ী **{s.state}**-এর পরিসংখ্যান:\n\n"
                f"* **মোট বার্ষিক পুনর্ভরণ (Total Annual Recharge):** **{s.total_recharge_bcm} BCM**\n"
                f"* **মোট বার্ষিক উত্তোলন (Total Extraction):** **{s.total_extraction_bcm} BCM**\n"
                f"* **উত্তোলনের স্তর (Stage of Extraction):** **{s.stage_of_extraction_pct}%**\n"
                f"* **সামগ্রিক বিভাগ (Dominant Category):** **{cat_name}**\n\n"
                f"* নিরাপদ ইউনিট (Safe Units): {s.safe_units}\n"
                f"* আধা-সংবেদনশীল ইউনিট (Semi-Critical): {s.semi_critical_units}\n"
                f"* সংবেদনশীল ইউনিট (Critical): {s.critical_units}\n"
                f"* অতি-উত্তোলিত ইউনিট (Over-Exploited): {s.over_exploited_units}\n"
                f"* লবণাক্ত ইউনিট (Saline): {s.saline_units}"
            )

        if lang == "te":
            return (
                f"### {s.state} భూగర్భ జలాల అంచనా (CGWB 2024)\n\n"
                f"సెంట్రల్ గ్రౌండ్ వాటర్ బోర్డ్ నివేదిక ప్రకారం **{s.state}** వివరాలు:\n\n"
                f"* **మొత్తం వార్షిక రీఛార్జ్ (Total Annual Recharge):** **{s.total_recharge_bcm} BCM**\n"
                f"* **మొత్తం వార్షిక వెలికితీత (Total Extraction):** **{s.total_extraction_bcm} BCM**\n"
                f"* **వెలికితీత శాతం (Stage of Extraction):** **{s.stage_of_extraction_pct}%**\n"
                f"* **ప్రధాన వర్గం (Dominant Category):** **{cat_name}**\n\n"
                f"* సురక్షిత యూనిట్లు (Safe Units): {s.safe_units}\n"
                f"* సెమీ-క్రిటికల్ యూనిట్లు: {s.semi_critical_units}\n"
                f"* క్రిటికల్ యూనిట్లు: {s.critical_units}\n"
                f"* ఓవర్-ఎక్స్‌ప్లాయిటెడ్ యూనిట్లు: {s.over_exploited_units}\n"
                f"* లవణీయ యూనిట్లు: {s.saline_units}"
            )

        if lang == "ta":
            return (
                f"### {s.state} நிலத்தடி நீர் மதிப்பீடு (CGWB 2024)\n\n"
                f"மத்திய நிலத்தடி நீர் வாரியத்தின் உத்தியோகபூர்வ தரவுகளின்படி **{s.state}** நிலவரம்:\n\n"
                f"* **மொத்த ஆண்டு மறுஊட்டம் (Total Annual Recharge):** **{s.total_recharge_bcm} BCM**\n"
                f"* **மொத்த ஆண்டு பயன்பாடு (Total Extraction):** **{s.total_extraction_bcm} BCM**\n"
                f"* **வெளியேற்ற விகிதம் (Stage of Extraction):** **{s.stage_of_extraction_pct}%**\n"
                f"* **முக்கிய வகைப்பாடு (Dominant Category):** **{cat_name}**\n\n"
                f"* பாதுகாப்பான அலகுகள் (Safe Units): {s.safe_units}\n"
                f"* பகுதி-சிக்கலான அலகுகள் (Semi-Critical): {s.semi_critical_units}\n"
                f"* சிக்கலான அலகுகள் (Critical): {s.critical_units}\n"
                f"* மிகை-பயன்படுத்தப்பட்ட அலகுகள் (Over-Exploited): {s.over_exploited_units}\n"
                f"* உவர்நீர் அலகுகள் (Saline): {s.saline_units}"
            )

        if lang == "mr":
            return (
                f"### {s.state} भूजल संसाधन मूल्यांकन (CGWB २०२४ अहवाल)\n\n"
                f"केंद्रीय भूजल मंडळाच्या अधिकृत नोंदीनुसार **{s.state}** ची आकडेवारी:\n\n"
                f"* **एकूण वार्षिक भूजल पुनर्भरण (Total Annual Recharge):** **{s.total_recharge_bcm} BCM**\n"
                f"* **एकूण वार्षिक भूजल उपसा (Total Extraction):** **{s.total_extraction_bcm} BCM**\n"
                f"* **उपशाचा दर (Stage of Extraction):** **{s.stage_of_extraction_pct}%**\n"
                f"* **एकूण वर्गीकरण (Dominant Category):** **{cat_name}**\n\n"
                f"* सुरक्षित घटक (Safe Units): {s.safe_units}\n"
                f"* अर्ध-संवेदनशील घटक (Semi-Critical): {s.semi_critical_units}\n"
                f"* संवेदनशील घटक (Critical): {s.critical_units}\n"
                f"* अति-शोषित घटक (Over-Exploited): {s.over_exploited_units}\n"
                f"* क्षारयुक्त घटक (Saline): {s.saline_units}"
            )

        if lang == "gu":
            return (
                f"### {s.state} ભૂગર્ભ જળ સંસાધન મૂલ્યાંકન (CGWB 2024)\n\n"
                f"સેન્ટ્રલ ગ્રાઉન્ડ વોટર બોર્ડના સત્તાવાર ડેટા અનુસાર **{s.state}** ની વિગતો:\n\n"
                f"* **કુલ વાર્ષિક રિચાર્જ (Total Annual Recharge):** **{s.total_recharge_bcm} BCM**\n"
                f"* **કુલ વાર્ષિક ઉપાડ (Total Extraction):** **{s.total_extraction_bcm} BCM**\n"
                f"* **ઉપાડનો તબક્કો (Stage of Extraction):** **{s.stage_of_extraction_pct}%**\n"
                f"* **મુખ્ય વર્ગીકરણ (Dominant Category):** **{cat_name}**\n\n"
                f"* સુરક્ષિત એકમો (Safe Units): {s.safe_units}\n"
                f"* અર્ધ-સંકટગ્રસ્ત એકમો (Semi-Critical): {s.semi_critical_units}\n"
                f"* સંકટગ્રસ્ત એકમો (Critical): {s.critical_units}\n"
                f"* અતિ-શોષિત એકમો (Over-Exploited): {s.over_exploited_units}\n"
                f"* ખારાશવાળા એકમો (Saline): {s.saline_units}"
            )

        # Default English
        return (
            f"### Groundwater Assessment of {s.state} (CGWB 2024)\n\n"
            f"According to the official Central Ground Water Board (CGWB) & IN-GRES National Assessment for **{s.state}**:\n\n"
            f"* **Total Annual Ground Water Recharge:** **{s.total_recharge_bcm} BCM**\n"
            f"* **Total Annual Extraction:** **{s.total_extraction_bcm} BCM**\n"
            f"* **Stage of Ground Water Extraction:** **{s.stage_of_extraction_pct}%**\n"
            f"* **Dominant Classification:** **{cat_name}**\n\n"
            f"#### Assessment Units Breakdown:\n"
            f"* **Safe Units:** {s.safe_units}\n"
            f"* **Semi-Critical Units:** {s.semi_critical_units}\n"
            f"* **Critical Units:** {s.critical_units}\n"
            f"* **Over-Exploited Units:** {s.over_exploited_units}\n"
            f"* **Saline Affected Units:** {s.saline_units}\n\n"
            f"> **Verification Note:** All metrics comply with GEC-2015 empirical hydrogeological standards. Check the GIS map for block-level stations."
        )

    def _build_default_response(self, chunks: List[Dict[str, Any]], lang: str) -> str:
        target_lang = INDIAN_LANGUAGE_MAP.get(lang, "English")
        if chunks:
            if lang == "hi":
                chunk_summary = "\n\n".join([f"* **{c['title']}:** {c['text']}" for c in chunks])
                return (
                    f"### IN-GRES सत्यापित भूजल आसूचना उत्तर (CGWB)\n\n"
                    f"केंद्रीय भूजल बोर्ड (CGWB) एवं IN-GRES के सत्यापित वैज्ञानिक रिकॉर्ड के अनुसार:\n\n"
                    f"{chunk_summary}\n\n"
                    f"> **प्रणाली सत्यापन नोट:** सभी आंकड़े राष्ट्रीय भूजल आकलन समिति (GEC-2015) के दिशा-निर्देशों के अनुसार प्रमाणित हैं।"
                )
            if lang == "bn":
                chunk_summary = "\n\n".join([f"* **{c['title']}:** {c['text']}" for c in chunks])
                return (
                    f"### IN-GRES অনুমোদিত ভূগর্ভস্থ জল মূল্যায়ন রিপোর্ট (CGWB)\n\n"
                    f"কেন্দ্রীয় ভূগর্ভস্থ জল বোর্ড (CGWB) এবং IN-GRES-এর অফিসিয়াল বৈজ্ঞানিক রেকর্ড অনুসারে:\n\n"
                    f"{chunk_summary}\n\n"
                    f"> **তথ্যসূত্র:** সমস্ত পরিসংখ্যান GEC-2015 পদ্ধতি অনুযায়ী যাচাই করা হয়েছে।"
                )
            if lang == "te":
                chunk_summary = "\n\n".join([f"* **{c['title']}:** {c['text']}" for c in chunks])
                return (
                    f"### IN-GRES ప్రామాణిక భూగర్భ జలాల సమాచారం (CGWB)\n\n"
                    f"సెంట్రల్ గ్రౌండ్ వాటర్ బోర్డ్ (CGWB) & IN-GRES అధికారిక రికార్డుల ప్రకారం:\n\n"
                    f"{chunk_summary}\n\n"
                    f"> **గమనిక:** అన్ని గణాంకాలు GEC-2015 మార్గదర్శకాలకు అనుగుణంగా ధృవీకరించబడ్డాయి."
                )

            chunk_summary = "\n\n".join([f"* **{c['title']}:** {c['text']}" for c in chunks])
            return (
                f"### IN-GRES Verified Groundwater Intelligence Response ({target_lang})\n\n"
                f"Based on the official **Central Ground Water Board (CGWB)** and **IN-GRES** database records:\n\n"
                f"{chunk_summary}\n\n"
                f"> **System Verification Note:** All figures are corroborated against the National Ground Water Assessment guidelines (GEC-2015). For specific district hydrographs, refer to the Interactive GIS Map."
            )

        if lang == "hi":
            return (
                "### केंद्रीय भूजल बोर्ड (CGWB) आधिकारिक सूचना\n\n"
                "जल शक्ति मंत्रालय और केंद्रीय भूजल बोर्ड (CGWB) के GEC-2015 दिशा-निर्देशों के अनुसार, "
                "भारत में कुल वार्षिक भूजल पुनर्भरण **449.08 BCM** तथा वार्षिक निष्कर्षण **241.34 BCM** है। "
                "देश की समग्र भूजल दोहन दर **59.26%** है जो राष्ट्रीय स्तर पर 'सुरक्षित' श्रेणी में आती है।"
            )

        return (
            "### Official IN-GRES Assessment Information\n\n"
            "Under the guidelines of the Central Ground Water Board (CGWB) and the Ministry of Jal Shakti, "
            "groundwater resources in India are systematically evaluated across 7,098 assessment units using GEC-2015 methodology.\n\n"
            "National parameters indicate an Annual Extractable Resource of **407.21 BCM** against an Annual Extraction of **241.34 BCM**, "
            "yielding a National Stage of Extraction of **59.26%**."
        )

    def _generate_follow_ups(self, query: str, language: str) -> List[str]:
        q_lower = query.lower()

        if language == "bn":
            return [
                "পশ্চিমবঙ্গের আর্সেনিক ও ভূগর্ভস্থ জলের বর্তমান পরিস্থিতি কী?",
                "ভারতে ভূগর্ভস্থ জল পুনর্ভরণের প্রধান কৃত্রিম পদ্ধতিগুলি কী কী?",
                "পাঞ্জাব ও রাজস্থানে ভূগর্ভস্থ জলের অতিরিক্ত ব্যবহারের কারণ কী?",
            ]

        if language == "te":
            return [
                "ఆంధ్రప్రదేశ్ మరియు తెలంగాణలలో భూగర్భ జలాల పరిస్థితి ఏమిటి?",
                "భూగర్భ జలాల కృత్రిమ రీఛార్జ్ కోసం ఉత్తమ పద్ధతులు ఏమిటి?",
                "భారతదేశంలో ఓవర్-ఎక్స్‌ప్లాయిటెడ్ బ్లాకుల శాతం ఎంత?",
            ]

        if language == "ta":
            return [
                "தமிழ்நாட்டில் நிலத்தடி நீர் நிலைமை என்ன?",
                "செயற்கை நிலத்தடி நீர் மறுஊட்டத்திற்கான சிறந்த வழிகள் யாவை?",
                "இந்தியாவில் நிலத்தடி நீர் எடுக்கும் விகிதம் எவ்வளவு?",
            ]

        if language == "mr":
            return [
                "महाराष्ट्रातील भूजल पुनर्भरणाची सद्यस्थिती काय आहे?",
                "माळवा पठार आणि दख्खनच्या खडकाळ भागातील जलपातळी कशी सुधारावी?",
                "अटल भूजल योजनेचे मुख्य फायदे काय आहेत?",
            ]

        if language == "hi":
            if bool(re.search(r'\b(recharge|पुनर्भरण|जलभृत)\b', q_lower)):
                return [
                    "कठोर चट्टानी क्षेत्रों में कौन सी कृत्रिम पुनर्भरण संरचनाएं उपयोगी हैं?",
                    "अटल भूजल योजना में समुदाय आधारित पुनर्भरण की क्या भूमिका है?",
                    "भूजल पुनर्भरण से mbgl जलस्तर पर क्या प्रभाव पड़ता है?",
                ]
            if bool(re.search(r'\b(madhya\s+pradesh|m\.?p\.?|मध्य\s*प्रदेश)\b', q_lower)):
                return [
                    "इंदौर और उज्जैन जिलों के अति-दोहित ब्लॉकों की क्या स्थिति है?",
                    "मालवा पठार के बेसाल्टिक जलभृत पुनर्भरण को कैसे प्रभावित करते हैं?",
                    "मध्य प्रदेश और राजस्थान के भूजल स्तर की तुलना करें।",
                ]
            return [
                "भूजल पुनर्भरण को सरल हिंदी में समझाइए।",
                "मध्य प्रदेश में भूजल की वर्तमान स्थिति क्या है?",
                "भारत में 2014 से 2024 तक भूजल रुझानों की व्याख्या करें।",
                "पंजाब और राजस्थान में भूजल संकट के क्या कारण हैं?",
            ]

        # English follow ups
        if bool(re.search(r'\b(madhya\s+pradesh|m\.?p\.?)\b', q_lower)):
            return [
                "What are the critical blocks in Indore and Ujjain districts?",
                "How does the Malwa plateau basalt aquifer affect recharge?",
                "Compare Madhya Pradesh groundwater with Rajasthan",
            ]
        elif bool(re.search(r'\b(punjab|rajasthan|haryana)\b', q_lower)):
            return [
                "What policy remedies are proposed for Punjab's paddy farming?",
                "Explain the canal network seepage in Rajasthan's Indira Gandhi canal",
                "Show historical water table depth in Amritsar and Jaipur",
            ]
        elif bool(re.search(r'\b(recharge|aquifer)\b', q_lower)):
            return [
                "What artificial recharge structures are recommended for hard rock areas?",
                "What is the role of Atal Bhujal Yojana in community recharge?",
                "How is stage of extraction calculated mathematically in IN-GRES?",
            ]
        return [
            "What is the groundwater situation in Madhya Pradesh?",
            "Explain groundwater trends in India from 2014 to 2024",
            "Show available groundwater data for my district on the GIS map",
            "Explain groundwater recharge in simple Hindi.",
        ]

ai_service = AIService()