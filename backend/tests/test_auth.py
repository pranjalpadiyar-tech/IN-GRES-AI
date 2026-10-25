import pytest
from app.models.user import UserRole, UserStatus

def test_register_user_success(client):
    payload = {
        "name": "Priya Sharma",
        "email": "priya.sharma@example.com",
        "password": "SecurePassword123!",
        "preferred_language": "hi",
        "organization": "Water Research Institute",
    }
    response = client.post("/api/v1/auth/register", json=payload)
    assert response.status_code == 201
    data = response.json()
    assert data["email"] == "priya.sharma@example.com"
    assert data["name"] == "Priya Sharma"
    assert data["role"] == UserRole.USER.value
    assert data["status"] == UserStatus.ACTIVE.value
    assert "password" not in data
    assert "hashed_password" not in data

def test_duplicate_registration_fails(client):
    payload = {
        "name": "Priya Duplicate",
        "email": "priya.sharma@example.com",
        "password": "AnotherPassword456!",
    }
    response = client.post("/api/v1/auth/register", json=payload)
    assert response.status_code == 400
    assert "already exists" in response.json()["detail"]

def test_login_invalid_password(client):
    payload = {
        "email": "priya.sharma@example.com",
        "password": "WrongPassword123!",
    }
    response = client.post("/api/v1/auth/login", json=payload)
    assert response.status_code == 401
    assert "Invalid email or password" in response.json()["detail"]

def test_login_success(client):
    payload = {
        "email": "priya.sharma@example.com",
        "password": "SecurePassword123!",
        "remember_me": True,
    }
    response = client.post("/api/v1/auth/login", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert data["user"]["email"] == "priya.sharma@example.com"
    assert "refresh_token" in response.cookies

def test_get_me_endpoint(client):
    # First login
    login_resp = client.post("/api/v1/auth/login", json={
        "email": "priya.sharma@example.com",
        "password": "SecurePassword123!",
    })
    token = login_resp.json()["access_token"]
    
    headers = {"Authorization": f"Bearer {token}"}
    me_resp = client.get("/api/v1/auth/me", headers=headers)
    assert me_resp.status_code == 200
    assert me_resp.json()["email"] == "priya.sharma@example.com"

def test_unauthenticated_request_fails(client):
    response = client.get("/api/v1/auth/me")
    assert response.status_code == 401
