import sys
import argparse
from datetime import datetime, timezone
from app.core.database import db_manager, get_db
from app.core.security import hash_password
from app.models.user import UserRole, UserStatus

def bootstrap_super_admin(email: str, password: str, name: str = "Super Administrator"):
    """
    Controlled CLI command to initialize or update the initial Super Administrator.
    """
    db = get_db()
    normalized_email = email.strip().lower()
    
    if len(password) < 8:
        print("Error: Password must be at least 8 characters long.")
        sys.exit(1)
        
    hashed = hash_password(password)
    now = datetime.now(timezone.utc)
    
    existing = db.users.find_one({"email": normalized_email})
    if existing:
        db.users.update_one(
            {"_id": existing["_id"]},
            {"$set": {
                "name": name,
                "hashed_password": hashed,
                "role": UserRole.SUPER_ADMIN.value,
                "status": UserStatus.ACTIVE.value,
                "email_verified": True,
                "updated_at": now,
            }}
        )
        print(f"Successfully elevated existing user '{normalized_email}' to SUPER_ADMIN role.")
    else:
        user_doc = {
            "name": name,
            "email": normalized_email,
            "hashed_password": hashed,
            "role": UserRole.SUPER_ADMIN.value,
            "status": UserStatus.ACTIVE.value,
            "preferred_language": "en",
            "organization": "Central Ground Water Board / IN-GRES Administration",
            "email_verified": True,
            "created_at": now,
            "updated_at": now,
            "last_login": None,
        }
        res = db.users.insert_one(user_doc)
        print(f"Created initial SUPER_ADMIN account '{normalized_email}' with ID: {res.inserted_id}")

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="IN-GRES AI Super Admin Bootstrap Tool")
    parser.add_argument("--email", required=True, help="Administrator email address")
    parser.add_argument("--password", required=True, help="Strong password for administrator")
    parser.add_argument("--name", default="Super Administrator", help="Full name")
    
    args = parser.parse_args()
    bootstrap_super_admin(args.email, args.password, args.name)
