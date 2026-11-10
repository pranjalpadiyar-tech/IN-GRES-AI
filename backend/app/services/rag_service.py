import os
import re
import math
from typing import List, Dict, Any, Optional
from app.models.conversation import SourceCitation

# Curated, verified Central Ground Water Board (CGWB) & Ministry of Jal Shakti technical excerpts
KNOWLEDGE_CHUNKS: List[Dict[str, Any]] = [
    {
        "id": "cgwb-national-2024-p1",
        "title": "Dynamic Ground Water Resources Assessment of India (2023-2024)",
        "organization": "Central Ground Water Board (CGWB), Ministry of Jal Shakti",
        "page": 14,
        "url": "https://cgwb.gov.in/en/ground-water-assessment",
        "category": "national_assessment",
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
        "category": "categorization",
        "text": (
            "Out of the total 7,098 assessment units (blocks/taluks/mandals/firkas) evaluated across India in 2024: "
            "5,167 units (72.8%) are categorized as 'Safe'; 823 units (11.6%) as 'Semi-Critical'; 298 units (4.2%) as 'Critical'; "
            "738 units (10.4%) as 'Over-Exploited'; and 72 units (1.0%) as 'Saline'. "
            "Compared to the 2017 assessment where over-exploited units stood at 17.2%, active artificial recharge initiatives and participatory "
            "groundwater management under Jal Jeevan Mission and Atal Bhujal Yojana have shown positive trends."
        ),
    },
    {
        "id": "recharge-definition-mechanisms",
        "title": "Groundwater Recharge Mechanisms & Aquifer Replenishment",
        "organization": "Central Ground Water Board (CGWB)",
        "page": 12,
        "url": "https://cgwb.gov.in/en/aquifer-mapping",
        "category": "recharge_definition",
        "text": (
            "Groundwater recharge is the hydrological process by which water moves downward from surface water to groundwater. "
            "It is the primary method through which water enters an aquifer. Recharge occurs both naturally through precipitation, "
            "rivers, streams, and irrigation return flows percolating through the vadose soil zone into the saturated aquifer zone. "
            "In India, approximately 70-80% of natural recharge is contributed by the southwest monsoon (June to September). "
            "Recharge rates depend strongly on rainfall intensity, surface soil permeability, rock lithology, topographic gradient, and vegetative cover."
        ),
    },
    {
        "id": "recharge-benefits-advantages",
        "title": "Ecological and Socio-Economic Benefits of Groundwater Recharge",
        "organization": "Ministry of Jal Shakti, Department of Water Resources",
        "page": 8,
        "url": "https://cgwb.gov.in/en/artificial-recharge",
        "category": "recharge_benefits",
        "text": (
            "Key benefits and advantages of groundwater recharge include: "
            "1. Water Table Stabilization: Halts declining water tables, reducing the depth to groundwater (meters below ground level - mbgl). "
            "2. Energy & Cost Savings: Every 1-meter rise in groundwater table reduces agricultural pumping energy consumption by up to 5-10%. "
            "3. Climate & Drought Resilience: Subsurface aquifers store vast water volumes without evaporative loss, acting as a crucial buffer during drought years. "
            "4. Baseflow Sustenance: Recharged unconfined aquifers sustain the lean-season dry baseflow of perennial rivers, wetlands, and springs. "
            "5. Prevention of Land Subsidence and Saline Intrusion: Maintains pore-water pressure, preventing soil compaction and arresting coastal seawater ingress into freshwater aquifers."
        ),
    },
    {
        "id": "recharge-improvement-methods",
        "title": "Techniques and Interventions for Improving Groundwater Recharge",
        "organization": "Central Ground Water Board & Atal Bhujal Yojana Guidelines",
        "page": 22,
        "url": "https://cgwb.gov.in/en/master-plan-artificial-recharge",
        "category": "recharge_methods",
        "text": (
            "Methods to improve groundwater recharge include: "
            "1. Check Dams & Nala Bunds: Constructed across small seasonal streams to retard surface runoff flow and foster infiltration. "
            "2. Percolation Tanks & Ponds: Excavated water bodies in permeable strata to hold runoff and continuously recharge surrounding borewells. "
            "3. Rooftop Rainwater Harvesting (RRWH): Capturing rooftop runoff via sand-gravel filters directly into recharge pits, dug wells, or recharge shafts. "
            "4. Subsurface Dykes & Injection Wells: Capturing sub-surface flows in river beds or injecting treated storm runoff into confined deep aquifers. "
            "5. Desilting of Water Bodies: Restoring silted village tanks (Mission Amrit Sarovar) to restore natural percolation capacity. "
            "6. Watershed Interventions: Contour trenches, farm bunding, and afforestation to increase water retention and reduce peak surface runoff."
        ),
    },
    {
        "id": "ingres-gis-architecture",
        "title": "Role and Capabilities of GIS in IN-GRES Platform",
        "organization": "IN-GRES AI & Bhaskaracharya National Institute for Space Applications and Geo-informatics (BISAG-N)",
        "page": 5,
        "url": "https://ingres.cgwb.gov.in/about",
        "category": "gis_system",
        "text": (
            "In IN-GRES (India Groundwater Resource Estimation System), Geographic Information System (GIS) serves as the spatial computing backbone. "
            "Key GIS capabilities in IN-GRES include: "
            "1. Spatial Delineation: Digitally maps 7,098 assessment units (blocks/taluks/mandals) alongside watershed boundaries and administrative layers. "
            "2. Thematic Spatial Overlay: Integrates multi-source spatial layers including satellite precipitation (IMD/TRMM), land-use/land-cover (LULC), soil permeability, and lithology. "
            "3. Hydrogeological Mapping: Geospatially renders piezometer observation well networks and interpolated depth-to-water surfaces (mbgl). "
            "4. Automated Extraction Computation: Computes spatial GEC-2015 recharge and draft algorithms to automatically assign Safe, Semi-Critical, Critical, and Over-Exploited classifications. "
            "5. Spatial Decision Support: Enables interactive map-based decision making for water managers, policy planners, and the public."
        ),
    },
    {
        "id": "historical-decadal-trends",
        "title": "Decadal Trends in India's Groundwater Resources (2014-2024)",
        "organization": "Central Ground Water Board, National Compilation Reports",
        "page": 31,
        "url": "https://cgwb.gov.in/en/ground-water-assessment",
        "category": "historical_trends",
        "text": (
            "Decadal assessment trends from 2014 to 2024 show notable national shifts: "
            "1. Over-Exploited Units: Declined from 17.2% (1,034 units in 2017) to 10.4% (738 units in 2024) across the country. "
            "2. Overall Stage of Extraction: Stabilized from ~63% down to 59.26% nationally due to focused artificial recharge investments. "
            "3. Recharge Increase: Total Annual Recharge increased from ~432 BCM (2017) to 449.08 BCM (2024), driven by rainwater harvesting schemes (Jal Shakti Abhiyan, Atal Bhujal Yojana). "
            "4. Regional Divergence: Despite national gains, northwest alluvial regions (Punjab, Haryana, Western Rajasthan) continue to experience chronic depletion, "
            "whereas southern peninsular states (Karnataka, Telangana, Tamil Nadu) have seen local water table recoveries through massive check dam and micro-irrigation campaigns."
        ),
    },
    {
        "id": "realtime-monitoring-water-levels",
        "title": "Real-Time Groundwater Monitoring, DWLR Telemetry & Current Levels",
        "organization": "Central Ground Water Board & National Water Informatics Centre (NWIC)",
        "page": 16,
        "url": "https://indiawris.gov.in/",
        "category": "realtime_monitoring",
        "text": (
            "Groundwater levels across India are monitored by CGWB through a dedicated nationwide telemetry network: "
            "1. Digital Water Level Recorders (DWLRs): CGWB has installed over 16,000 automated DWLRs equipped with pressure sensors and cellular telemetry across India. "
            "2. Real-Time Telemetry: DWLR stations transmit water table depth readings (in meters below ground level - mbgl) hourly/daily to the India-WRIS portal and NWIC servers. "
            "3. National Periodic Monitoring: In addition to telemetry, CGWB manually measures ~26,000 National Hydrograph Monitoring Stations four times annually: "
            "Pre-monsoon (April/May), Mid-monsoon (August), Post-monsoon (November), and Post-Rabi (January). "
            "4. Real-time Access: For instantaneous live readings for today, users can access the telemetry dashboard on India-WRIS (indiawris.gov.in) using specific station IDs."
        ),
    },
    {
        "id": "cgwb-mp-2024-p1",
        "title": "Ground Water Resource Assessment of Madhya Pradesh (2024)",
        "organization": "Central Ground Water Board, North Central Region, Bhopal",
        "page": 28,
        "url": "https://cgwb.gov.in/en/madhya-pradesh",
        "category": "state_mp",
        "text": (
            "In Madhya Pradesh, the Annual Extractable Ground Water Resource is estimated at 36.42 BCM, with an annual extraction of 20.58 BCM, "
            "reflecting a stage of ground water extraction of 56.5% (Safe category overall). "
            "However, western districts such as Indore (105.4%), Ujjain (112.1%), Shajapur, and Mandsaur experience severe localized stress and "
            "are classified as Over-Exploited due to intensive rabi wheat and soybean tube-well irrigation in the Malwa plateau basalt aquifers."
        ),
    },
    {
        "id": "cgwb-rj-pb-2024-p1",
        "title": "Ground Water Depletion Assessment in North-Western Alluvial & Arid Tracts",
        "organization": "CGWB, Ministry of Jal Shakti",
        "page": 45,
        "url": "https://cgwb.gov.in/en/ground-water-reports",
        "category": "state_northwest",
        "text": (
            "Punjab and Rajasthan exhibit the most severe over-exploitation of groundwater in India. "
            "In Punjab, the stage of groundwater extraction is 164.5%, with 127 out of 150 blocks categorized as Over-Exploited due to paddy-wheat "
            "monoculture requiring massive unmetered extraction. In Rajasthan, the extraction stage reaches 151.0%, where 219 out of 295 blocks "
            "are Over-Exploited due to low erratic rainfall, low natural recharge, and deep arid alluvial/hard rock aquifers."
        ),
    },
    {
        "id": "ingres-methodology-sources",
        "title": "IN-GRES Official Sources, Mandate & GEC-2015 Methodology",
        "organization": "Central Ground Water Board & Department of Water Resources, Ministry of Jal Shakti",
        "page": 7,
        "url": "https://ingres.cgwb.gov.in/about",
        "category": "sources_methodology",
        "text": (
            "IN-GRES (India Groundwater Resource Estimation System) is the official web-based software application designed by CGWB in collaboration "
            "with BISAG-N to operationalize the GEC-2015 (Ground Water Resource Estimation Committee) methodology. "
            "Assessment data originates from collaborative field surveys by Central Ground Water Board (CGWB) and State Ground Water Departments. "
            "The Stage of Extraction (SoE) formula is: (Total Annual Groundwater Extraction / Annual Extractable Resource) * 100. "
            "Assessment Categories: Safe (<=70%), Semi-Critical (70-90%), Critical (90-100%), and Over-Exploited (>100% with declining water level trends)."
        ),
    },
    {
        "id": "kb-recharge-hi",
        "title": "Groundwater Recharge — Simple Explanation / भूजल पुनर्भरण सरल व्याख्या",
        "organization": "IN-GRES AI & CGWB Educational Initiative",
        "page": 1,
        "url": "https://ingres.iith.ac.in/",
        "category": "recharge_hindi",
        "text": (
            "Groundwater recharge (भूजल पुनर्भरण) वह प्राकृतिक या कृत्रिम प्रक्रिया है जिसके द्वारा वर्षा का जल, नदियों, झीलों और तालाबों का पानी "
            "मिट्टी और चट्टानों की परतों से रिसकर भूमिगत जलभृतों (aquifers) में जमा होता है। "
            "भारत में लगभग 70% से 80% प्राकृतिक भूजल पुनर्भरण दक्षिण-पश्चिम मानसून (जून से सितंबर) के दौरान होता है। "
            "लाभ: कुओं और नलकूपों में जलस्तर बढ़ता है (mbgl कम होता है), सिंचाई हेतु पंपिंग बिजली खर्च घटता है, और सूखे के समय जल सुरक्षा मिलती है। "
            "सुधार के तरीके: चेक डैम, तालाबों का जीर्णोद्धार (अमृत सरोवर), खेत ताल, और छतों पर वर्षा जल संचयन (Rooftop Rainwater Harvesting)।"
        ),
    },
    {
        "id": "kb-mp-malwa",
        "title": "Groundwater Regime in Madhya Pradesh & Malwa Plateau Aquifers",
        "organization": "Central Ground Water Board — Bhopal Regional Office",
        "page": 8,
        "url": "https://cgwb.gov.in/en/madhya-pradesh",
        "category": "state_mp_malwa",
        "text": (
            "Madhya Pradesh's groundwater regime is dominated by basaltic (Deccan Trap) hard-rock and alluvial aquifers. "
            "Central India's hard-rock terrain typically yields moderate well productivity with strong seasonal recharge during the south-west monsoon (June-September). "
            "Several districts in the Malwa plateau (e.g., Indore, Ujjain, Dewas) have historically shown declining pre-monsoon water levels due to high irrigation-driven "
            "extraction for soybean and rabi wheat cultivation, while districts along the Narmada alluvial belt generally show comparatively stable water tables."
        ),
    },
]

class RAGPipeline:
    def __init__(self):
        self._chunks: List[Dict[str, Any]] = list(KNOWLEDGE_CHUNKS)
        self.chroma_client = None
        self.collection = None
        self._init_chroma()

    def _init_chroma(self):
        """Initialize ChromaDB with persistent storage and cosine metric."""
        try:
            import chromadb
            persist_dir = os.path.join(os.getcwd(), "data", "chroma_db")
            os.makedirs(persist_dir, exist_ok=True)
            self.chroma_client = chromadb.PersistentClient(path=persist_dir)
            self.collection = self.chroma_client.get_or_create_collection(
                name="ingres_knowledge",
                metadata={"hnsw:space": "cosine"}
            )
            
            # Sync base knowledge chunks into ChromaDB if collection count doesn't match
            existing_count = self.collection.count()
            if existing_count < len(self._chunks):
                ids = [c["id"] for c in self._chunks]
                docs = [c["text"] + " " + c["title"] for c in self._chunks]
                metadatas = [
                    {
                        "title": c.get("title", ""),
                        "organization": c.get("organization", ""),
                        "page": c.get("page", 1),
                        "url": c.get("url") or "",
                        "category": c.get("category", "general"),
                    }
                    for c in self._chunks
                ]
                # Upsert to avoid duplicate key errors
                self.collection.upsert(ids=ids, documents=docs, metadatas=metadatas)
        except Exception as e:
            print(f"[RAGPipeline] ChromaDB init note: {e}. Active fallback ready.")
            self.collection = None

    @property
    def chunks(self) -> List[Dict[str, Any]]:
        """Backwards compatibility for admin endpoints querying indexed chunks."""
        return self._chunks

    def retrieve(self, query: str, top_k: int = 3, relevance_threshold: float = 0.85) -> List[Dict[str, Any]]:
        """
        Retrieve most relevant knowledge chunks using ChromaDB semantic vector search.
        Falls back to keyword/TF-IDF similarity if ChromaDB is unavailable.
        Returns empty list if top match does not meet the relevance threshold.
        """
        if not query or not query.strip():
            return []

        # Strategy 1: ChromaDB semantic vector retrieval
        if self.collection is not None:
            try:
                results = self.collection.query(
                    query_texts=[query],
                    n_results=min(top_k, max(len(self._chunks), 1))
                )
                if results and results.get("ids") and len(results["ids"][0]) > 0:
                    retrieved = []
                    ids = results["ids"][0]
                    distances = results["distances"][0] if "distances" in results else [0.5] * len(ids)
                    docs = results["documents"][0] if "documents" in results else []
                    metas = results["metadatas"][0] if "metadatas" in results else []

                    # Check top distance for relevance cutoff (cosine distance in ChromaDB: lower is closer)
                    # 0.0 = identical, 1.0 = orthogonal, 2.0 = opposite
                    top_distance = distances[0]
                    if top_distance > relevance_threshold:
                        # Query is out of domain (e.g. cooking, movies, astronomy)
                        return []

                    for i, cid in enumerate(ids):
                        dist = float(distances[i])
                        sim_score = max(0.0, 1.0 - (dist / 2.0))
                        meta = metas[i] if i < len(metas) else {}
                        
                        # Find corresponding chunk in memory
                        chunk_data = next((c for c in self._chunks if c["id"] == cid), None)
                        text = chunk_data["text"] if chunk_data else (docs[i] if i < len(docs) else "")
                        
                        retrieved.append({
                            "id": cid,
                            "title": meta.get("title", chunk_data.get("title", "") if chunk_data else ""),
                            "organization": meta.get("organization", chunk_data.get("organization", "") if chunk_data else ""),
                            "page": meta.get("page", chunk_data.get("page", 1) if chunk_data else 1),
                            "url": meta.get("url", chunk_data.get("url") if chunk_data else ""),
                            "category": meta.get("category", chunk_data.get("category", "") if chunk_data else ""),
                            "text": text,
                            "score": round(sim_score, 4),
                            "distance": round(dist, 4),
                        })
                    return retrieved
            except Exception as e:
                print(f"[RAGPipeline] ChromaDB query fallback: {e}")

        # Strategy 2: Fallback TF-IDF cosine similarity
        return self._tfidf_fallback(query, top_k)

    def _tfidf_fallback(self, query: str, top_k: int = 3) -> List[Dict[str, Any]]:
        try:
            from sklearn.feature_extraction.text import TfidfVectorizer
            from sklearn.metrics.pairwise import cosine_similarity
            corpus = [c["text"] + " " + c["title"] for c in self._chunks]
            vectorizer = TfidfVectorizer(ngram_range=(1, 2))
            tfidf_matrix = vectorizer.fit_transform(corpus)
            query_vec = vectorizer.transform([query])
            scores = cosine_similarity(query_vec, tfidf_matrix)[0]

            ranked_indices = scores.argsort()[::-1][:top_k]
            results = []
            for idx in ranked_indices:
                score = float(scores[idx])
                if score < 0.08:
                    continue
                chunk = self._chunks[idx].copy()
                chunk["score"] = round(score, 4)
                results.append(chunk)
            return results
        except Exception:
            return []

    def add_custom_chunks(self, document_id: str, title: str, chunks_text: List[str]):
        """Dynamically add parsed document chunks to ChromaDB and in-memory list."""
        new_ids = []
        new_docs = []
        new_metas = []

        for i, text in enumerate(chunks_text):
            cid = f"doc-{document_id}-c{i}"
            chunk_obj = {
                "id": cid,
                "title": title,
                "organization": "User Uploaded Research Report",
                "page": i + 1,
                "url": None,
                "category": "user_document",
                "text": text,
            }
            self._chunks.append(chunk_obj)
            new_ids.append(cid)
            new_docs.append(text + " " + title)
            new_metas.append({
                "title": title,
                "organization": "User Uploaded Research Report",
                "page": i + 1,
                "url": "",
                "category": "user_document",
            })

        if self.collection is not None and new_ids:
            try:
                self.collection.upsert(ids=new_ids, documents=new_docs, metadatas=new_metas)
            except Exception as e:
                print(f"[RAGPipeline] Error indexing custom chunks in Chroma: {e}")

    def delete_document_chunks(self, document_id: str):
        """Remove chunks belonging to a document from ChromaDB and memory."""
        self._chunks = [c for c in self._chunks if not c["id"].startswith(f"doc-{document_id}-")]
        if self.collection is not None:
            try:
                ids_to_del = [f"doc-{document_id}-c{i}" for i in range(500)]
                self.collection.delete(ids=ids_to_del)
            except Exception as e:
                print(f"[RAGPipeline] Error deleting document chunks: {e}")

rag_engine = RAGPipeline()
