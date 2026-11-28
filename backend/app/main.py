import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings
from app.core.database import db_manager, get_db
from app.api.v1.auth import router as auth_router
from app.api.v1.conversations import router as conv_router
from app.api.v1.chat import router as chat_router
from app.api.v1.users import router as users_router
from app.api.v1.admin import router as admin_router
from app.api.v1.groundwater import router as gw_router
from app.api.v1.locations import router as locations_router
from app.api.v1.documents import router as doc_router
from app.api.v1.sources import router as sources_router
from app.services.groundwater_service import SEED_STATIONS
from app.services.sources_registry import sources_registry

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("in_gres_ai")

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: connect to MongoDB, ensure indexes, seed initial data
    logger.info("Initializing IN-GRES AI Backend Engine...")
    try:
        db_manager.connect()
        db = get_db()
        if db is not None:
            if db.groundwater_data.count_documents({}) == 0:
                db.groundwater_data.insert_many([s.copy() for s in SEED_STATIONS])
                logger.info("Seeded initial Central Ground Water Board observation stations.")
            sources_registry.sync_to_db(db)
    except Exception as e:
        logger.warning(f"MongoDB connection warning on startup: {e}")
    yield
    # Shutdown
    db_manager.close()
    logger.info("IN-GRES AI Backend shutdown complete.")

app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    description="Intelligent Groundwater Information Assistant for India (IN-GRES AI)",
    lifespan=lifespan,
)

# CORS Configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_origin_regex=r"https?://.*",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount API Routers under /api/v1
api_prefix = settings.API_V1_PREFIX
app.include_router(auth_router, prefix=api_prefix)
app.include_router(conv_router, prefix=api_prefix)
app.include_router(chat_router, prefix=api_prefix)
app.include_router(users_router, prefix=api_prefix)
app.include_router(admin_router, prefix=api_prefix)
app.include_router(gw_router, prefix=api_prefix)
app.include_router(locations_router, prefix=api_prefix)
app.include_router(doc_router, prefix=api_prefix)
app.include_router(sources_router, prefix=api_prefix)

@app.get("/")
def root():
    return {
        "app": "IN-GRES AI",
        "description": "AI-Driven Groundwater Information Assistant for India",
        "version": settings.VERSION,
        "docs_url": "/docs",
        "status": "OPERATIONAL",
    }

@app.get("/health")
def health_check():
    return {"status": "ok", "app": "IN-GRES AI"}
