"""
Docker Operations routes — build images, run containers, manage lifecycle.
Also includes Kubernetes manifest generation.
POST /docker/build    — build image from Dockerfile content
POST /docker/run      — run container from image
GET  /docker/running  — list running containers
DELETE /docker/stop/{id} — stop + remove a container
POST /k8s/generate    — generate K8s deployment manifests
"""
import asyncio
from fastapi import APIRouter, HTTPException
from typing import List

from models import (
    DockerBuildRequest, DockerBuildResponse,
    DockerRunRequest, DockerRunResponse,
    DockerStopResponse, ContainerInfo,
    K8sGenerateRequest, K8sGenerateResponse,
    DockerOptimizeRequest, DockerOptimizeResponse,
)
from services import docker_build_service as dbs
from services.llm_service import optimize_dockerfile, generate_k8s_manifests

router = APIRouter()


@router.post("/build", response_model=DockerBuildResponse, summary="Build a Docker image")
async def build_docker_image(request: DockerBuildRequest):
    """
    Build a Docker image from provided Dockerfile content.
    The image is tagged and available for /docker/run.
    """
    loop = asyncio.get_event_loop()
    result = await loop.run_in_executor(
        None,
        lambda: dbs.build_image(
            request.dockerfile_content,
            request.image_tag,
            request.build_args or {}
        )
    )
    return DockerBuildResponse(**result)


@router.post("/run", response_model=DockerRunResponse, summary="Run a Docker container")
async def run_docker_container(request: DockerRunRequest):
    """
    Run a container from a built image with port mapping, env vars, and resource limits.
    """
    loop = asyncio.get_event_loop()
    result = await loop.run_in_executor(
        None,
        lambda: dbs.run_container(
            image_tag=request.image_tag,
            container_name=request.container_name,
            host_port=request.host_port,
            container_port=request.container_port,
            env_vars=request.env_vars or {},
            memory_limit=request.memory_limit or "512m",
            cpu_limit=request.cpu_limit or 1.0,
        )
    )
    return DockerRunResponse(**result)


@router.get("/running", response_model=List[ContainerInfo], summary="List running containers")
async def list_running_containers():
    """Return all currently running Docker containers."""
    loop = asyncio.get_event_loop()
    containers = await loop.run_in_executor(None, dbs.list_running_containers)
    return [ContainerInfo(**c) for c in containers]


@router.delete("/stop/{container_id}", response_model=DockerStopResponse, summary="Stop a container")
async def stop_container(container_id: str):
    """Stop and remove a running container by ID or name."""
    loop = asyncio.get_event_loop()
    result = await loop.run_in_executor(None, lambda: dbs.stop_container(container_id))
    return DockerStopResponse(**result)


@router.post("/optimize", response_model=DockerOptimizeResponse, summary="Optimize a Dockerfile")
async def optimize_dockerfile_endpoint(request: DockerOptimizeRequest):
    """
    Analyze a Dockerfile for inefficiencies and return an optimized version
    with a list of specific improvements made.
    """
    result = await optimize_dockerfile(request.dockerfile_content)
    return DockerOptimizeResponse(
        original=request.dockerfile_content,
        optimized=result["optimized"],
        improvements=result["improvements"],
    )


@router.post("/k8s/generate", response_model=K8sGenerateResponse, summary="Generate Kubernetes manifests")
async def generate_k8s(request: K8sGenerateRequest):
    """
    Generate Kubernetes Deployment, Service, ConfigMap, and HPA YAML manifests
    for containerized applications.
    """
    result = await generate_k8s_manifests(
        app_name=request.app_name,
        image_tag=request.image_tag,
        replicas=request.replicas,
        container_port=request.container_port,
        env_vars=request.env_vars or {},
        memory_limit=request.memory_limit,
        cpu_limit=request.cpu_limit,
        service_type=request.service_type,
    )
    return K8sGenerateResponse(**result)
