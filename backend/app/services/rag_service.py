import re
from typing import List, Dict, Any, Optional
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
from app.models.conversation import SourceCitation

# Curated, verified Central Ground Water Board (CGWB) & Ministry of Jal Shakti technical excerpts
KNOWLEDGE_CHUNKS: List[Dict[str, Any]] = [
    {
        "id": "cgwb-national-2024-p1",
        "title": "Dynamic Ground Water Resources Assessment of India (2023-2024)",
        "organization": "Central Ground Water Board (CGWB), Ministry of Jal Shakti",
        "page": 14,
        "url": "https://cgwb.gov.in/en/ground-water-assessment",
        "text": (
            "The Total Annual Ground Water Recharge for the entire country is assessed as 449.08 Billion Cubic Meters (BCM). "
            "Keeping an allocation for natural discharge during unmonsoon periods, the Annual Extractable Ground Water Resource is 407.21 BCM. "
            "The Total Annual Ground Water Extraction for all uses (irrigation, domestic, and industrial) is 241.34 BCM. "
            "The overall stage of ground water extraction for the country is 59.26%, indicating that India as a whole falls under the 'Safe' category, "
            "although significant regional disparities and localized stress persist."
        ),
    },
    {
        "id": "cgwb-national-2024-p2",
        "title": "Dynamic Ground Water Resources Assessment of India (2023-2024)",
        "organization": "Central Ground Water Board (CGWB)",
        "page": 19,
        "url": "https://cgwb.gov.in/en/ground-water-assessment",
        "text": (
            "Out of the total 7,098 assessment units (blocks/taluks/mandals/firkas) evaluated across India in 2024: "
            "5,167 units (72.8%) are categorized as 'Safe'; 823 units (11.6%) as 'Semi-Critical'; 298 units (4.2%) as 'Critical'; "
            "738 units (10.4%) as 'Over-Exploited'; and 72 units (1.0%) as 'Saline'. "
            "Compared to the 2017 assessment where over-exploited units stood at 17.2%, active artificial recharge initiatives and participatory "
            "groundwater management under Jal Jeevan Mission and Atal Bhujal Yojana have shown positive trends."
        ),
    },
    {
        "id": "cgwb-mp-2024-p1",
        "title": "Ground Water Resource Assessment of Madhya Pradesh (2024)",
        "organization": "Central Ground Water Board, North Central Region, Bhopal",
        "page": 28,
        "url": "https://cgwb.gov.in/en/madhya-pradesh",
        "text": (
            "In Madhya Pradesh, the Annual Extractable Ground Water Resource is estimated at 36.42 BCM, with an annual extraction of 20.58 BCM, "
            "reflecting a stage of ground water extraction of 56.5% (Safe category overall). "
            "However, western districts such as Indore (105.4%), Ujjain (112.1%), Shajapur, and Mandsaur experience severe localized stress and "
            "are classified as Over-Exploited due to intensive rabi wheat and soybean tube-well irrigation in the Malwa plateau."
        ),
    },
    {
        "id": "cgwb-rj-pb-2024-p1",
        "title": "Ground Water Depletion Assessment in North-Western Alluvial & Arid Tracts",
        "organization": "CGWB, Ministry of Jal Shakti",
        "page": 45,
        "url": "https://cgwb.gov.in/en/ground-water-reports",
        "text": (
            "Punjab and Rajasthan exhibit the most severe over-exploitation of groundwater in India. "
            "In Punjab, the stage of groundwater extraction is 164.5%, with 127 out of 150 blocks categorized as Over-Exploited due to paddy-wheat "
            "monoculture requiring massive unmetered extraction. In Rajasthan, the extraction stage reaches 151.0%, where 219 out of 295 blocks "
            "are Over-Exploited due to low erratic rainfall, low natural recharge, and deep arid alluvial/hard rock aquifers."
        ),
    },
    {
        "id": "ingres-methodology-p1",
        "title": "IN-GRES Methodology & GEC-2015 Groundwater Estimation Committee Guidelines",
        "organization": "Central Ground Water Board & Department of Water Resources",
        "page": 7,
        "url": "https://ingres.cgwb.gov.in/about",
        "text": (
            "IN-GRES (India Groundwater Resource Estimation System) is a web-based, GIS-enabled decision support system developed in accordance "
            "with GEC-2015 guidelines. It assesses groundwater recharge from rainfall, canal seepage, surface irrigation return flow, water bodies, "
            "and artificial recharge structures. The Stage of Extraction is defined as: (Total Annual Extraction / Annual Extractable Resource) * 100. "
            "Categories: Safe (<=70%), Semi-Critical (70-90%), Critical (90-100%), and Over-Exploited (>100% with declining water level trends)."
        ),
    },
    {
        "id": "recharge-principles-p1",
        "title": "Groundwater Recharge Mechanisms and Aquifer Dynamics in India",
        "organization": "Central Ground Water Board",
        "page": 12,
        "url": "https://cgwb.gov.in/en/aquifer-mapping",
        "text": (
            "Groundwater recharge occurs predominantly through southwest monsoon precipitation (June to September), accounting for approximately "
            "70-80% of annual replenishment in peninsular and hard rock aquifers (such as basaltic Deccan Traps). "
            "Artificial recharge methods like check dams, percolation tanks, recharge shafts, and contour bunding capture runoff to prevent decline "
            "in pre-monsoon water table depths (measured in meters below ground level - mbgl)."
        ),
    },
    {
        "id": "kb-recharge-hi",
        "title": "Groundwater Recharge — Simple Explanation / भूजल पुनर्भरण सरल व्याख्या",
        "organization": "IN-GRES AI & CGWB Educational Initiative",
        "page": 1,
        "url": "https://ingres.iith.ac.in/",
        "text": (
            "Groundwater recharge is the natural process by which water from rainfall, rivers, lakes, and irrigation return-flow percolates through "
            "soil and rock layers to replenish the water stored underground in aquifers. भूजल पुनर्भरण वह प्राकृतिक प्रक्रिया है जिसमें वर्षा, नदियों, "
            "झीलों और सिंचाई के बचे हुए पानी का कुछ हिस्सा मिट्टी और चट्टानों की परतों से रिसकर भूमिगत जलभृतों (aquifers) में जमा हो जाता है। "
            "Artificial recharge structures such as check dams, percolation tanks, and recharge wells are promoted under schemes like Atal Bhujal Yojana to accelerate this process in water-stressed blocks."
        ),
    },
    {
        "id": "kb-mp-malwa",
        "title": "Groundwater Regime in Madhya Pradesh & Malwa Plateau Aquifers",
        "organization": "Central Ground Water Board — Bhopal Regional Office",
        "page": 8,
        "url": "https://cgwb.gov.in/en/madhya-pradesh",
        "text": (
            "Madhya Pradesh's groundwater regime is dominated by basaltic (Deccan Trap) hard-rock and alluvial aquifers. "
            "Central India's hard-rock terrain typically yields moderate well productivity with strong seasonal recharge during the south-west monsoon (June-September). "
            "Several districts in the Malwa plateau (e.g., Indore, Ujjain, Dewas) have historically shown declining pre-monsoon water levels due to high irrigation-driven "
            "extraction for soybean and rabi wheat cultivation, while districts along the Narmada alluvial belt generally show comparatively stable water tables."
        ),
    },
    {
        "id": "kb-soe-regulation",
        "title": "Categorisation and Regulatory Framework of Groundwater Assessment Units",
        "organization": "CGWB Groundwater Resource Estimation Methodology (GEC-2015)",
        "page": 24,
        "url": "https://ingres.cgwb.gov.in/methodology",
        "text": (
            "Assessment units are classified using the Stage of Groundwater Extraction (SoE): Safe (SoE up to 70%), Semi-Critical (SoE 70-90%), "
            "Critical (SoE 90-100%), and Over-Exploited (SoE above 100%, meaning extraction exceeds annual extractable recharge). "
            "These categories guide regulatory decisions such as restrictions on new commercial bore-well permits in Over-Exploited and Critical units "
            "under respective State Ground Water Authority guidelines."
        ),
    },
]

class RAGPipeline:
    def __init__(self):
        self.chunks = KNOWLEDGE_CHUNKS
        self.vectorizer = TfidfVectorizer(stop_words="english", ngram_range=(1, 2))
        corpus = [c["text"] + " " + c["title"] for c in self.chunks]
        self.tfidf_matrix = self.vectorizer.fit_transform(corpus)

    def retrieve(self, query: str, top_k: int = 3) -> List[Dict[str, Any]]:
        """Retrieve most relevant knowledge chunks using cosine similarity."""
        if not query.strip():
            return []
            
        query_vec = self.vectorizer.transform([query])
        scores = cosine_similarity(query_vec, self.tfidf_matrix)[0]
        
        # Sort by similarity score
        ranked_indices = scores.argsort()[::-1][:top_k]
        
        results = []
        for idx in ranked_indices:
            score = float(scores[idx])
            chunk = self.chunks[idx].copy()
            chunk["score"] = score
            results.append(chunk)
            
        return results

    def add_custom_chunks(self, document_id: str, title: str, chunks_text: List[str]):
        """Dynamically add parsed document chunks to the search index."""
        for i, text in enumerate(chunks_text):
            self.chunks.append({
                "id": f"doc-{document_id}-c{i}",
                "title": title,
                "organization": "User Uploaded Research Report",
                "page": i + 1,
                "url": None,
                "text": text,
            })
        # Re-fit vectorizer
        corpus = [c["text"] + " " + c["title"] for c in self.chunks]
        self.tfidf_matrix = self.vectorizer.fit_transform(corpus)

rag_engine = RAGPipeline()
