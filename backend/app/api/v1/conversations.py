from typing import List, Optional
from datetime import datetime, timezone
from bson import ObjectId
from fastapi import APIRouter, Depends, HTTPException, status, Query

from app.core.database import get_db
from app.api.deps import get_current_user
from app.models.user import UserRole
from app.models.conversation import (
    ConversationCreate,
    ConversationUpdate,
    ConversationResponse,
    ConversationDetailResponse,
    MessageResponse,
    MessageRole,
    SourceCitation,
)

router = APIRouter(prefix="/conversations", tags=["Conversations"])

@router.post("", response_model=ConversationResponse, status_code=status.HTTP_201_CREATED)
def create_conversation(
    conv_in: ConversationCreate,
    current_user: dict = Depends(get_current_user),
    db = Depends(get_db)
):
    user_id = current_user["id"]
    now = datetime.now(timezone.utc)
    
    title = conv_in.title or "New Groundwater Inquiry"
    
    conv_doc = {
        "user_id": user_id,
        "title": title,
        "pinned": False,
        "message_count": 0,
        "created_at": now,
        "updated_at": now,
        "last_message_preview": None,
    }
    
    res = db.conversations.insert_one(conv_doc)
    conv_id = str(res.inserted_id)
    
    # If initial message provided, save it
    if conv_in.initial_message:
        msg_doc = {
            "conversation_id": conv_id,
            "role": MessageRole.USER.value,
            "content": conv_in.initial_message,
            "citations": [],
            "language": current_user.get("preferred_language", "en"),
            "created_at": now,
            "feedback": None,
        }
        db.messages.insert_one(msg_doc)
        
        # Auto generate title from first message
        first_title = conv_in.initial_message[:45].strip()
        if len(conv_in.initial_message) > 45:
            first_title += "..."
            
        db.conversations.update_one(
            {"_id": res.inserted_id},
            {"$set": {
                "title": first_title,
                "message_count": 1,
                "last_message_preview": conv_in.initial_message[:80],
                "updated_at": now,
            }}
        )
        title = first_title
        
    return ConversationResponse(
        id=conv_id,
        user_id=user_id,
        title=title,
        pinned=False,
        message_count=1 if conv_in.initial_message else 0,
        created_at=now,
        updated_at=now,
        last_message_preview=conv_in.initial_message[:80] if conv_in.initial_message else None,
    )

@router.get("", response_model=List[ConversationResponse])
def list_conversations(
    q: Optional[str] = Query(None, description="Search term for conversation titles"),
    pinned: Optional[bool] = None,
    limit: int = Query(50, ge=1, le=100),
    skip: int = Query(0, ge=0),
    current_user: dict = Depends(get_current_user),
    db = Depends(get_db)
):
    if db is None:
        return []
    user_id = current_user["id"]
    query: dict = {"user_id": user_id}
    
    if q:
        query["title"] = {"$regex": q, "$options": "i"}
    if pinned is not None:
        query["pinned"] = pinned

    cursor = db.conversations.find(query).sort([("pinned", -1), ("updated_at", -1)]).skip(skip).limit(limit)
    
    results = []
    for doc in cursor:
        results.append(ConversationResponse(
            id=str(doc["_id"]),
            user_id=doc["user_id"],
            title=doc.get("title", "Untitled Conversation"),
            pinned=doc.get("pinned", False),
            message_count=doc.get("message_count", 0),
            created_at=doc.get("created_at", datetime.now(timezone.utc)),
            updated_at=doc.get("updated_at", datetime.now(timezone.utc)),
            last_message_preview=doc.get("last_message_preview"),
        ))
    return results

@router.get("/{conversation_id}", response_model=ConversationDetailResponse)
def get_conversation_detail(
    conversation_id: str,
    current_user: dict = Depends(get_current_user),
    db = Depends(get_db)
):
    user_id = current_user["id"]
    if db is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Conversation not found")
    try:
        conv = db.conversations.find_one({"_id": ObjectId(conversation_id)})
    except Exception:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid conversation ID")

    if not conv:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Conversation not found")

    # Ownership verification (Admins have master access)
    is_admin = current_user.get("role") in [UserRole.ADMIN.value, UserRole.SUPER_ADMIN.value]
    if conv["user_id"] != user_id and not is_admin:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied to this conversation")

    # Load messages
    msg_cursor = db.messages.find({"conversation_id": conversation_id}).sort("created_at", 1)
    messages = []
    for m in msg_cursor:
        citations = []
        for c in m.get("citations", []):
            citations.append(SourceCitation(
                title=c.get("title", "Official CGWB Report"),
                organization=c.get("organization", "Central Ground Water Board (CGWB)"),
                page=c.get("page"),
                url=c.get("url"),
                excerpt=c.get("excerpt", ""),
            ))
            
        messages.append(MessageResponse(
            id=str(m["_id"]),
            conversation_id=conversation_id,
            role=MessageRole(m["role"]),
            content=m["content"],
            citations=citations,
            language=m.get("language", "en"),
            created_at=m.get("created_at", datetime.now(timezone.utc)),
            feedback=m.get("feedback"),
        ))

    return ConversationDetailResponse(
        id=str(conv["_id"]),
        user_id=conv["user_id"],
        title=conv.get("title", "Untitled Conversation"),
        pinned=conv.get("pinned", False),
        message_count=len(messages),
        created_at=conv.get("created_at", datetime.now(timezone.utc)),
        updated_at=conv.get("updated_at", datetime.now(timezone.utc)),
        last_message_preview=conv.get("last_message_preview"),
        messages=messages,
    )

@router.patch("/{conversation_id}", response_model=ConversationResponse)
def update_conversation(
    conversation_id: str,
    updates: ConversationUpdate,
    current_user: dict = Depends(get_current_user),
    db = Depends(get_db)
):
    user_id = current_user["id"]
    if db is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Conversation not found")
    try:
        conv = db.conversations.find_one({"_id": ObjectId(conversation_id)})
    except Exception:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid conversation ID")

    if not conv:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Conversation not found")

    is_admin = current_user.get("role") in [UserRole.ADMIN.value, UserRole.SUPER_ADMIN.value]
    if conv["user_id"] != user_id and not is_admin:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")

    update_fields = {"updated_at": datetime.now(timezone.utc)}
    if updates.title is not None:
        update_fields["title"] = updates.title.strip()
    if updates.pinned is not None:
        update_fields["pinned"] = updates.pinned

    db.conversations.update_one({"_id": ObjectId(conversation_id)}, {"$set": update_fields})
    updated = db.conversations.find_one({"_id": ObjectId(conversation_id)})

    return ConversationResponse(
        id=str(updated["_id"]),
        user_id=updated["user_id"],
        title=updated.get("title"),
        pinned=updated.get("pinned", False),
        message_count=updated.get("message_count", 0),
        created_at=updated.get("created_at"),
        updated_at=updated.get("updated_at"),
        last_message_preview=updated.get("last_message_preview"),
    )

@router.delete("/{conversation_id}")
def delete_conversation(
    conversation_id: str,
    current_user: dict = Depends(get_current_user),
    db = Depends(get_db)
):
    user_id = current_user["id"]
    if db is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Conversation not found")
    try:
        conv = db.conversations.find_one({"_id": ObjectId(conversation_id)})
    except Exception:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid conversation ID")

    if not conv:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Conversation not found")

    is_admin = current_user.get("role") in [UserRole.ADMIN.value, UserRole.SUPER_ADMIN.value]
    if conv["user_id"] != user_id and not is_admin:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")

    # Delete conversation and all its messages
    db.conversations.delete_one({"_id": ObjectId(conversation_id)})
    db.messages.delete_many({"conversation_id": conversation_id})

    return {"message": "Conversation and associated messages deleted successfully."}
