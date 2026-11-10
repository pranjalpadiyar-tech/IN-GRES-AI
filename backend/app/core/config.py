import os
from typing import List, Optional
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    PROJECT_NAME: str = "IN-GRES AI"
    VERSION: str = "1.0.0"
    API_V1_PREFIX: str = "/api/v1"
    
    # Database
    MONGODB_URI: str = os.getenv("MONGODB_URI", "mongodb://localhost:27017")
    MONGODB_DB_NAME: str = os.getenv("MONGODB_DB_NAME", "ingres_ai")
    
    # JWT & Auth
    SECRET_KEY: str = os.getenv("SECRET_KEY", "in-gres-ai-production-grade-secret-key-water-intelligence-2026")
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7
    PASSWORD_RESET_EXPIRE_HOURS: int = 1
    
    # Google OAuth
    GOOGLE_CLIENT_ID: Optional[str] = os.getenv("GOOGLE_CLIENT_ID", None)
    GOOGLE_CLIENT_SECRET: Optional[str] = os.getenv("GOOGLE_CLIENT_SECRET", None)
    GOOGLE_REDIRECT_URI: Optional[str] = os.getenv("GOOGLE_REDIRECT_URI", "http://localhost:5173/auth/google/callback")
    
    # AI & RAG Configuration
    AI_PROVIDER: str = os.getenv("AI_PROVIDER", "gemini")  # gemini, openai, local-rag
    GEMINI_API_KEY: Optional[str] = os.getenv("GEMINI_API_KEY", None)
    OPENAI_API_KEY: Optional[str] = os.getenv("OPENAI_API_KEY", None)
    LLM_MODEL: str = os.getenv("LLM_MODEL", "gemini-1.5-flash")
    EMBEDDING_MODEL: str = os.getenv("EMBEDDING_MODEL", "text-embedding-004")

    # Multi-Source Internet Research & Web Search
    WEB_SEARCH_PROVIDER: str = os.getenv("WEB_SEARCH_PROVIDER", "duckduckgo")  # duckduckgo, tavily, serpapi
    WEB_SEARCH_API_KEY: Optional[str] = os.getenv("WEB_SEARCH_API_KEY", None)
    TAVILY_API_KEY: Optional[str] = os.getenv("TAVILY_API_KEY", None)
    SERPAPI_API_KEY: Optional[str] = os.getenv("SERPAPI_API_KEY", None)
    WEB_SEARCH_MAX_RESULTS: int = int(os.getenv("WEB_SEARCH_MAX_RESULTS", "5"))
    WEB_SEARCH_CACHE_TTL_HOURS: int = int(os.getenv("WEB_SEARCH_CACHE_TTL_HOURS", "24"))
    ENABLE_LIVE_WEB_SEARCH: bool = os.getenv("ENABLE_LIVE_WEB_SEARCH", "true").lower() in ("true", "1", "yes")
    
    # CORS
    CORS_ORIGINS: List[str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ]

    class Config:
        env_file = ".env"
        extra = "allow"

settings = Settings()
