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
    # Verify accurate Hindi response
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
    # Must correctly resolve context to groundwater recharge advantages, NOT say "I don't know what it refers to"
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
    # Out of scope domain refusal
    assert "in-gres" in answer.lower()
    assert "groundwater" in answer.lower()
    assert "bake" in answer.lower() or "cake" in answer.lower() or "not possess" in answer.lower()
    # Ensure it did NOT hallucinate fake groundwater BCM numbers for cake baking
    assert "449.08" not in answer
    assert len(citations) == 0

@pytest.mark.asyncio
async def test_distinct_responses_for_distinct_queries():
    """Verify that different questions on the same subject produce different answers."""
    ans1, _, _ = await ai_service.generate_response("What is groundwater recharge?", [], "en")
    ans2, _, _ = await ai_service.generate_response("What are the benefits of groundwater recharge?", [], "en")
    ans3, _, _ = await ai_service.generate_response("How can groundwater recharge be improved?", [], "en")
    
    assert ans1 != ans2
    assert ans2 != ans3
    assert ans1 != ans3
