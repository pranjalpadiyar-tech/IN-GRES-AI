from typing import List, Optional
from datetime import datetime, timezone
from bson import ObjectId
from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File

from app.core.database import get_db
from app.api.deps import get_current_user
from app.models.user import UserRole
from app.models.document import (
    DocumentResponse,
    DocumentStatus,
    SummarizeResponse,
)
from app.services.document_service import document_service
from app.services.rag_service import rag_engine

router = APIRouter(prefix="/documents", tags=["Documents & PDF Summarizer"])

@router.post("/upload", response_model=DocumentResponse)
async def upload_document(
    file: UploadFile = File(...),
    current_user: dict = Depends(get_current_user),
    db = Depends(get_db)
):
    user_id = current_user["id"]
    now = datetime.now(timezone.utc)
    
    if not file.filename.lower().endswith(".pdf"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only PDF documents are supported at this time.",
        )
        
    contents = await file.read()
    if len(contents) > 25 * 1024 * 1024:  # 25 MB limit
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="File size exceeds the 25MB maximum limit.",
        )

    # Insert document record in PENDING state
    title = file.filename.rsplit(".", 1)[0].replace("_", " ").title()
    doc_record = {
        "user_id": user_id,
        "title": title,
        "original_filename": file.filename,
        "file_size_bytes": len(contents),
        "mime_type": file.content_type or "application/pdf",
        "chunk_count": 0,
        "status": DocumentStatus.PROCESSING.value,
        "summary": None,
        "created_at": now,
    }
    
    res = db.documents.insert_one(doc_record)
    doc_id = str(res.inserted_id)

    try:
        # Extract and parse PDF
        full_text, chunks = document_service.parse_pdf(contents)
        
        # Save chunks into MongoDB
        chunk_docs = []
        for i, c in enumerate(chunks):
            chunk_docs.append({
                "document_id": doc_id,
                "chunk_index": i,
                "text": c["text"],
                "page_number": c["page_number"],
                "created_at": now,
            })
            
        if chunk_docs:
            db.document_chunks.insert_many(chunk_docs)
            # Add to active RAG pipeline index
            rag_engine.add_custom_chunks(
                document_id=doc_id,
                title=title,
                chunks_text=[c["text"] for c in chunks]
            )

        # Generate summary
        summary_result = document_service.generate_summary(title, full_text)
        
        # Update document to INDEXED
        db.documents.update_one(
            {"_id": res.inserted_id},
            {"$set": {
                "chunk_count": len(chunks),
                "status": DocumentStatus.INDEXED.value,
                "summary": summary_result["summary"],
                "key_findings": summary_result["key_findings"],
                "updated_at": datetime.now(timezone.utc),
            }}
        )

        return DocumentResponse(
            id=doc_id,
            user_id=user_id,
            title=title,
            original_filename=file.filename,
            file_size_bytes=len(contents),
            mime_type=file.content_type or "application/pdf",
            chunk_count=len(chunks),
            status=DocumentStatus.INDEXED,
            summary=summary_result["summary"],
            created_at=now,
        )
    except Exception as e:
        db.documents.update_one(
            {"_id": res.inserted_id},
            {"$set": {"status": DocumentStatus.FAILED.value, "error": str(e)}}
        )
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to process and index PDF: {str(e)}"
        )

@router.get("", response_model=List[DocumentResponse])
def list_documents(
    current_user: dict = Depends(get_current_user),
    db = Depends(get_db)
):
    user_id = current_user["id"]
    docs = list(db.documents.find({"user_id": user_id}).sort("created_at", -1))
    
    results = []
    for d in docs:
        results.append(DocumentResponse(
            id=str(d["_id"]),
            user_id=d["user_id"],
            title=d["title"],
            original_filename=d["original_filename"],
            file_size_bytes=d["file_size_bytes"],
            mime_type=d["mime_type"],
            chunk_count=d.get("chunk_count", 0),
            status=DocumentStatus(d.get("status", DocumentStatus.INDEXED.value)),
            summary=d.get("summary"),
            created_at=d["created_at"],
        ))
    return results

@router.get("/{document_id}", response_model=DocumentResponse)
def get_document(
    document_id: str,
    current_user: dict = Depends(get_current_user),
    db = Depends(get_db)
):
    user_id = current_user["id"]
    try:
        doc = db.documents.find_one({"_id": ObjectId(document_id)})
    except Exception:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid document ID")

    if not doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found")
        
    is_admin = current_user.get("role") in [UserRole.ADMIN.value, UserRole.SUPER_ADMIN.value]
    if doc["user_id"] != user_id and not is_admin:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")

    return DocumentResponse(
        id=str(doc["_id"]),
        user_id=doc["user_id"],
        title=doc["title"],
        original_filename=doc["original_filename"],
        file_size_bytes=doc["file_size_bytes"],
        mime_type=doc["mime_type"],
        chunk_count=doc.get("chunk_count", 0),
        status=DocumentStatus(doc.get("status", DocumentStatus.INDEXED.value)),
        summary=doc.get("summary"),
        created_at=doc["created_at"],
    )

@router.post("/{document_id}/summarize", response_model=SummarizeResponse)
def summarize_document(
    document_id: str,
    current_user: dict = Depends(get_current_user),
    db = Depends(get_db)
):
    user_id = current_user["id"]
    try:
        doc = db.documents.find_one({"_id": ObjectId(document_id)})
    except Exception:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid document ID")

    if not doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found")
        
    is_admin = current_user.get("role") in [UserRole.ADMIN.value, UserRole.SUPER_ADMIN.value]
    if doc["user_id"] != user_id and not is_admin:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")

    chunks = list(db.document_chunks.find({"document_id": document_id}).sort("chunk_index", 1))
    full_text = " ".join([c["text"] for c in chunks])
    
    summary_data = document_service.generate_summary(doc["title"], full_text)
    
    return SummarizeResponse(
        document_id=document_id,
        title=doc["title"],
        summary=summary_data["summary"],
        key_findings=summary_data["key_findings"],
        groundwater_metrics_mentioned=summary_data["groundwater_metrics_mentioned"],
    )
