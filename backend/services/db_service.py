import os
import uuid
import redis
import chromadb

# Redis setup
REDIS_URL = os.getenv("REDIS_URL", "redis://localhost:6379")
try:
    redis_client = redis.from_url(REDIS_URL, decode_responses=True)
except Exception as e:
    print(f"Warning: Could not connect to Redis at {REDIS_URL}")
    redis_client = None

# ChromaDB setup
CHROMA_HOST = os.getenv("CHROMA_HOST", "localhost")
CHROMA_PORT = int(os.getenv("CHROMA_PORT", "8000"))
try:
    chroma_client = chromadb.HttpClient(host=CHROMA_HOST, port=CHROMA_PORT)
    log_collection = chroma_client.get_or_create_collection(name="logs")
except Exception as e:
    print(f"Warning: Could not connect to ChromaDB at {CHROMA_HOST}:{CHROMA_PORT}")
    log_collection = None

async def save_log(service_name: str, log_content: str) -> str:
    log_id = str(uuid.uuid4())
    
    # Save to Redis for quick retrieval by ID
    if redis_client:
        redis_client.setex(f"log:{log_id}", 86400, log_content) # Expire in 1 day
    
    # Save to Chroma for semantic search
    if log_collection:
        log_collection.add(
            documents=[log_content],
            metadatas=[{"service_name": service_name}],
            ids=[log_id]
        )
        
    return log_id

async def get_log(log_id: str) -> str:
    if redis_client:
        return redis_client.get(f"log:{log_id}")
    return None
