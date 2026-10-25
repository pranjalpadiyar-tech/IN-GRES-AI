from typing import List, Dict, Any
from datetime import datetime, timezone
from bson import ObjectId
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel

from app.core.database import get_db
from app.models.user import UserResponse, UserUpdate, UserRole, UserStatus
from app.api.deps import get_current_user

router = APIRouter(prefix="/users", tags=["User Settings"])

class SessionItem(BaseModel):
    id: str
    user_agent: str = "Unknown Browser"
    ip_address: str = "Unknown IP"
    created_at: datetime
    expires_at: datetime

@router.get("/me", response_model=UserResponse)
def get_user_profile(current_user: dict = Depends(get_current_user)):
    return UserResponse(
        id=current_user["id"],
        name=current_user["name"],
        email=current_user["email"],
        role=UserRole(current_user["role"]),
        status=UserStatus(current_user["status"]),
        preferred_language=current_user.get("preferred_language", "en"),
        organization=current_user.get("organization"),
        created_at=current_user["created_at"],
        last_login=current_user.get("last_login"),
    )

@router.patch("/me", response_model=UserResponse)
def update_user_profile(
    updates: UserUpdate,
    current_user: dict = Depends(get_current_user),
    db = Depends(get_db)
):
    user_id = current_user["id"]
    update_data: Dict[str, Any] = {"updated_at": datetime.now(timezone.utc)}
    
    if updates.name is not None:
        update_data["name"] = updates.name.strip()
    if updates.preferred_language is not None:
        update_data["preferred_language"] = updates.preferred_language.strip()
    if updates.organization is not None:
        update_data["organization"] = updates.organization.strip()

    # Note: Users cannot edit their role or status here!

    db.users.update_one({"_id": ObjectId(user_id)}, {"$set": update_data})
    updated_user = db.users.find_one({"_id": ObjectId(user_id)})
    
    return UserResponse(
        id=user_id,
        name=updated_user["name"],
        email=updated_user["email"],
        role=UserRole(updated_user["role"]),
        status=UserStatus(updated_user["status"]),
        preferred_language=updated_user.get("preferred_language", "en"),
        organization=updated_user.get("organization"),
        created_at=updated_user["created_at"],
        last_login=updated_user.get("last_login"),
    )

@router.get("/me/sessions", response_model=List[SessionItem])
def get_active_sessions(
    current_user: dict = Depends(get_current_user),
    db = Depends(get_db)
):
    user_id = current_user["id"]
    sessions = list(db.refresh_sessions.find({"user_id": user_id}).sort("created_at", -1))
    
    result = []
    for s in sessions:
        result.append(SessionItem(
            id=str(s["_id"]),
            user_agent=s.get("user_agent") or "Unknown Device",
            ip_address=s.get("ip_address") or "Unknown IP",
            created_at=s.get("created_at", datetime.now(timezone.utc)),
            expires_at=s.get("expires_at", datetime.now(timezone.utc)),
        ))
    return result

@router.delete("/me/sessions/{session_id}")
def revoke_session(
    session_id: str,
    current_user: dict = Depends(get_current_user),
    db = Depends(get_db)
):
    user_id = current_user["id"]
    try:
        res = db.refresh_sessions.delete_one({"_id": ObjectId(session_id), "user_id": user_id})
    except Exception:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid session identifier")
        
    if res.deleted_count == 0:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Session not found or already revoked")
        
    return {"message": "Session revoked successfully."}
