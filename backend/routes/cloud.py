"""
Cloud Deployment routes.
POST /cloud/deploy — generate AWS or Azure deployment scripts.
"""
from fastapi import APIRouter
from models import CloudDeployRequest, CloudDeployResponse
from services.llm_service import generate_cloud_deploy_script

router = APIRouter()


@router.post("/deploy", response_model=CloudDeployResponse, summary="Generate cloud deployment script")
async def cloud_deploy(request: CloudDeployRequest):
    """
    Generate infrastructure deployment scripts for AWS (EC2/ECS) or Azure (ACA/VM).
    Returns a shell script, cost estimate, and step-by-step instructions.
    """
    script, filename, cost_estimate, instructions = await generate_cloud_deploy_script(
        provider=request.provider,
        service_type=request.service_type,
        app_name=request.app_name,
        image_tag=request.image_tag,
        region=request.region or "us-east-1",
        instance_type=request.instance_type,
        env_vars=request.env_vars or {},
        port=request.port or 8000,
    )
    return CloudDeployResponse(
        provider=request.provider,
        service_type=request.service_type,
        deploy_script=script,
        script_filename=filename,
        estimated_cost=cost_estimate,
        instructions=instructions,
    )
