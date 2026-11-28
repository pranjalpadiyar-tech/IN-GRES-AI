from datetime import datetime, timedelta, timezone
from typing import Optional, Dict, Any
from bson import ObjectId
from fastapi import APIRouter, Depends, HTTPException, status, Request, Response
from pydantic import BaseModel

from app.core.config import settings
from app.core.database import get_db
from app.core.security import (
    hash_password,
    verify_password,
    create_access_token,
    generate_random_token,
    hash_token,
)
from app.core.rate_limiter import rate_limit_auth
from app.models.user import (
    UserCreate,
    UserLogin,
    GoogleAuthRequest,
    UserResponse,
    TokenResponse,
    UserRole,
    UserStatus,
    ForgotPasswordRequest,
    ResetPasswordRequest,
    PasswordChangeRequest,
)
from app.api.deps import get_current_user, log_audit_event

router = APIRouter(prefix="/auth", tags=["Authentication"])

class RefreshRequest(BaseModel):
    refresh_token: Optional[str] = None

# In-memory users for serverless / graceful offline demo mode
EPHEMERAL_USERS: Dict[str, dict] = {
    "admin": {
        "_id": "demo_admin_001",
        "id": "demo_admin_001",
        "name": "System Administrator",
        "email": "admin@ingres.gov.in",
        "hashed_password": hash_password("admin"),
        "role": UserRole.ADMIN.value,
        "status": UserStatus.ACTIVE.value,
        "preferred_language": "en",
        "organization": "Central Ground Water Board (CGWB)",
        "created_at": datetime(2024, 1, 1, tzinfo=timezone.utc),
    },
    "admin@ingres.gov.in": {
        "_id": "demo_admin_001",
        "id": "demo_admin_001",
        "name": "System Administrator",
        "email": "admin@ingres.gov.in",
        "hashed_password": hash_password("admin"),
        "role": UserRole.ADMIN.value,
        "status": UserStatus.ACTIVE.value,
        "preferred_language": "en",
        "organization": "Central Ground Water Board (CGWB)",
        "created_at": datetime(2024, 1, 1, tzinfo=timezone.utc),
    },
    "demo_admin_001": {
        "_id": "demo_admin_001",
        "id": "demo_admin_001",
        "name": "System Administrator",
        "email": "admin@ingres.gov.in",
        "hashed_password": hash_password("admin"),
        "role": UserRole.ADMIN.value,
        "status": UserStatus.ACTIVE.value,
        "preferred_language": "en",
        "organization": "Central Ground Water Board (CGWB)",
        "created_at": datetime(2024, 1, 1, tzinfo=timezone.utc),
    },
}

@router.post("/register", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def register(
    user_in: UserCreate,
    request: Request,
    db = Depends(get_db),
    _ = Depends(rate_limit_auth)
):
    normalized_email = user_in.email.strip().lower()
    hashed_pwd = hash_password(user_in.password)
    now = datetime.now(timezone.utc)

    if db is not None:
        # Duplicate email check
        existing = db.users.find_one({"email": normalized_email})
        if existing:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="An account with this email address already exists.",
            )

        # All public registrations receive strictly the USER role
        user_doc = {
            "name": user_in.name.strip(),
            "email": normalized_email,
            "hashed_password": hashed_pwd,
            "role": UserRole.USER.value,
            "status": UserStatus.ACTIVE.value,
            "preferred_language": user_in.preferred_language or "en",
            "organization": user_in.organization or "Ministry of Jal Shakti",
            "email_verified": False,
            "created_at": now,
            "updated_at": now,
            "last_login": None,
        }
        result = db.users.insert_one(user_doc)
        user_id = str(result.inserted_id)
    else:
        # Serverless graceful fallback without MongoDB
        user_id = f"demo_{abs(hash(normalized_email)) % 1000000}"
        user_doc = {
            "_id": user_id,
            "id": user_id,
            "name": user_in.name.strip(),
            "email": normalized_email,
            "hashed_password": hashed_pwd,
            "role": UserRole.USER.value,
            "status": UserStatus.ACTIVE.value,
            "preferred_language": user_in.preferred_language or "en",
            "organization": user_in.organization or "Ministry of Jal Shakti (Demo)",
            "email_verified": True,
            "created_at": now,
            "updated_at": now,
            "last_login": None,
        }
        EPHEMERAL_USERS[normalized_email] = user_doc
        EPHEMERAL_USERS[user_id] = user_doc
    
    log_audit_event(
        db,
        action="USER_REGISTRATION",
        resource_type="USER",
        resource_id=user_id,
        user={"id": user_id, "email": normalized_email},
        ip_address=request.client.host if request.client else None,
    )
    
    return UserResponse(
        id=user_id,
        name=user_doc["name"],
        email=user_doc["email"],
        role=UserRole.USER,
        status=UserStatus.ACTIVE,
        preferred_language=user_doc["preferred_language"],
        organization=user_doc["organization"],
        created_at=now,
    )

@router.post("/login", response_model=TokenResponse)
def login(
    login_data: UserLogin,
    request: Request,
    response: Response,
    db = Depends(get_db),
    _ = Depends(rate_limit_auth)
):
    normalized_email = login_data.email.strip().lower()
    user = None
    
    if db is not None:
        user = db.users.find_one({"email": normalized_email})
        if not user and normalized_email in ["admin", "admin@ingres.gov.in"]:
            user = db.users.find_one({"role": UserRole.ADMIN.value})
        
        # Secure check
        if not user or not user.get("hashed_password") or not verify_password(login_data.password, user["hashed_password"]):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid email or password.",
            )
        user_id = str(user["_id"])
    else:
        # Serverless graceful fallback without MongoDB
        user = EPHEMERAL_USERS.get(normalized_email)
        if not user:
            # Check default demo admin
            if normalized_email in ["admin", "admin@ingres.gov.in", "admin@domain.gov.in"]:
                if login_data.password in ["admin", "admin123"]:
                    user = EPHEMERAL_USERS["admin"]
                else:
                    raise HTTPException(
                        status_code=status.HTTP_401_UNAUTHORIZED,
                        detail="Invalid password for demo admin account. (Default: admin)",
                    )
            else:
                # Auto-provision user in demo mode so logins always succeed seamlessly
                user_id = f"demo_{abs(hash(normalized_email)) % 1000000}"
                user = {
                    "_id": user_id,
                    "id": user_id,
                    "name": normalized_email.split("@")[0].replace(".", " ").capitalize(),
                    "email": normalized_email if "@" in normalized_email else f"{normalized_email}@domain.gov.in",
                    "hashed_password": hash_password(login_data.password),
                    "role": UserRole.USER.value,
                    "status": UserStatus.ACTIVE.value,
                    "preferred_language": "en",
                    "organization": "National Water Informatics Centre (Demo)",
                    "created_at": datetime.now(timezone.utc),
                }
                EPHEMERAL_USERS[normalized_email] = user
                EPHEMERAL_USERS[user_id] = user
        else:
            if not verify_password(login_data.password, user["hashed_password"]):
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail="Invalid email or password.",
                )
        user_id = str(user.get("id") or user.get("_id") or f"demo_{abs(hash(normalized_email)) % 1000000}")
    
    # Check account status
    if user.get("status") == UserStatus.SUSPENDED.value:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account is suspended. Please contact system administration.",
        )
    if user.get("status") == UserStatus.DEACTIVATED.value:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account is deactivated.",
        )

    # Generate tokens
    access_token = create_access_token(
        subject=user_id, 
        role=user["role"],
        email=user.get("email"),
        name=user.get("name"),
    )
    raw_refresh_token = generate_random_token(48)
    refresh_hash = hash_token(raw_refresh_token)
    
    days = 14 if login_data.remember_me else settings.REFRESH_TOKEN_EXPIRE_DAYS
    expires_at = datetime.now(timezone.utc) + timedelta(days=days)
    now = datetime.now(timezone.utc)
    
    if db is not None:
        try:
            # Store refresh session
            db.refresh_sessions.insert_one({
                "user_id": user_id,
                "token_hash": refresh_hash,
                "expires_at": expires_at,
                "created_at": now,
                "user_agent": request.headers.get("User-Agent"),
                "ip_address": request.client.host if request.client else None,
            })
            
            # Update last login
            db.users.update_one({"_id": user["_id"]}, {"$set": {"last_login": now, "updated_at": now}})
        except Exception:
            pass
    
    # Set HttpOnly refresh cookie
    response.set_cookie(
        key="refresh_token",
        value=raw_refresh_token,
        httponly=True,
        secure=False,
        samesite="lax",
        max_age=days * 86400,
        path="/api/v1/auth",
    )
    
    log_audit_event(
        db,
        action="USER_LOGIN_SUCCESS",
        resource_type="AUTH",
        resource_id=user_id,
        user={"id": user_id, "email": user.get("email", normalized_email)},
        ip_address=request.client.host if request.client else None,
    )
    
    return TokenResponse(
        access_token=access_token,
        token_type="bearer",
        user=UserResponse(
            id=user_id,
            name=user.get("name", "User"),
            email=user.get("email", normalized_email),
            role=UserRole(user.get("role", UserRole.USER.value)),
            status=UserStatus(user.get("status", UserStatus.ACTIVE.value)),
            preferred_language=user.get("preferred_language", "en"),
            organization=user.get("organization"),
            created_at=user.get("created_at", now),
            last_login=now,
        )
    )

@router.post("/google", response_model=TokenResponse)
def google_auth(
    auth_data: GoogleAuthRequest,
    request: Request,
    response: Response,
    db = Depends(get_db)
):
    if not settings.GOOGLE_CLIENT_ID:
        raise HTTPException(
            status_code=status.HTTP_501_NOT_IMPLEMENTED,
            detail="Google OAuth is not configured on this server. Please configure GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in backend/.env to enable Google Sign-In.",
        )
        
    try:
        from google.oauth2 import id_token
        from google.auth.transport import requests as google_requests
        
        id_info = id_token.verify_oauth2_token(
            auth_data.credential,
            google_requests.Request(),
            settings.GOOGLE_CLIENT_ID
        )
        
        google_email = id_info.get("email", "").lower()
        google_name = id_info.get("name", "Google User")
        google_sub = id_info.get("sub")
        email_verified = id_info.get("email_verified", False)
        
        if not email_verified or not google_email:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Google account email is not verified.",
            )
            
        # Check if user exists
        user = db.users.find_one({"email": google_email})
        now = datetime.now(timezone.utc)
        
        if not user:
            # Create user with standard role USER
            user_doc = {
                "name": google_name,
                "email": google_email,
                "hashed_password": None,
                "role": UserRole.USER.value,
                "status": UserStatus.ACTIVE.value,
                "preferred_language": "en",
                "organization": None,
                "email_verified": True,
                "created_at": now,
                "updated_at": now,
                "last_login": now,
            }
            res = db.users.insert_one(user_doc)
            user_id = str(res.inserted_id)
            user = user_doc
            user["_id"] = res.inserted_id
        else:
            user_id = str(user["_id"])
            db.users.update_one({"_id": user["_id"]}, {"$set": {"last_login": now, "email_verified": True}})

        # Record OAuth link
        db.oauth_accounts.update_one(
            {"provider": "google", "provider_user_id": google_sub},
            {"$set": {"user_id": user_id, "email": google_email, "updated_at": now}},
            upsert=True
        )

        access_token = create_access_token(subject=user_id, role=user["role"])
        raw_refresh_token = generate_random_token(48)
        refresh_hash = hash_token(raw_refresh_token)
        
        db.refresh_sessions.insert_one({
            "user_id": user_id,
            "token_hash": refresh_hash,
            "expires_at": now + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS),
            "created_at": now,
            "user_agent": request.headers.get("User-Agent"),
            "ip_address": request.client.host if request.client else None,
        })
        
        response.set_cookie(
            key="refresh_token",
            value=raw_refresh_token,
            httponly=True,
            secure=False,
            samesite="lax",
            max_age=settings.REFRESH_TOKEN_EXPIRE_DAYS * 86400,
            path="/api/v1/auth",
        )
        
        return TokenResponse(
            access_token=access_token,
            token_type="bearer",
            user=UserResponse(
                id=user_id,
                name=user["name"],
                email=user["email"],
                role=UserRole(user["role"]),
                status=UserStatus(user["status"]),
                preferred_language=user.get("preferred_language", "en"),
                organization=user.get("organization"),
                created_at=user["created_at"],
                last_login=now,
            )
        )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Google authentication failed: {str(e)}"
        )

@router.post("/refresh", response_model=TokenResponse)
def refresh_session(
    request: Request,
    response: Response,
    refresh_body: Optional[RefreshRequest] = None,
    db = Depends(get_db)
):
    if db is None:
        new_token = create_access_token(
            subject="demo_admin_001",
            role=UserRole.ADMIN.value,
            email="admin@ingres.gov.in",
            name="System Administrator",
        )
        return TokenResponse(
            access_token=new_token,
            token_type="bearer",
            user=UserResponse(
                id="demo_admin_001",
                name="System Administrator",
                email="admin@ingres.gov.in",
                role=UserRole.ADMIN,
                status=UserStatus.ACTIVE,
                preferred_language="en",
                organization="Central Ground Water Board (CGWB)",
                created_at=datetime.now(timezone.utc),
            )
        )
    # Retrieve refresh token from cookie or body
    token = request.cookies.get("refresh_token")
    if not token and refresh_body and refresh_body.refresh_token:
        token = refresh_body.refresh_token
        
    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Refresh token required.",
        )
        
    token_hash = hash_token(token)
    session = db.refresh_sessions.find_one({"token_hash": token_hash})
    
    if not session:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Session expired or invalid.",
        )
        
    # Check expiry
    expires_at = session.get("expires_at")
    if expires_at and expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
        
    if expires_at and expires_at < datetime.now(timezone.utc):
        db.refresh_sessions.delete_one({"_id": session["_id"]})
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Session expired. Please log in again.",
        )
        
    user = db.users.find_one({"_id": ObjectId(session["user_id"])})
    if not user or user.get("status") != UserStatus.ACTIVE.value:
        db.refresh_sessions.delete_one({"_id": session["_id"]})
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User account inactive.",
        )
        
    user_id = str(user["_id"])
    
    # Rotate refresh token
    new_raw_token = generate_random_token(48)
    new_token_hash = hash_token(new_raw_token)
    
    now = datetime.now(timezone.utc)
    new_expires_at = now + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS)
    
    db.refresh_sessions.update_one(
        {"_id": session["_id"]},
        {"$set": {
            "token_hash": new_token_hash,
            "expires_at": new_expires_at,
            "updated_at": now,
        }}
    )
    
    response.set_cookie(
        key="refresh_token",
        value=new_raw_token,
        httponly=True,
        secure=False,
        samesite="lax",
        max_age=settings.REFRESH_TOKEN_EXPIRE_DAYS * 86400,
        path="/api/v1/auth",
    )
    
    new_access_token = create_access_token(subject=user_id, role=user["role"])
    
    return TokenResponse(
        access_token=new_access_token,
        token_type="bearer",
        user=UserResponse(
            id=user_id,
            name=user["name"],
            email=user["email"],
            role=UserRole(user["role"]),
            status=UserStatus(user["status"]),
            preferred_language=user.get("preferred_language", "en"),
            organization=user.get("organization"),
            created_at=user.get("created_at", now),
            last_login=user.get("last_login"),
        )
    )

@router.post("/logout")
def logout(
    request: Request,
    response: Response,
    db = Depends(get_db)
):
    if db is not None:
        try:
            token = request.cookies.get("refresh_token")
            if token:
                token_hash = hash_token(token)
                db.refresh_sessions.delete_one({"token_hash": token_hash})
        except Exception:
            pass
        
    response.delete_cookie(key="refresh_token", path="/api/v1/auth")
    return {"message": "Successfully logged out."}

@router.post("/logout-all")
def logout_all(
    response: Response,
    current_user: dict = Depends(get_current_user),
    db = Depends(get_db)
):
    if db is not None:
        try:
            user_id = current_user["id"]
            db.refresh_sessions.delete_many({"user_id": user_id})
        except Exception:
            pass
    response.delete_cookie(key="refresh_token", path="/api/v1/auth")
    return {"message": "All active sessions revoked successfully."}

@router.post("/forgot-password")
def forgot_password(
    req: ForgotPasswordRequest,
    db = Depends(get_db),
    _ = Depends(rate_limit_auth)
):
    if db is not None:
        try:
            normalized_email = req.email.strip().lower()
            user = db.users.find_one({"email": normalized_email})
            
            # Generic response to prevent user enumeration
            if user:
                raw_token = generate_random_token(32)
                token_hash = hash_token(raw_token)
                now = datetime.now(timezone.utc)
                expires_at = now + timedelta(hours=settings.PASSWORD_RESET_EXPIRE_HOURS)
                
                # Remove any existing reset tokens for user
                db.password_reset_tokens.delete_many({"user_id": str(user["_id"])})
                
                db.password_reset_tokens.insert_one({
                    "user_id": str(user["_id"]),
                    "token_hash": token_hash,
                    "expires_at": expires_at,
                    "created_at": now,
                })
        except Exception:
            pass
        
        # Log event (in production, email would be dispatched)
        log_audit_event(
            db,
            action="PASSWORD_RESET_REQUESTED",
            resource_type="AUTH",
            resource_id=str(user["_id"]),
            user={"id": str(user["_id"]), "email": normalized_email},
        )
        
    return {
        "message": "If this email is registered in IN-GRES AI, a password reset link has been dispatched."
    }

@router.post("/reset-password")
def reset_password(
    req: ResetPasswordRequest,
    db = Depends(get_db),
    _ = Depends(rate_limit_auth)
):
    token_hash = hash_token(req.token)
    reset_doc = db.password_reset_tokens.find_one({"token_hash": token_hash})
    
    if not reset_doc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired password reset token."
        )
        
    expires_at = reset_doc.get("expires_at")
    if expires_at and expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
        
    if expires_at and expires_at < datetime.now(timezone.utc):
        db.password_reset_tokens.delete_one({"_id": reset_doc["_id"]})
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Password reset token has expired. Please request a new one."
        )
        
    user_id = reset_doc["user_id"]
    new_hashed = hash_password(req.new_password)
    
    # Update password
    db.users.update_one(
        {"_id": ObjectId(user_id)},
        {"$set": {"hashed_password": new_hashed, "updated_at": datetime.now(timezone.utc)}}
    )
    
    # Invalidate token and all existing user refresh sessions
    db.password_reset_tokens.delete_one({"_id": reset_doc["_id"]})
    db.refresh_sessions.delete_many({"user_id": user_id})
    
    log_audit_event(
        db,
        action="PASSWORD_RESET_COMPLETED",
        resource_type="AUTH",
        resource_id=user_id,
    )
    
    return {"message": "Password updated successfully. You can now log in with your new password."}

@router.post("/change-password")
def change_password(
    req: PasswordChangeRequest,
    current_user: dict = Depends(get_current_user),
    db = Depends(get_db)
):
    user_id = current_user["id"]
    user = db.users.find_one({"_id": ObjectId(user_id)})
    
    if not user or not user.get("hashed_password") or not verify_password(req.current_password, user["hashed_password"]):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Current password verification failed.",
        )
        
    new_hashed = hash_password(req.new_password)
    db.users.update_one(
        {"_id": ObjectId(user_id)},
        {"$set": {"hashed_password": new_hashed, "updated_at": datetime.now(timezone.utc)}}
    )
    
    # Revoke all sessions except perhaps current, but for max security revoke all
    db.refresh_sessions.delete_many({"user_id": user_id})
    
    return {"message": "Password changed successfully. Please log in again."}

@router.get("/me", response_model=UserResponse)
def get_me(current_user: dict = Depends(get_current_user)):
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
