import json
import asyncio
from datetime import datetime, timezone
from typing import Optional
from bson import ObjectId
from fastapi import APIRouter, Depends, HTTPException, status, Request
from fastapi.responses import StreamingResponse

from app.core.database import get_db
from app.api.deps import get_current_user_optional
from app.core.rate_limiter import rate_limit_chat
from app.models.conversation import (
    ChatRequest,
    FeedbackRequest,
    MessageResponse,
    MessageRole,
    SourceCitation,
)
from app.services.ai_service import ai_service

router = APIRouter(prefix="/chat", tags=["AI Chatbot"])

@router.post("")
async def send_chat_message(
    chat_req: ChatRequest,
    request: Request,
    current_user: Optional[dict] = Depends(get_current_user_optional),
    db = Depends(get_db),
    _ = Depends(rate_limit_chat)
):
    user_id = current_user["id"] if current_user else "guest"
    now = datetime.now(timezone.utc)
    conv_id = chat_req.conversation_id
    conv = None
    formatted_history = []
    
    # 1. Resolve or create conversation if DB is available
    if db is not None:
        if conv_id:
            try:
                conv = db.conversations.find_one({"_id": ObjectId(conv_id)})
                if conv and conv.get("user_id") not in [user_id, "guest"]:
                    conv = None
            except Exception:
                conv = None

        if not conv:
            generated_title = chat_req.message[:45].strip()
            if len(chat_req.message) > 45:
                generated_title += "..."
                
            conv_doc = {
                "user_id": user_id,
                "title": generated_title,
                "pinned": False,
                "message_count": 0,
                "created_at": now,
                "updated_at": now,
                "last_message_preview": chat_req.message[:80],
            }
            try:
                res = db.conversations.insert_one(conv_doc)
                conv_id = str(res.inserted_id)
            except Exception:
                conv_id = conv_id or f"ephem_{int(now.timestamp())}"

        # 2. Retrieve prior conversation history for contextual memory
        try:
            history_cursor = db.messages.find({"conversation_id": conv_id}).sort("created_at", -1).limit(6)
            history_docs = list(history_cursor)[::-1]
            formatted_history = [{"role": m["role"], "content": m["content"]} for m in history_docs]
        except Exception:
            formatted_history = []

        # 3. Persist new user message
        try:
            user_msg_doc = {
                "conversation_id": conv_id,
                "role": MessageRole.USER.value,
                "content": chat_req.message,
                "citations": [],
                "language": chat_req.language,
                "created_at": now,
                "feedback": None,
            }
            db.messages.insert_one(user_msg_doc)
        except Exception:
            pass
    else:
        conv_id = conv_id or f"ephem_{int(now.timestamp())}"

    # 4. If streaming requested:
    if chat_req.stream:
        async def event_generator():
            # Generate grounded response once in a single pass
            full_response_text, citations, follow_ups = await ai_service.generate_response(
                chat_req.message, formatted_history, chat_req.language, db=db
            )

            # Stream tokens smoothly to client
            words = full_response_text.split(" ")
            for i, word in enumerate(words):
                chunk = word + (" " if i < len(words) - 1 else "")
                yield f"data: {json.dumps({'token': chunk})}\n\n"
                await asyncio.sleep(0.012)

            asst_id = f"msg_{int(datetime.now(timezone.utc).timestamp())}"
            if db is not None:
                try:
                    # Save assistant message
                    asst_msg_doc = {
                        "conversation_id": conv_id,
                        "role": MessageRole.ASSISTANT.value,
                        "content": full_response_text,
                        "citations": [c.model_dump() for c in citations],
                        "language": chat_req.language,
                        "created_at": datetime.now(timezone.utc),
                        "feedback": None,
                    }
                    res_asst = db.messages.insert_one(asst_msg_doc)
                    asst_id = str(res_asst.inserted_id)

                    # Update conversation
                    msg_count = db.messages.count_documents({"conversation_id": conv_id})
                    db.conversations.update_one(
                        {"_id": ObjectId(conv_id)},
                        {"$set": {
                            "updated_at": datetime.now(timezone.utc),
                            "message_count": msg_count,
                            "last_message_preview": full_response_text[:80],
                        }}
                    )
                except Exception:
                    pass

            final_payload = {
                "done": True,
                "message_id": asst_id,
                "conversation_id": conv_id,
                "content": full_response_text,
                "citations": [c.model_dump() for c in citations],
                "follow_ups": follow_ups,
            }
            yield f"data: {json.dumps(final_payload)}\n\n"

        return StreamingResponse(
            event_generator(),
            media_type="text/event-stream",
            headers={
                "Cache-Control": "no-cache",
                "Connection": "keep-alive",
                "X-Accel-Buffering": "no",
                "Content-Type": "text/event-stream; charset=utf-8",
            },
        )

    # 5. Non-streaming regular response
    answer, citations, follow_ups = await ai_service.generate_response(
        chat_req.message, formatted_history, chat_req.language, db=db
    )

    asst_id = f"msg_{int(datetime.now(timezone.utc).timestamp())}"
    asst_time = datetime.now(timezone.utc)
    if db is not None:
        try:
            asst_msg_doc = {
                "conversation_id": conv_id,
                "role": MessageRole.ASSISTANT.value,
                "content": answer,
                "citations": [c.model_dump() for c in citations],
                "language": chat_req.language,
                "created_at": asst_time,
                "feedback": None,
            }
            res_asst = db.messages.insert_one(asst_msg_doc)
            asst_id = str(res_asst.inserted_id)

            # Update conversation
            msg_count = db.messages.count_documents({"conversation_id": conv_id})
            db.conversations.update_one(
                {"_id": ObjectId(conv_id)},
                {"$set": {
                    "updated_at": datetime.now(timezone.utc),
                    "message_count": msg_count,
                    "last_message_preview": answer[:80],
                }}
            )
        except Exception:
            pass

    return {
        "message": MessageResponse(
            id=asst_id,
            conversation_id=conv_id,
            role=MessageRole.ASSISTANT,
            content=answer,
            citations=citations,
            language=chat_req.language,
            created_at=asst_time,
            feedback=None,
        ),
        "follow_ups": follow_ups,
    }

@router.post("/feedback")
def submit_feedback(
    fb_req: FeedbackRequest,
    current_user: Optional[dict] = Depends(get_current_user_optional),
    db = Depends(get_db)
):
    try:
        msg = db.messages.find_one({"_id": ObjectId(fb_req.message_id)})
    except Exception:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid message ID")

    if not msg:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Message not found")

    # Update message rating
    db.messages.update_one(
        {"_id": ObjectId(fb_req.message_id)},
        {"$set": {"feedback": fb_req.rating}}
    )

    # Record in feedback collection
    user_id = current_user["id"] if current_user else "guest"
    db.chatbot_feedback.insert_one({
        "message_id": fb_req.message_id,
        "user_id": user_id,
        "rating": fb_req.rating,
        "comment": fb_req.comment,
        "timestamp": datetime.now(timezone.utc),
    })

    return {"message": "Feedback recorded. Thank you for helping improve IN-GRES AI!"}
