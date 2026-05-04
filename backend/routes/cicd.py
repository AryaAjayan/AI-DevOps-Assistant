"""
CI/CD Pipeline Generator routes.
POST /cicd/generate — generate GitHub Actions or GitLab CI pipeline YAML.
"""
from fastapi import APIRouter
from models import CICDGenerateRequest, CICDGenerateResponse
from services.llm_service import generate_cicd_pipeline

router = APIRouter()


@router.post("/generate", response_model=CICDGenerateResponse, summary="Generate CI/CD pipeline")
async def generate_pipeline(request: CICDGenerateRequest):
    """
    Generate a production-ready CI/CD pipeline YAML for GitHub Actions or GitLab CI.
    Includes build, test, Docker push, and optional deployment steps.
    """
    yaml_content, filename, explanation = await generate_cicd_pipeline(
        platform=request.platform,
        app_type=request.app_type,
        docker_registry=request.docker_registry or "dockerhub",
        registry_username=request.registry_username,
        image_name=request.image_name or "myapp",
        deploy_target=request.deploy_target or "none",
        run_tests=request.run_tests if request.run_tests is not None else True,
    )
    return CICDGenerateResponse(
        platform=request.platform,
        pipeline_yaml=yaml_content,
        filename=filename,
        explanation=explanation,
    )
