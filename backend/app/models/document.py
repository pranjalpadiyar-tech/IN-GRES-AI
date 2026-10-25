from typing import Optional, List, Dict, Any
from datetime import datetime, timezone
from pydantic import BaseModel, Field
from enum import Enum

class DocumentStatus(str, Enum):
    PENDING = "PENDING"
    PROCESSING = "PROCESSING"
    INDEXED = "INDEXED"
    FAILED = "FAILED"

class DocumentResponse(BaseModel):
    id: str
    user_id: str
    title: str
    original_filename: str
    file_size_bytes: int
    mime_type: str
    chunk_count: int = 0
    status: DocumentStatus
    summary: Optional[str] = None
    created_at: datetime

class DocumentChunkModel(BaseModel):
    id: Optional[str] = None
    document_id: str
    chunk_index: int
    text: str
    page_number: Optional[int] = None
    metadata: Dict[str, Any] = {}

class SummarizeResponse(BaseModel):
    document_id: str
    title: str
    summary: str
    key_findings: List[str] = []
    groundwater_metrics_mentioned: Dict[str, Any] = {}
