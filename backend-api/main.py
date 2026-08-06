"""
CampusBrain FastAPI Backend
REST API for RAG operations
"""

import sys
from pathlib import Path
import logging
import os

# Disable ChromaDB onnxruntime requirement
os.environ['ANONYMIZED_TELEMETRY'] = 'False'

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Add parent directory to Python path
sys.path.insert(0, str(Path(__file__).parent.parent))

from fastapi import FastAPI, UploadFile, File, HTTPException, Header, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from typing import List, Optional
import shutil
import json
from datetime import datetime, timedelta
from collections import defaultdict

from backend.core.config import (
    OLLAMA_BASE_URL,
    OLLAMA_MODEL,
    EMBEDDING_MODEL_NAME
)
from backend.utils.ingestion import DocumentIngestion, ingest_uploaded_files
from backend.engines.rag_engine import RAGEngine
from backend.engines.quiz_engine import QuizEngine
from backend.engines.summary_engine import SummaryEngine

app = FastAPI(title="CampusBrain API", version="1.0.0")

# Simple rate limiting (in-memory, for production use Redis)
rate_limits = defaultdict(list)
MAX_REQUESTS_PER_MINUTE = 60

def check_rate_limit(client_id: str = "default"):
    """Simple rate limiting to prevent abuse"""
    now = datetime.now()
    minute_ago = now - timedelta(minutes=1)

    # Clean old requests
    rate_limits[client_id] = [
        timestamp for timestamp in rate_limits[client_id]
        if timestamp > minute_ago
    ]

    if len(rate_limits[client_id]) >= MAX_REQUESTS_PER_MINUTE:
        raise HTTPException(status_code=429, detail="Too many requests")

    rate_limits[client_id].append(now)

# Simple API key authentication (for production, use proper auth)
API_KEY = os.getenv("API_KEY", "dev-key-change-in-production")

async def verify_api_key(x_api_key: Optional[str] = Header(None)):
    """Verify API key if configured"""
    # Skip authentication for development
    if not API_KEY or API_KEY == "dev-key-change-in-production":
        return True

    # Production mode: require valid API key
    if x_api_key != API_KEY:
        raise HTTPException(status_code=401, detail="Invalid API key")
    return True

# CORS middleware - Restrict to localhost for development
# For production, use specific domains and implement authentication
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:3001"],  # Add production domains here
    allow_credentials=True,
    allow_methods=["GET", "POST", "DELETE", "OPTIONS"],  # Restrict methods
    allow_headers=["Content-Type", "Authorization"],  # Restrict headers
)

# Global engine instances
rag_engine = None
quiz_engine = None
summary_engine = None
ingestion = DocumentIngestion()


# Pydantic models
class QueryRequest(BaseModel):
    question: str
    k: int = 4
    filter_source: Optional[str] = None
    include_history: bool = False


class QuizRequest(BaseModel):
    topic: str
    num_questions: int = 5
    question_type: str = "multiple_choice"
    filter_source: Optional[str] = None


class SummaryRequest(BaseModel):
    topic: str = ""
    summary_type: str = "executive_summary"
    custom_instructions: str = ""
    filter_source: Optional[str] = None


class QuizAnswer(BaseModel):
    question_id: int
    answer: str


class QuizGradingRequest(BaseModel):
    questions: List[dict]
    answers: List[str]


# Initialize engines
def initialize_engines():
    global rag_engine, quiz_engine, summary_engine
    try:
        rag_engine = RAGEngine()
        quiz_engine = QuizEngine()
        summary_engine = SummaryEngine()
        return True
    except Exception as e:
        print(f"Error initializing engines: {e}")
        return False


# Health check (no auth required)
@app.get("/health")
async def health_check():
    return {
        "status": "healthy",
        "ollama_url": OLLAMA_BASE_URL,
        "model": OLLAMA_MODEL,
        "engines_initialized": rag_engine is not None
    }


# Initialize engines endpoint
@app.post("/initialize")
async def initialize(auth: bool = Depends(verify_api_key)):
    check_rate_limit()
    success = initialize_engines()
    if success:
        return {"status": "success", "message": "Engines initialized successfully"}
    else:
        raise HTTPException(status_code=500, detail="Failed to initialize engines")


# Document upload
@app.post("/upload")
async def upload_documents(files: List[UploadFile] = File(...), auth: bool = Depends(verify_api_key)):
    """Upload and process documents"""
    check_rate_limit()
    try:
        logger.info(f"Received {len(files)} files for upload")

        # Save files temporarily
        upload_dir = "data/uploads"
        os.makedirs(upload_dir, exist_ok=True)

        saved_files = []
        for file in files:
            # Validate filename to prevent path traversal
            if not file.filename or ".." in file.filename or file.filename.startswith("/"):
                logger.warning(f"Invalid filename: {file.filename}")
                continue

            # Only allow PDF files
            if not file.filename.lower().endswith('.pdf'):
                logger.warning(f"Invalid file type: {file.filename}")
                continue

            # Sanitize filename
            safe_filename = file.filename.replace("/", "_").replace("\\", "_")
            file_path = os.path.join(upload_dir, safe_filename)
            logger.info(f"Saving file: {safe_filename} to {file_path}")
            with open(file_path, "wb") as f:
                f.write(await file.read())
            saved_files.append(file_path)
        
        logger.info(f"Processing {len(saved_files)} files...")
        
        # Process documents with file paths
        results = ingest_uploaded_files(saved_files)
        logger.info(f"Processing complete: {results}")
        
        # Reinitialize engines
        logger.info("Reinitializing engines...")
        initialize_engines()
        logger.info("Engines reinitialized successfully")
        
        return {
            "status": "success",
            "processed": results['success'],
            "failed": results['failed'],
            "total_chunks": results['total_chunks'],
            "errors": results['errors']
        }
    except Exception as e:
        import traceback
        error_detail = f"Upload failed: {str(e)}\n\nTraceback:\n{traceback.format_exc()}"
        logger.error(error_detail)
        raise HTTPException(status_code=500, detail=error_detail)


# Get document sources
@app.get("/documents")
async def get_documents(auth: bool = Depends(verify_api_key)):
    """Get list of uploaded documents"""
    check_rate_limit()
    try:
        sources = ingestion.get_document_sources()
        return {"documents": sources}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# Delete all documents
@app.delete("/documents")
async def delete_documents(auth: bool = Depends(verify_api_key)):
    """Delete all documents and vector store"""
    check_rate_limit()
    try:
        ingestion.delete_vector_store()
        initialize_engines()
        return {"status": "success", "message": "All documents deleted"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# Delete single document
@app.delete("/documents/{document_name}")
async def delete_document(document_name: str, auth: bool = Depends(verify_api_key)):
    """Delete a specific document from the vector store"""
    check_rate_limit()
    try:
        # Sanitize document name
        safe_name = document_name.replace("..", "").replace("/", "_").replace("\\", "_")
        ingestion.delete_document(safe_name)
        initialize_engines()
        return {"status": "success", "message": f"Document {safe_name} deleted"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# RAG Query
@app.post("/query")
async def query(request: QueryRequest, auth: bool = Depends(verify_api_key)):
    """Query the RAG engine"""
    check_rate_limit()
    if not rag_engine:
        raise HTTPException(status_code=503, detail="Engine not initialized")

    try:
        logger.info(f"Query request: {request.question}")
        if request.include_history:
            result = rag_engine.query_with_history(
                request.question,
                k=request.k,
                filter_source=request.filter_source
            )
        else:
            result = rag_engine.query(
                request.question,
                k=request.k,
                filter_source=request.filter_source
            )
        return result
    except Exception as e:
        import traceback
        error_detail = f"Query failed: {str(e)}\n\nTraceback:\n{traceback.format_exc()}"
        logger.error(error_detail)
        raise HTTPException(status_code=500, detail=error_detail)


# Streaming RAG Query
@app.post("/query/stream")
async def query_stream(request: QueryRequest, auth: bool = Depends(verify_api_key)):
    """Query the RAG engine with streaming response"""
    check_rate_limit()
    if not rag_engine:
        raise HTTPException(status_code=503, detail="Engine not initialized")

    async def generate():
        try:
            logger.info(f"Streaming query request: {request.question}")
            if request.include_history:
                result = rag_engine.query_with_history(
                    request.question,
                    k=request.k,
                    filter_source=request.filter_source
                )
            else:
                result = rag_engine.query(
                    request.question,
                    k=request.k,
                    filter_source=request.filter_source
                )

            # Stream the response
            answer = result.get('answer', '')
            for i in range(0, len(answer), 5):
                chunk = answer[i:i+5]
                yield f"data: {json.dumps({'chunk': chunk, 'done': False})}\n\n"

            # Send final result with sources
            yield f"data: {json.dumps({'answer': answer, 'sources': result.get('sources', []), 'done': True})}\n\n"

        except Exception as e:
            import traceback
            error_detail = f"Streaming query failed: {str(e)}\n\nTraceback:\n{traceback.format_exc()}"
            logger.error(error_detail)
            yield f"data: {json.dumps({'error': error_detail, 'done': True})}\n\n"

    return StreamingResponse(generate(), media_type="text/event-stream")


# Clear chat history
@app.post("/query/clear-history")
async def clear_history(auth: bool = Depends(verify_api_key)):
    """Clear conversation history"""
    check_rate_limit()
    if not rag_engine:
        raise HTTPException(status_code=503, detail="Engine not initialized")
    
    try:
        rag_engine.clear_history()
        return {"status": "success", "message": "History cleared"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# Generate Quiz
@app.post("/quiz/generate")
async def generate_quiz(request: QuizRequest, auth: bool = Depends(verify_api_key)):
    """Generate a quiz"""
    check_rate_limit()
    if not quiz_engine:
        raise HTTPException(status_code=503, detail="Engine not initialized")

    try:
        logger.info(f"Quiz generation request: {request.topic}")
        result = quiz_engine.generate_quiz(
            topic=request.topic,
            num_questions=request.num_questions,
            question_type=request.question_type,
            filter_source=request.filter_source
        )
        return result
    except Exception as e:
        import traceback
        error_detail = f"Quiz generation failed: {str(e)}\n\nTraceback:\n{traceback.format_exc()}"
        logger.error(error_detail)
        raise HTTPException(status_code=500, detail=error_detail)


# Streaming Quiz Generation
@app.post("/quiz/generate/stream")
async def generate_quiz_stream(request: QuizRequest, auth: bool = Depends(verify_api_key)):
    """Generate a quiz with streaming response"""
    check_rate_limit()
    if not quiz_engine:
        raise HTTPException(status_code=503, detail="Engine not initialized")

    async def generate():
        try:
            logger.info(f"Streaming quiz generation request: {request.topic}")
            result = quiz_engine.generate_quiz(
                topic=request.topic,
                num_questions=request.num_questions,
                question_type=request.question_type,
                filter_source=request.filter_source
            )

            # Stream the result
            result_json = json.dumps(result)
            for i in range(0, len(result_json), 10):
                chunk = result_json[i:i+10]
                yield f"data: {json.dumps({'chunk': chunk, 'done': False})}\n\n"

            # Send final result
            yield f"data: {json.dumps({'result': result, 'done': True})}\n\n"

        except Exception as e:
            import traceback
            error_detail = f"Streaming quiz generation failed: {str(e)}\n\nTraceback:\n{traceback.format_exc()}"
            logger.error(error_detail)
            yield f"data: {json.dumps({'error': error_detail, 'done': True})}\n\n"

    return StreamingResponse(generate(), media_type="text/event-stream")


# Grade Quiz
@app.post("/quiz/grade")
async def grade_quiz(request: QuizGradingRequest, auth: bool = Depends(verify_api_key)):
    """Grade quiz answers"""
    check_rate_limit()
    if not quiz_engine:
        raise HTTPException(status_code=503, detail="Engine not initialized")
    
    try:
        result = quiz_engine.grade_quiz(request.questions, request.answers)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# Generate Summary
@app.post("/summary/generate")
async def generate_summary(request: SummaryRequest, auth: bool = Depends(verify_api_key)):
    """Generate a summary"""
    check_rate_limit()
    if not summary_engine:
        raise HTTPException(status_code=503, detail="Engine not initialized")

    try:
        if request.summary_type == "executive_summary":
            result = summary_engine.generate_executive_summary(
                topic=request.topic,
                filter_source=request.filter_source
            )
        elif request.summary_type == "key_concepts":
            result = summary_engine.generate_key_concepts(
                topic=request.topic,
                filter_source=request.filter_source
            )
        elif request.summary_type == "exam_cheat_sheet":
            result = summary_engine.generate_exam_cheat_sheet(
                topic=request.topic,
                filter_source=request.filter_source
            )
        elif request.summary_type == "custom":
            result = summary_engine.generate_custom_summary(
                topic=request.topic,
                summary_instructions=request.custom_instructions,
                filter_source=request.filter_source
            )
        else:
            raise HTTPException(status_code=400, detail="Invalid summary type")

        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# Streaming Summary Generation
@app.post("/summary/generate/stream")
async def generate_summary_stream(request: SummaryRequest, auth: bool = Depends(verify_api_key)):
    """Generate a summary with streaming response"""
    check_rate_limit()
    if not summary_engine:
        raise HTTPException(status_code=503, detail="Engine not initialized")

    async def generate():
        try:
            logger.info(f"Streaming summary generation request: {request.summary_type}")
            if request.summary_type == "executive_summary":
                result = summary_engine.generate_executive_summary(
                    topic=request.topic,
                    filter_source=request.filter_source
                )
            elif request.summary_type == "key_concepts":
                result = summary_engine.generate_key_concepts(
                    topic=request.topic,
                    filter_source=request.filter_source
                )
            elif request.summary_type == "exam_cheat_sheet":
                result = summary_engine.generate_exam_cheat_sheet(
                    topic=request.topic,
                    filter_source=request.filter_source
                )
            elif request.summary_type == "custom":
                result = summary_engine.generate_custom_summary(
                    topic=request.topic,
                    summary_instructions=request.custom_instructions,
                    filter_source=request.filter_source
                )
            else:
                raise HTTPException(status_code=400, detail="Invalid summary type")

            # Stream the result
            summary_text = result.get('summary', '')
            for i in range(0, len(summary_text), 5):
                chunk = summary_text[i:i+5]
                yield f"data: {json.dumps({'chunk': chunk, 'done': False})}\n\n"

            # Send final result
            yield f"data: {json.dumps({'summary': summary_text, 'done': True})}\n\n"

        except Exception as e:
            import traceback
            error_detail = f"Streaming summary generation failed: {str(e)}\n\nTraceback:\n{traceback.format_exc()}"
            logger.error(error_detail)
            yield f"data: {json.dumps({'error': error_detail, 'done': True})}\n\n"

    return StreamingResponse(generate(), media_type="text/event-stream")


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
