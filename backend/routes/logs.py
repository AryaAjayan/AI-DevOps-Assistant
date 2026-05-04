"""
Log routes — multiple ingestion methods + AI-powered analysis + RAG storage.

  POST /logs/analyze          → paste raw log text
  POST /logs/upload-file      → multipart .log/.txt file upload
  GET  /logs/docker/containers → list running Docker containers
  POST /logs/docker/analyze   → pull logs from a container + AI analyze
"""
import os
from fastapi import APIRouter, HTTPException, UploadFile, File, Form
from typing import Optional, List
import docker
import docker.errors

from models import (
    LogAnalyzeRequest, LogAnalyzeResponse,
    ContainerInfo, DockerLogRequest,
)
from services.llm_service import analyze_log
from services.rag_service import store_log_analysis

router = APIRouter()


# ─── Helper ───────────────────────────────────────────────────────────────────
def _get_docker_client():
    try:
        client = docker.from_env(timeout=5)
        client.ping()
        return client
    except docker.errors.DockerException as e:
        raise HTTPException(
            status_code=503,
            detail=f"Cannot connect to Docker daemon. Is Docker Desktop running? ({e})"
        )


async def _analyze_and_store(log_content: str) -> LogAnalyzeResponse:
    """Run analysis and store result in ChromaDB for RAG."""
    result = await analyze_log(log_content)
    store_log_analysis(log_content, result)   # async-safe (fast enough)
    return LogAnalyzeResponse(**result)


# ─── Option 0: paste raw text ─────────────────────────────────────────────────
@router.post("/analyze", response_model=LogAnalyzeResponse)
async def analyze_log_endpoint(request: LogAnalyzeRequest):
    """Analyze pasted log text with AI root cause analysis."""
    log_content = request.log_content
    if not log_content:
        raise HTTPException(status_code=400, detail="Must provide log_content")
    return await _analyze_and_store(log_content)


# ─── Option 1: file upload ────────────────────────────────────────────────────
@router.post("/upload-file", response_model=LogAnalyzeResponse)
async def upload_and_analyze_file(
    file: UploadFile = File(...),
    service_name: Optional[str] = Form(None),
):
    """Accept a .log / .txt file, read its content, and run AI analysis."""
    if not file.filename:
        raise HTTPException(status_code=400, detail="No file provided")

    allowed_ext = {".log", ".txt", ".out", ".err", ""}
    import os
    ext = os.path.splitext(file.filename)[1].lower()
    if ext not in allowed_ext:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file type '{ext}'. Allowed: .log, .txt, .out, .err"
        )

    MAX_BYTES = 500_000
    raw = await file.read(MAX_BYTES)
    try:
        log_content = raw.decode("utf-8", errors="replace")
    except Exception:
        raise HTTPException(status_code=400, detail="Could not decode file as UTF-8")

    if not log_content.strip():
        raise HTTPException(status_code=400, detail="Uploaded file is empty")

    return await _analyze_and_store(log_content)


# ─── Option 2: Docker container logs ──────────────────────────────────────────
@router.get("/docker/containers", response_model=List[ContainerInfo])
def list_docker_containers():
    """Return all running Docker containers visible to the daemon."""
    client = _get_docker_client()
    containers = client.containers.list()
    return [
        ContainerInfo(
            id=c.short_id,
            name=c.name,
            image=c.image.tags[0] if c.image.tags else c.image.short_id,
            status=c.status,
            ports=c.ports or {},
        )
        for c in containers
    ]


@router.post("/docker/analyze", response_model=LogAnalyzeResponse)
async def analyze_docker_container_logs(request: DockerLogRequest):
    """Pull the last N lines of logs from a container and run AI analysis."""
    client = _get_docker_client()
    try:
        container = client.containers.get(request.container_id)
    except docker.errors.NotFound:
        raise HTTPException(status_code=404, detail=f"Container '{request.container_id}' not found.")

    tail = max(1, min(request.tail or 200, 2000))
    raw_logs = container.logs(tail=tail, timestamps=True)
    log_content = raw_logs.decode("utf-8", errors="replace")

    if not log_content.strip():
        raise HTTPException(status_code=400, detail=f"Container '{request.container_id}' has no log output.")

    return await _analyze_and_store(log_content)
