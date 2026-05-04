"""
Updated docker route — Dockerfile generation with explanation.
"""
from fastapi import APIRouter
from models import DockerGenerateRequest, DockerGenerateResponse
from services.llm_service import generate_dockerfile

router = APIRouter()


@router.post("/generate", response_model=DockerGenerateResponse, summary="Generate a Dockerfile")
async def generate_dockerfile_endpoint(request: DockerGenerateRequest):
    """
    Generate a production-ready Dockerfile for any language/framework.
    Returns the Dockerfile content and an explanation of design choices.
    """
    dockerfile_content, explanation = await generate_dockerfile(
        request.language,
        request.framework,
        request.requirements,
    )
    return DockerGenerateResponse(dockerfile=dockerfile_content, explanation=explanation)
