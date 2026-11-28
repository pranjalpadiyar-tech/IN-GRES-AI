from typing import Optional, List
from datetime import datetime, timezone
from bson import ObjectId
from fastapi import Depends, HTTPException, status, Request
from fastapi.security import OAuth2PasswordBearer
from app.core.database import get_db
from app.core.security import decode_access_token
from app.models.user import UserRole, UserStatus

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/v1/auth/login", auto_error=False)

def get_current_user(
    request: Request,
    token: Optional[str] = Depends(oauth2_scheme),
    db = Depends(get_db)
) -> dict:
    # Also check Authorization header or cookie
    if not token:
        auth_header = request.headers.get("Authorization")
        if auth_header and auth_header.startswith("Bearer "):
            token = auth_header.split(" ")[1]
        elif "access_token" in request.cookies:
            token = request.cookies.get("access_token")

    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required",
            headers={"WWW-Authenticate": "Bearer"},
        )

    payload = decode_access_token(token)
    if not payload:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired authentication token",
            headers={"WWW-Authenticate": "Bearer"},
        )

    user_id = payload.get("sub")
    if not user_id:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token missing subject identifier",
            headers={"WWW-Authenticate": "Bearer"},
        )

    user = None
    if db is not None:
        try:
            user = db.users.find_one({"_id": ObjectId(user_id)})
        except Exception:
            user = None
    else:
        from app.api.v1.auth import EPHEMERAL_USERS
        user = EPHEMERAL_USERS.get(user_id) or EPHEMERAL_USERS.get(payload.get("email", ""))
        if not user:
            user = {
                "_id": user_id,
                "id": user_id,
                "name": payload.get("name", "Demo User"),
                "email": payload.get("email", "user@ingres.gov.in"),
                "role": payload.get("role", UserRole.USER.value),
                "status": UserStatus.ACTIVE.value,
                "preferred_language": "en",
                "organization": "National Water Informatics Centre (Demo)",
                "created_at": datetime.now(timezone.utc),
            }

    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User account no longer exists",
        )

    # Reject suspended or deactivated accounts
    user_status = user.get("status", UserStatus.ACTIVE.value)
    if user_status == UserStatus.SUSPENDED.value:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account has been suspended. Please contact administrator.",
        )
    if user_status == UserStatus.DEACTIVATED.value:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account is deactivated.",
        )

    user["id"] = str(user.get("id") or user.get("_id") or user_id)
    return user

def get_current_user_optional(
    request: Request,
    token: Optional[str] = Depends(oauth2_scheme),
    db = Depends(get_db)
) -> Optional[dict]:
    """Return the authenticated user if token is valid, otherwise None for public/guest access."""
    if not token:
        auth_header = request.headers.get("Authorization")
        if auth_header and auth_header.startswith("Bearer "):
            token = auth_header.split(" ")[1]
        elif "access_token" in request.cookies:
            token = request.cookies.get("access_token")

    if not token:
        return None

    payload = decode_access_token(token)
    if not payload:
        return None

    user_id = payload.get("sub")
    if not user_id:
        return None

    try:
        user = db.users.find_one({"_id": ObjectId(user_id)})
    except Exception:
        return None

    if not user:
        return None

    user_status = user.get("status", UserStatus.ACTIVE.value)
    if user_status in [UserStatus.SUSPENDED.value, UserStatus.DEACTIVATED.value]:
        return None

    user["id"] = str(user.get("id") or user.get("_id") or user_id)
    return user

def require_roles(*allowed_roles: UserRole):
    def role_checker(current_user: dict = Depends(get_current_user)) -> dict:
        user_role = current_user.get("role", UserRole.USER.value)
        # SUPER_ADMIN has access to everything
        if user_role == UserRole.SUPER_ADMIN.value:
            return current_user
        
        allowed_values = [r.value if isinstance(r, UserRole) else r for r in allowed_roles]
        if user_role not in allowed_values:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Access denied: Required role '{[r.value for r in allowed_roles]}', your role is '{user_role}'"
            )
        return current_user
    return role_checker

require_admin = require_roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
require_researcher_or_admin = require_roles(UserRole.RESEARCHER, UserRole.ADMIN, UserRole.SUPER_ADMIN)

def log_audit_event(
    db,
    action: str,
    resource_type: str,
    resource_id: Optional[str] = None,
    user: Optional[dict] = None,
    details: Optional[dict] = None,
    ip_address: Optional[str] = None,
):
    if db is None:
        return
    try:
        audit_doc = {
            "user_id": user["id"] if user else None,
            "user_email": user.get("email") if user else "anonymous",
            "action": action,
            "resource_type": resource_type,
            "resource_id": resource_id,
            "details": details or {},
            "ip_address": ip_address,
            "timestamp": datetime.now(timezone.utc),
        }
        db.audit_logs.insert_one(audit_doc)
    except Exception as e:
        print(f"Failed to log audit event: {e}")
