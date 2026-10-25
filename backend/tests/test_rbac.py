import pytest
from app.core.database import get_db
from app.core.security import hash_password
from app.models.user import UserRole, UserStatus

def create_user_with_role(email: str, role: UserRole):
    from datetime import datetime, timezone
    db = get_db()
    user_doc = {
        "name": f"Test {role.value}",
        "email": email,
        "hashed_password": hash_password("SuperSecret123!"),
        "role": role.value,
        "status": UserStatus.ACTIVE.value,
        "preferred_language": "en",
        "email_verified": True,
        "created_at": datetime.now(timezone.utc),
    }
    res = db.users.insert_one(user_doc)
    return str(res.inserted_id)

def test_guest_cannot_access_admin(client):
    resp = client.get("/api/v1/admin/dashboard")
    assert resp.status_code == 401

def test_normal_user_cannot_access_admin(client):
    # Register normal user
    client.post("/api/v1/auth/register", json={
        "name": "Normal User",
        "email": "normal.user@example.com",
        "password": "Password123!",
    })
    login_resp = client.post("/api/v1/auth/login", json={
        "email": "normal.user@example.com",
        "password": "Password123!",
    })
    token = login_resp.json()["access_token"]
    
    resp = client.get("/api/v1/admin/dashboard", headers={"Authorization": f"Bearer {token}"})
    assert resp.status_code == 403
    assert "Access denied" in resp.json()["detail"]

def test_admin_can_access_dashboard(client):
    admin_id = create_user_with_role("admin.official@cgwb.gov.in", UserRole.ADMIN)
    login_resp = client.post("/api/v1/auth/login", json={
        "email": "admin.official@cgwb.gov.in",
        "password": "SuperSecret123!",
    })
    token = login_resp.json()["access_token"]
    
    resp = client.get("/api/v1/admin/dashboard", headers={"Authorization": f"Bearer {token}"})
    assert resp.status_code == 200
    data = resp.json()
    assert "metrics" in data
    assert "system_health" in data

def test_conversation_ownership_isolation(client):
    # Create two users
    client.post("/api/v1/auth/register", json={
        "name": "User Alpha", "email": "alpha@example.com", "password": "Password123!"
    })
    client.post("/api/v1/auth/register", json={
        "name": "User Beta", "email": "beta@example.com", "password": "Password123!"
    })
    
    # Login Alpha and create a conversation
    alpha_token = client.post("/api/v1/auth/login", json={
        "email": "alpha@example.com", "password": "Password123!"
    }).json()["access_token"]
    
    conv_resp = client.post(
        "/api/v1/conversations",
        json={"title": "Alpha's Private Inquiry", "initial_message": "Tell me about groundwater in Indore"},
        headers={"Authorization": f"Bearer {alpha_token}"}
    )
    assert conv_resp.status_code == 201
    alpha_conv_id = conv_resp.json()["id"]

    # Login Beta and attempt to read Alpha's conversation
    beta_token = client.post("/api/v1/auth/login", json={
        "email": "beta@example.com", "password": "Password123!"
    }).json()["access_token"]

    sneak_resp = client.get(
        f"/api/v1/conversations/{alpha_conv_id}",
        headers={"Authorization": f"Bearer {beta_token}"}
    )
    # Must be forbidden!
    assert sneak_resp.status_code == 403
    assert "Access denied" in sneak_resp.json()["detail"]
