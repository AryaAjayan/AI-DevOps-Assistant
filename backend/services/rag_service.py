"""
RAG Service — ChromaDB vector database for semantic retrieval of past log issues.
Stores log analysis results and retrieves similar past incidents.
"""
import os
import hashlib
import chromadb
from chromadb.config import Settings
from typing import List, Optional

_chroma_host = os.getenv("CHROMA_HOST", "chromadb")
_chroma_port = int(os.getenv("CHROMA_PORT", "8000"))

_client: Optional[chromadb.HttpClient] = None
_collection = None
COLLECTION_NAME = "devops_logs"


def _get_client():
    global _client, _collection
    if _client is None:
        try:
            _client = chromadb.HttpClient(
                host=_chroma_host,
                port=_chroma_port,
                settings=Settings(anonymized_telemetry=False)
            )
            _collection = _client.get_or_create_collection(
                name=COLLECTION_NAME,
                metadata={"hnsw:space": "cosine"},
            )
        except Exception as e:
            _client = None
            _collection = None
            print(f"[RAG] ChromaDB unavailable: {e}. RAG disabled.")
    return _client, _collection


def _make_doc_id(content: str) -> str:
    return hashlib.md5(content[:500].encode()).hexdigest()


def store_log_analysis(log_content: str, analysis: dict) -> bool:
    """Store a log + its analysis in ChromaDB for future semantic retrieval."""
    _, collection = _get_client()
    if collection is None:
        return False
    try:
        doc_id = _make_doc_id(log_content)
        document = (
            f"Log: {log_content[:500]}\n"
            f"Analysis: {analysis.get('analysis', '')}\n"
            f"Root Cause: {analysis.get('root_cause', '')}\n"
            f"Fix: {analysis.get('suggested_fix', '')}"
        )
        metadata = {
            "severity": analysis.get("severity", "unknown"),
            "issues": ",".join(analysis.get("detected_issues", [])),
        }
        collection.upsert(ids=[doc_id], documents=[document], metadatas=[metadata])
        return True
    except Exception as e:
        print(f"[RAG] Store failed: {e}")
        return False


def retrieve_similar_issues(query: str, n_results: int = 3) -> List[str]:
    """Retrieve past log analyses similar to the query for RAG context."""
    _, collection = _get_client()
    if collection is None:
        return []
    try:
        count = collection.count()
        if count == 0:
            return []
        results = collection.query(
            query_texts=[query],
            n_results=min(n_results, count),
        )
        return results.get("documents", [[]])[0]
    except Exception as e:
        print(f"[RAG] Retrieval failed: {e}")
        return []
