import pytest

def test_rag_retrieval(client):
    from app.services.rag_service import rag_engine
    chunks = rag_engine.retrieve("Madhya Pradesh groundwater extraction Indore", top_k=2)
    assert len(chunks) > 0
    assert any("Madhya Pradesh" in c["title"] or "Madhya Pradesh" in c["text"] for c in chunks)

def test_chat_endpoint_with_grounded_response(client):
    # Register & login
    client.post("/api/v1/auth/register", json={
        "name": "Chat Researcher",
        "email": "chat.researcher@example.com",
        "password": "Password123!",
    })
    token = client.post("/api/v1/auth/login", json={
        "email": "chat.researcher@example.com",
        "password": "Password123!",
    }).json()["access_token"]
    
    headers = {"Authorization": f"Bearer {token}"}
    
    # Send inquiry about groundwater trends
    chat_resp = client.post(
        "/api/v1/chat",
        json={"message": "What is the groundwater situation in Madhya Pradesh?", "language": "en"},
        headers=headers
    )
    assert chat_resp.status_code == 200
    data = chat_resp.json()
    assert "message" in data
    msg = data["message"]
    assert "content" in msg
    assert "Madhya Pradesh" in msg["content"]
    assert len(msg["citations"]) > 0
    assert "Central Ground Water Board" in msg["citations"][0]["organization"]
    assert len(data["follow_ups"]) > 0

    # Test feedback submission
    msg_id = msg["id"]
    fb_resp = client.post(
        "/api/v1/chat/feedback",
        json={"message_id": msg_id, "rating": 1, "comment": "Accurate CGWB statistics"},
        headers=headers
    )
    assert fb_resp.status_code == 200
    assert "recorded" in fb_resp.json()["message"]
