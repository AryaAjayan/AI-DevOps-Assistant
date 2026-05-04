"""
Chat routes — conversational AI DevOps assistant with RAG and memory.
POST /chat — send a message and receive an AI response with context.
"""
import os
import json
import redis as redis_lib
from fastapi import APIRouter
from models import ChatRequest, ChatResponse
from services.llm_service import generate_chat_response
from services.rag_service import retrieve_similar_issues

router = APIRouter()

REDIS_URL = os.getenv("REDIS_URL", "redis://redis:6379")
MAX_HISTORY = 20  # messages per session


def _get_redis():
    return redis_lib.from_url(REDIS_URL, decode_responses=True)


def _load_history(session_id: str) -> list:
    """Load conversation history from Redis."""
    try:
        r = _get_redis()
        raw = r.get(f"chat:{session_id}")
        return json.loads(raw) if raw else []
    except Exception:
        return []


def _save_history(session_id: str, history: list):
    """Persist conversation history to Redis (TTL: 24h)."""
    try:
        r = _get_redis()
        r.setex(f"chat:{session_id}", 86400, json.dumps(history[-MAX_HISTORY:]))
    except Exception:
        pass


@router.post("/chat", response_model=ChatResponse, summary="Chat with AI DevOps assistant")
async def chat_endpoint(request: ChatRequest):
    """
    Send a DevOps query to the AI assistant.
    Automatically injects conversation history and RAG context from past log analyses.
    """
    session_id = request.session_id or "default"

    # Load conversation memory
    history = _load_history(session_id)

    # RAG: retrieve similar past issues for context enrichment
    rag_context = ""
    if request.use_rag:
        similar = retrieve_similar_issues(request.query, n_results=2)
        if similar:
            rag_context = "\n\n".join(similar[:2])

    # Generate AI response
    response_text = await generate_chat_response(
        query=request.query,
        history=history,
        rag_context=rag_context,
    )

    # Update and persist conversation history
    history.append({"role": "user", "content": request.query})
    history.append({"role": "assistant", "content": response_text})
    _save_history(session_id, history)

    sources = ["ChromaDB RAG context"] if rag_context else []

    return ChatResponse(
        response=response_text,
        session_id=session_id,
        sources=sources,
    )
