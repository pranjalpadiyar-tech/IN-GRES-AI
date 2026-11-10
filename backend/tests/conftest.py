import os
import sys

# Ensure backend root is on sys.path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

import pytest
from fastapi.testclient import TestClient
from pymongo import MongoClient

# Use test database
os.environ["MONGODB_DB_NAME"] = "ingres_ai_test"
os.environ["SECRET_KEY"] = "test-secret-key-in-gres-ai-2026-super-secure"

from app.main import app
from app.core.database import db_manager, get_db

@pytest.fixture(scope="session", autouse=True)
def setup_test_db():
    db_manager.connect()
    db = get_db()
    # Clean test collections before test suite
    for collection in [
        "users", "refresh_sessions", "password_reset_tokens",
        "conversations", "messages", "documents", "document_chunks",
        "groundwater_data", "chatbot_feedback", "audit_logs"
    ]:
        db[collection].delete_many({})
    yield
    # Cleanup after test suite
    for collection in [
        "users", "refresh_sessions", "password_reset_tokens",
        "conversations", "messages", "documents", "document_chunks",
        "groundwater_data", "chatbot_feedback", "audit_logs"
    ]:
        db[collection].delete_many({})
    db_manager.close()

@pytest.fixture(scope="session")
def client():
    with TestClient(app) as c:
        yield c
