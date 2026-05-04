"""
Security Scanner routes.
POST /security/scan — analyze a Dockerfile for security vulnerabilities using LLM.
"""
from fastapi import APIRouter, HTTPException
from models import SecurityScanRequest, SecurityScanResponse, SecurityIssue
from services.llm_service import scan_dockerfile_security

router = APIRouter()


@router.post("/scan", response_model=SecurityScanResponse, summary="Scan Dockerfile for vulnerabilities")
async def scan_security(request: SecurityScanRequest):
    """
    Analyze a Dockerfile for security vulnerabilities:
    - Running as root
    - Unpinned base image versions
    - Exposed secrets
    - Unnecessary attack surface
    - Missing health checks
    Returns severity rating, list of issues, and a hardened Dockerfile.
    """
    if not request.dockerfile_content and not request.image_tag:
        raise HTTPException(
            status_code=400,
            detail="Provide either dockerfile_content or image_tag."
        )

    content = request.dockerfile_content or f"FROM {request.image_tag}\n# Image scan"
    result = await scan_dockerfile_security(content)

    issues = [SecurityIssue(**i) for i in result.get("issues", [])]

    return SecurityScanResponse(
        overall_risk=result.get("overall_risk", "unknown"),
        issues=issues,
        summary=result.get("summary", ""),
        hardened_dockerfile=result.get("hardened_dockerfile"),
    )
