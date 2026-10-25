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

def test_admin_full_management_powers(client):
    from datetime import datetime, timezone
    from app.core.database import db_manager
    from app.core.security import hash_password
    from app.models.user import UserRole, UserStatus

    # Provision Admin
    db = db_manager.db
    now = datetime.now(timezone.utc)
    db.users.delete_many({"email": "superadmin@cgwb.gov.in"})
    db.users.insert_one({
        "name": "Super Authority",
        "email": "superadmin@cgwb.gov.in",
        "hashed_password": hash_password("SuperSecure999!"),
        "role": UserRole.SUPER_ADMIN.value,
        "status": UserStatus.ACTIVE.value,
        "email_verified": True,
        "created_at": now,
        "updated_at": now,
    })

    login_resp = client.post("/api/v1/auth/login", json={
        "email": "superadmin@cgwb.gov.in",
        "password": "SuperSecure999!"
    })
    token = login_resp.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # 1. Admin creates a user
    create_user_resp = client.post("/api/v1/admin/users", json={
        "name": "Hydrologist Test",
        "email": "hydrotest@cgwb.gov.in",
        "password": "Password123!",
        "role": "RESEARCHER"
    }, headers=headers)
    assert create_user_resp.status_code == 200
    created_id = create_user_resp.json()["id"]

    # 2. Admin creates a groundwater observation station
    create_station_resp = client.post("/api/v1/admin/groundwater/stations", json={
        "station_code": "CGWB-TEST-99",
        "station_name": "Test Aquifer Borewell",
        "state": "Madhya Pradesh",
        "district": "Indore",
        "latitude": 22.7196,
        "longitude": 75.8577,
        "pre_monsoon_mbgl": 14.2,
        "post_monsoon_mbgl": 8.1,
        "fluctuation_mbgl": 6.1,
        "stage_of_extraction_pct": 105.4,
        "category": "OVER_EXPLOITED",
        "year": 2024
    }, headers=headers)
    assert create_station_resp.status_code == 200
    station_id = create_station_resp.json()["station_id"]

    # 3. Admin deletes station
    del_station_resp = client.delete(f"/api/v1/admin/groundwater/stations/{station_id}", headers=headers)
    assert del_station_resp.status_code == 200

    # 4. Admin deletes created user
    del_user_resp = client.delete(f"/api/v1/admin/users/{created_id}", headers=headers)
    assert del_user_resp.status_code == 200
    assert "completely removed" in del_user_resp.json()["message"]

