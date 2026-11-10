from typing import Optional, List, Any
from datetime import datetime, timezone
from pydantic import BaseModel, Field
from enum import Enum

class MessageRole(str, Enum):
    USER = "user"
    ASSISTANT = "assistant"
    SYSTEM = "system"

class SourceCitation(BaseModel):
    title: str
    organization: str = "Central Ground Water Board (CGWB)"
    page: Optional[int] = None
    url: Optional[str] = None
    excerpt: str
    category: Optional[str] = None
    reliability: Optional[str] = None
    source_type: Optional[str] = None  # "official_db", "live_search", "knowledge_base", "academic_research"
    published_date: Optional[str] = None

class MessageCreate(BaseModel):
    content: str = Field(..., min_length=1)
    language: str = "en"
    stream: bool = False

class ChatRequest(BaseModel):
    conversation_id: Optional[str] = None
    message: str = Field(..., min_length=1)
    language: str = "en"
    stream: bool = False

class FeedbackRequest(BaseModel):
    message_id: str
    rating: int = Field(..., ge=-1, le=1)  # 1 for up, -1 for down
    comment: Optional[str] = None

class MessageResponse(BaseModel):
    id: str
    conversation_id: str
    role: MessageRole
    content: str
    citations: List[SourceCitation] = []
    language: str = "en"
    created_at: datetime
    feedback: Optional[int] = None

class ConversationCreate(BaseModel):
    title: Optional[str] = None
    initial_message: Optional[str] = None

class ConversationUpdate(BaseModel):
    title: Optional[str] = None
    pinned: Optional[bool] = None

class ConversationResponse(BaseModel):
    id: str
    user_id: str
    title: str
    pinned: bool = False
    message_count: int = 0
    created_at: datetime
    updated_at: datetime
    last_message_preview: Optional[str] = None

class ConversationDetailResponse(ConversationResponse):
    messages: List[MessageResponse] = []
