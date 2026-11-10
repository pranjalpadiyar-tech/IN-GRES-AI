import pytest
import asyncio
from app.services.ai_service import ai_service
from app.services.rag_service import rag_engine

@pytest.mark.asyncio
async def test_target_query_1_definition():
    """Query 1: What is groundwater recharge?"""
    query = "What is groundwater recharge?"
    answer, citations, follow_ups = await ai_service.generate_response(query, [], "en")
    assert "hydrological" in answer.lower() or "percolat" in answer.lower() or "aquifer" in answer.lower()
    assert "recharge" in answer.lower()
    assert len(citations) > 0

@pytest.mark.asyncio
async def test_target_query_2_benefits():
    """Query 2: What are the benefits of groundwater recharge?"""
    query = "What are the benefits of groundwater recharge?"
    answer, citations, follow_ups = await ai_service.generate_response(query, [], "en")
    assert "benefit" in answer.lower() or "advantage" in answer.lower()
    assert "pumping" in answer.lower() or "energy" in answer.lower() or "water table" in answer.lower()
    assert "drought" in answer.lower() or "baseflow" in answer.lower()

@pytest.mark.asyncio
async def test_target_query_3_improvement():
    """Query 3: How can groundwater recharge be improved?"""
    query = "How can groundwater recharge be improved?"
    answer, citations, follow_ups = await ai_service.generate_response(query, [], "en")
    assert "check dam" in answer.lower() or "rainwater harvesting" in answer.lower() or "percolation" in answer.lower()
    assert "atal bhujal" in answer.lower() or "amrit sarovar" in answer.lower() or "structures" in answer.lower()

@pytest.mark.asyncio
async def test_target_query_4_gis():
    """Query 4: What is GIS?"""
    query = "What is GIS?"
    answer, citations, follow_ups = await ai_service.generate_response(query, [], "en")
    assert "geographic information system" in answer.lower() or "spatial" in answer.lower()
    assert "7,098" in answer or "in-gres" in answer.lower() or "layers" in answer.lower()

@pytest.mark.asyncio
async def test_target_query_5_historical_trends():
    """Query 5: What are groundwater historical trends?"""
    query = "What are groundwater historical trends?"
    answer, citations, follow_ups = await ai_service.generate_response(query, [], "en")
    assert "2014" in answer or "decadal" in answer.lower() or "trend" in answer.lower()
    assert "over-exploited" in answer.lower()
    assert "59.26%" in answer or "449.08" in answer

@pytest.mark.asyncio
async def test_target_query_6_hindi_recharge():
    """Query 6: Groundwater recharge kya hota hai?"""
    query = "Groundwater recharge kya hota hai?"
    answer, citations, follow_ups = await ai_service.generate_response(query, [], "hi")
    assert "पुनर्भरण" in answer or "जलभृत" in answer or "जलस्तर" in answer
    assert "मानसून" in answer or "वर्षा" in answer or "प्राकृतिक" in answer

@pytest.mark.asyncio
async def test_target_query_7_contextual_advantages():
    """Query 7: What are its advantages? (verifying conversation context resolution)"""
    history = [
        {"role": "user", "content": "What is groundwater recharge?"},
        {"role": "assistant", "content": "Groundwater recharge is the hydrological process of water entering an aquifer."}
    ]
    query = "What are its advantages?"
    answer, citations, follow_ups = await ai_service.generate_response(query, history, "en")
    assert "benefit" in answer.lower() or "advantage" in answer.lower()
    assert "water table" in answer.lower() or "energy" in answer.lower() or "drought" in answer.lower()

@pytest.mark.asyncio
async def test_target_query_8_latest_level_today():
    """Query 8: What is the latest groundwater level today?"""
    query = "What is the latest groundwater level today?"
    answer, citations, follow_ups = await ai_service.generate_response(query, [], "en")
    assert "dwlr" in answer.lower() or "telemetry" in answer.lower() or "digital water level" in answer.lower()
    assert "india-wris" in answer.lower() or "monitoring" in answer.lower()

@pytest.mark.asyncio
async def test_target_query_9_source_attribution():
    """Query 9: What is the source of this answer?"""
    query = "What is the source of this answer?"
    answer, citations, follow_ups = await ai_service.generate_response(query, [], "en")
    assert "central ground water board" in answer.lower() or "cgwb" in answer.lower()
    assert "ministry of jal shakti" in answer.lower() or "gec-2015" in answer.lower()

@pytest.mark.asyncio
async def test_target_query_10_unrelated_query():
    """Query 10: How to bake a chocolate cake in an oven? (verifying out-of-scope response without fake stats)"""
    query = "How to bake a chocolate cake in an oven?"
    answer, citations, follow_ups = await ai_service.generate_response(query, [], "en")
    assert "in-gres" in answer.lower()
    assert "groundwater" in answer.lower()
    assert "bake" in answer.lower() or "cake" in answer.lower() or "not possess" in answer.lower()
    assert "449.08" not in answer
    assert len(citations) == 0

# ================= LOCATION SPECIFIC INTELLIGENCE TESTS =================

@pytest.mark.asyncio
async def test_location_1_indore():
    """Indore groundwater status - must return Indore stations, depths and Over-Exploited category."""
    query = "Groundwater status of Indore"
    answer, citations, follow_ups = await ai_service.generate_response(query, [], "en")
    assert "indore" in answer.lower()
    assert "18.8" in answer or "18.2" in answer or "19.4" in answer
    assert "OVER_EXPLOITED" in answer.upper() or "OVER-EXPLOITED" in answer.upper()
    assert len(citations) > 0
    assert any("Indore" in c.title or "IND" in c.title for c in citations)

@pytest.mark.asyncio
async def test_location_2_bhopal():
    """Bhopal groundwater status - must return Bhopal Arera Hills station, Betwa basin, Safe category."""
    query = "Groundwater status of Bhopal"
    answer, citations, follow_ups = await ai_service.generate_response(query, [], "en")
    assert "bhopal" in answer.lower()
    assert "8.45" in answer
    assert "SAFE" in answer.upper()
    assert "68.2" in answer
    assert len(citations) > 0

@pytest.mark.asyncio
async def test_location_3_ujjain():
    """Ujjain groundwater status - must return Ujjain Shipra River station, 14.1 mbgl, Over-Exploited."""
    query = "Groundwater status of Ujjain"
    answer, citations, follow_ups = await ai_service.generate_response(query, [], "en")
    assert "ujjain" in answer.lower()
    assert "14.1" in answer
    assert "112.1" in answer
    assert "OVER_EXPLOITED" in answer.upper()

@pytest.mark.asyncio
async def test_location_4_dewas():
    """Dewas groundwater status - must return Dewas station, 16.8 mbgl, Over-Exploited."""
    query = "Groundwater status of Dewas"
    answer, citations, follow_ups = await ai_service.generate_response(query, [], "en")
    assert "dewas" in answer.lower()
    assert "16.8" in answer
    assert "108.5" in answer
    assert "OVER_EXPLOITED" in answer.upper()

@pytest.mark.asyncio
async def test_location_5_jaipur():
    """Jaipur groundwater status - must return Jaipur Sanganer station, 38.6 mbgl, 185% extraction."""
    query = "Groundwater status of Jaipur"
    answer, citations, follow_ups = await ai_service.generate_response(query, [], "en")
    assert "jaipur" in answer.lower()
    assert "38.6" in answer
    assert "185" in answer
    assert "OVER_EXPLOITED" in answer.upper()

@pytest.mark.asyncio
async def test_location_6_rajasthan():
    """Rajasthan state groundwater status - must return official state assessment (151% extraction)."""
    query = "Groundwater status of Rajasthan"
    answer, citations, follow_ups = await ai_service.generate_response(query, [], "en")
    assert "rajasthan" in answer.lower()
    assert "151" in answer or "12.13" in answer or "148.4" in answer
    assert "OVER_EXPLOITED" in answer.upper() or "OVER-EXPLOITED" in answer.upper()

@pytest.mark.asyncio
async def test_location_7_madhya_pradesh():
    """Madhya Pradesh state groundwater status - must return official state metrics (36.42 BCM, 56.5% Safe)."""
    query = "Groundwater status of Madhya Pradesh"
    answer, citations, follow_ups = await ai_service.generate_response(query, [], "en")
    assert "madhya pradesh" in answer.lower()
    assert "36.42" in answer or "56.5" in answer or "242" in answer
    assert "SAFE" in answer.upper()

@pytest.mark.asyncio
async def test_location_8_india():
    """India national status - must return national summary parameters (449.08 BCM, 59.26%)."""
    query = "Groundwater status of India"
    answer, citations, follow_ups = await ai_service.generate_response(query, [], "en")
    assert "449.08" in answer
    assert "59.26%" in answer
    assert "7,098" in answer or "7098" in answer
    assert "SAFE" in answer.upper()

@pytest.mark.asyncio
async def test_location_9_vijay_nagar_indore():
    """Area/Locality query: Vijay Nagar, Indore - must return exact Vijay Nagar station metrics."""
    query = "Water level in Vijay Nagar, Indore"
    answer, citations, follow_ups = await ai_service.generate_response(query, [], "en")
    assert "vijay nagar" in answer.lower()
    assert "19.4" in answer
    assert "14.1" in answer
    assert "indore" in answer.lower()

@pytest.mark.asyncio
async def test_location_10_unknown_locality():
    """Unknown locality - must return a transparent no-data response without fabricating numbers."""
    query = "Groundwater status of Atlantis"
    answer, citations, follow_ups = await ai_service.generate_response(query, [], "en")
    assert "atlantis" in answer.lower()
    assert "no verified" in answer.lower() or "not found" in answer.lower() or "notice" in answer.lower()
    # Must NOT fabricate fake depths for Atlantis
    assert "38.6 mbgl" not in answer
    assert "18.2 mbgl" not in answer

@pytest.mark.asyncio
async def test_location_11_disambiguation():
    """Same city name across multiple states (Bilaspur in CG and HP) - must note multiple states."""
    query = "Groundwater status of Bilaspur"
    answer, citations, follow_ups = await ai_service.generate_response(query, [], "en")
    assert "bilaspur" in answer.lower()
    assert "chhattisgarh" in answer.lower()
    assert "himachal pradesh" in answer.lower() or "multiple states" in answer.lower()

@pytest.mark.asyncio
async def test_location_12_hindi_query():
    """Hindi location query - must return accurate Hindi response with Indore metrics."""
    query = "इंदौर का भूजल स्तर क्या है?"
    answer, citations, follow_ups = await ai_service.generate_response(query, [], "hi")
    assert "इंदौर" in answer
    assert "mbgl" in answer or "मीटर" in answer
    assert "18.8" in answer or "18.2" in answer or "19.4" in answer
    assert "ओवर-एक्सप्लॉइटेड" in answer or "OVER_EXPLOITED" in answer or "अति-दोहित" in answer

@pytest.mark.asyncio
async def test_location_13_hinglish_query():
    """Hinglish location query - must correctly resolve location and return Bhopal metrics."""
    query = "Bhopal me ground water kaisa hai"
    answer, citations, follow_ups = await ai_service.generate_response(query, [], "en")
    assert "bhopal" in answer.lower()
    assert "8.45" in answer
    assert "safe" in answer.lower()

@pytest.mark.asyncio
async def test_distinct_location_responses():
    """Verify that different locations return distinct, non-identical answers and records."""
    ans_indore, _, _ = await ai_service.generate_response("Groundwater status of Indore", [], "en")
    ans_bhopal, _, _ = await ai_service.generate_response("Groundwater status of Bhopal", [], "en")
    ans_jaipur, _, _ = await ai_service.generate_response("Groundwater status of Jaipur", [], "en")
    ans_dewas, _, _ = await ai_service.generate_response("Groundwater status of Dewas", [], "en")

    assert ans_indore != ans_bhopal
    assert ans_bhopal != ans_jaipur
    assert ans_jaipur != ans_dewas
    assert ans_indore != ans_dewas

    # Verify specific numbers are unique to each city
    assert "8.45" in ans_bhopal and "8.45" not in ans_indore
    assert "38.6" in ans_jaipur and "38.6" not in ans_bhopal
    assert "16.8" in ans_dewas and "16.8" not in ans_bhopal
