from pymongo import MongoClient, ASCENDING, DESCENDING
from pymongo.database import Database
from app.core.config import settings
import logging

logger = logging.getLogger(__name__)

class DatabaseManager:
    client: MongoClient = None
    db: Database = None

    def connect(self):
        try:
            self.client = MongoClient(settings.MONGODB_URI, serverSelectionTimeoutMS=1500)
            self.db = self.client[settings.MONGODB_DB_NAME]
            # Verify connectivity
            self.client.admin.command('ping')
            logger.info(f"Connected to MongoDB database: {settings.MONGODB_DB_NAME}")
            self.ensure_indexes()
        except Exception as e:
            logger.warning(f"Failed to connect to MongoDB: {e}. Graceful offline/in-memory mode active.")
            self.client = None
            self.db = None

    def close(self):
        if self.client:
            self.client.close()
            self.client = None
            self.db = None
            logger.info("Closed MongoDB connection.")

    def ensure_indexes(self):
        """Create required indexes for fast queries, geospatial search, and uniqueness constraints."""
        db = self.db
        try:
            # Users
            db.users.create_index([("email", ASCENDING)], unique=True)
            db.users.create_index([("role", ASCENDING)])
            db.users.create_index([("status", ASCENDING)])

            # Roles
            db.roles.create_index([("name", ASCENDING)], unique=True)

            # Refresh sessions
            db.refresh_sessions.create_index([("token_hash", ASCENDING)], unique=True)
            db.refresh_sessions.create_index([("user_id", ASCENDING)])
            db.refresh_sessions.create_index([("expires_at", ASCENDING)], expireAfterSeconds=0)

            # Password reset tokens
            db.password_reset_tokens.create_index([("token_hash", ASCENDING)], unique=True)
            db.password_reset_tokens.create_index([("user_id", ASCENDING)])

            # OAuth Accounts
            db.oauth_accounts.create_index([("provider", ASCENDING), ("provider_user_id", ASCENDING)], unique=True)
            db.oauth_accounts.create_index([("user_id", ASCENDING)])

            # Conversations
            db.conversations.create_index([("user_id", ASCENDING), ("updated_at", DESCENDING)])
            db.conversations.create_index([("pinned", ASCENDING)])

            # Messages
            db.messages.create_index([("conversation_id", ASCENDING), ("created_at", ASCENDING)])

            # Documents & Chunks
            db.documents.create_index([("user_id", ASCENDING)])
            db.documents.create_index([("status", ASCENDING)])
            db.document_chunks.create_index([("document_id", ASCENDING), ("chunk_index", ASCENDING)])

            # Groundwater data - Core Query Indexes
            db.groundwater_data.create_index([("state", ASCENDING), ("district", ASCENDING), ("city", ASCENDING)])
            db.groundwater_data.create_index([("city", ASCENDING)])
            db.groundwater_data.create_index([("district", ASCENDING)])
            db.groundwater_data.create_index([("state", ASCENDING)])
            db.groundwater_data.create_index([("block", ASCENDING)])
            db.groundwater_data.create_index([("station_code", ASCENDING)])
            db.groundwater_data.create_index([("station_name", ASCENDING)])
            db.groundwater_data.create_index([("year", DESCENDING)])
            db.groundwater_data.create_index([("observation_date", DESCENDING)])
            db.groundwater_data.create_index([("latitude", ASCENDING), ("longitude", ASCENDING)])

            # Groundwater Stations Master Collection
            db.groundwater_stations.create_index([("station_id", ASCENDING)], unique=True)
            db.groundwater_stations.create_index([("station_code", ASCENDING)])
            db.groundwater_stations.create_index([("station_name", ASCENDING)])
            db.groundwater_stations.create_index([("state", ASCENDING), ("district", ASCENDING)])
            db.groundwater_stations.create_index([("block", ASCENDING)])

            # Groundwater Sources Registry
            db.groundwater_sources.create_index([("source_id", ASCENDING)], unique=True)
            db.groundwater_sources.create_index([("source_name", ASCENDING)])
            db.groundwater_sources.create_index([("url", ASCENDING)])
            db.groundwater_sources.create_index([("organization", ASCENDING)])

            # Groundwater Download Logs
            db.groundwater_download_logs.create_index([("download_id", ASCENDING)], unique=True)
            db.groundwater_download_logs.create_index([("download_timestamp", DESCENDING)])
            db.groundwater_download_logs.create_index([("url", ASCENDING)])
            db.groundwater_download_logs.create_index([("status", ASCENDING)])

            # Groundwater Import Logs
            db.groundwater_import_logs.create_index([("import_id", ASCENDING)], unique=True)
            db.groundwater_import_logs.create_index([("import_timestamp", DESCENDING)])
            db.groundwater_import_logs.create_index([("dataset_name", ASCENDING)])
            db.groundwater_import_logs.create_index([("status", ASCENDING)])

            # Groundwater Import History (legacy compatibility)
            db.dataset_imports.create_index([("timestamp", DESCENDING)])

            # Audit logs
            db.audit_logs.create_index([("timestamp", DESCENDING)])
            db.audit_logs.create_index([("user_id", ASCENDING)])
            db.audit_logs.create_index([("action", ASCENDING)])

            # System settings
            db.system_settings.create_index([("key", ASCENDING)], unique=True)

            # Trusted Sources Registry
            db.trusted_sources.create_index([("id", ASCENDING)], unique=True)
            db.trusted_sources.create_index([("domain", ASCENDING)])
            db.trusted_sources.create_index([("category", ASCENDING)])
            db.trusted_sources.create_index([("credibility_tier", ASCENDING)])
            db.trusted_sources.create_index([("is_active", ASCENDING)])

            # Live Search Cache
            db.search_cache.create_index([("query_hash", ASCENDING)], unique=True)
            db.search_cache.create_index([("timestamp", DESCENDING)])

            logger.info("All MongoDB indexes ensured successfully.")
        except Exception as e:
            logger.warning(f"Error ensuring MongoDB indexes: {e}")

db_manager = DatabaseManager()
_last_connect_time = 0

def get_db():
    global _last_connect_time
    import time
    now = time.time()
    if db_manager.db is None and (now - _last_connect_time > 60):
        _last_connect_time = now
        db_manager.connect()
    return db_manager.db
