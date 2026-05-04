"""
Docker Build & Run Service — programmatic Docker operations via Docker SDK.
Handles: image build, container run, log streaming, container management.
"""
import os
import asyncio
import docker
import docker.errors
from typing import AsyncGenerator, Optional, Dict
from fastapi import HTTPException


def _get_docker_client() -> docker.DockerClient:
    """Return a Docker client or raise 503 if daemon is unreachable."""
    try:
        client = docker.from_env(timeout=10)
        client.ping()
        return client
    except docker.errors.DockerException as e:
        raise HTTPException(
            status_code=503,
            detail=f"Cannot connect to Docker daemon. Is Docker Desktop running? ({e})"
        )


def build_image(dockerfile_content: str, image_tag: str, build_args: Dict[str, str] = {}) -> dict:
    """
    Write Dockerfile to a temp dir and build a Docker image.
    Returns build result with logs, image_id, success flag.
    """
    import tempfile, os
    client = _get_docker_client()

    with tempfile.TemporaryDirectory() as tmpdir:
        dockerfile_path = os.path.join(tmpdir, "Dockerfile")
        with open(dockerfile_path, "w") as f:
            f.write(dockerfile_content)

        build_logs = []
        image_id = None
        success = False
        error = None

        try:
            image, log_iter = client.images.build(
                path=tmpdir,
                tag=image_tag,
                buildargs=build_args,
                rm=True,           # remove intermediate containers
                forcerm=True,
                decode=True,
            )
            for log in log_iter:
                if "stream" in log:
                    build_logs.append(log["stream"].rstrip())
                elif "error" in log:
                    error = log["error"]
                    build_logs.append(f"ERROR: {log['error']}")

            image_id = image.short_id
            success = True

        except docker.errors.BuildError as e:
            error = str(e)
            build_logs.append(f"Build failed: {e}")
        except Exception as e:
            error = str(e)
            build_logs.append(f"Unexpected error: {e}")

        return {
            "success": success,
            "image_id": image_id,
            "image_tag": image_tag,
            "build_logs": "\n".join(build_logs),
            "error": error,
            "suggestions": _build_suggestions(error) if error else [],
        }


def run_container(
    image_tag: str,
    container_name: Optional[str],
    host_port: Optional[int],
    container_port: int,
    env_vars: Dict[str, str],
    memory_limit: str,
    cpu_limit: float,
) -> dict:
    """
    Run a Docker container from an image with port mapping and resource limits.
    Returns run result with container_id, port mapping, startup logs.
    """
    client = _get_docker_client()

    ports = {}
    port_mapping = None
    if host_port and container_port:
        ports = {f"{container_port}/tcp": host_port}
        port_mapping = f"{host_port}:{container_port}"

    # Convert CPU float to nano-CPUs (Docker SDK format)
    nano_cpus = int(cpu_limit * 1e9) if cpu_limit else None

    try:
        container = client.containers.run(
            image=image_tag,
            name=container_name,
            ports=ports,
            environment=env_vars,
            mem_limit=memory_limit,
            nano_cpus=nano_cpus,
            detach=True,
            auto_remove=False,
        )

        # Wait briefly for startup, then capture initial logs
        import time
        time.sleep(2)
        container.reload()

        startup_logs = container.logs(tail=50).decode("utf-8", errors="replace")
        status = container.status

        success = status in ("running", "created")
        debug_suggestions = []
        if not success:
            debug_suggestions = _run_debug_suggestions(startup_logs)

        return {
            "success": success,
            "container_id": container.short_id,
            "container_name": container.name,
            "port_mapping": port_mapping,
            "startup_logs": startup_logs,
            "error": None if success else f"Container status: {status}",
            "debug_suggestions": debug_suggestions,
        }

    except docker.errors.ImageNotFound:
        return {
            "success": False,
            "container_id": None,
            "container_name": None,
            "port_mapping": None,
            "startup_logs": None,
            "error": f"Image '{image_tag}' not found. Build it first.",
            "debug_suggestions": ["Run /docker/build to build the image first."],
        }
    except docker.errors.APIError as e:
        return {
            "success": False,
            "container_id": None,
            "container_name": None,
            "port_mapping": None,
            "startup_logs": None,
            "error": str(e),
            "debug_suggestions": _run_debug_suggestions(str(e)),
        }


def stop_container(container_id: str) -> dict:
    """Stop and remove a running container."""
    client = _get_docker_client()
    try:
        container = client.containers.get(container_id)
        container.stop(timeout=10)
        container.remove()
        return {"success": True, "container_id": container_id, "message": "Container stopped and removed."}
    except docker.errors.NotFound:
        raise HTTPException(status_code=404, detail=f"Container '{container_id}' not found.")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


def list_running_containers() -> list:
    """List all running containers with port info."""
    client = _get_docker_client()
    containers = client.containers.list()
    result = []
    for c in containers:
        result.append({
            "id": c.short_id,
            "name": c.name,
            "image": c.image.tags[0] if c.image.tags else c.image.short_id,
            "status": c.status,
            "ports": c.ports,
        })
    return result


async def stream_container_logs(container_id: str) -> AsyncGenerator[str, None]:
    """Async generator that yields live log lines from a running container."""
    client = _get_docker_client()
    try:
        container = client.containers.get(container_id)
    except docker.errors.NotFound:
        yield f"Container '{container_id}' not found."
        return

    loop = asyncio.get_event_loop()

    def _get_logs():
        return container.logs(stream=True, follow=True, tail=50)

    log_stream = await loop.run_in_executor(None, _get_logs)

    for chunk in log_stream:
        line = chunk.decode("utf-8", errors="replace").rstrip()
        yield line
        await asyncio.sleep(0)  # yield control back to event loop


# ── Helpers ────────────────────────────────────────────────────────────────────
def _build_suggestions(error: Optional[str]) -> list:
    if not error:
        return []
    suggestions = []
    if "not found" in error.lower() or "no such" in error.lower():
        suggestions.append("Check that the base image name and tag are correct.")
    if "network" in error.lower():
        suggestions.append("Check your network connection and proxy settings.")
    if "permission" in error.lower():
        suggestions.append("Try running Docker Desktop with admin privileges.")
    if not suggestions:
        suggestions.append("Review the build logs above for syntax errors in your Dockerfile.")
    return suggestions


def _run_debug_suggestions(logs: str) -> list:
    suggestions = []
    logs_lower = logs.lower()
    if "port" in logs_lower and "already" in logs_lower:
        suggestions.append("Port conflict: try a different host port.")
    if "oom" in logs_lower or "killed" in logs_lower or "137" in logs_lower:
        suggestions.append("Out of memory: increase the memory limit.")
    if "connection refused" in logs_lower:
        suggestions.append("Service failed to start: check application logs and entry point.")
    if "image" in logs_lower and "not found" in logs_lower:
        suggestions.append("Build the image first using /docker/build.")
    if not suggestions:
        suggestions.append("Check the startup logs for application-specific errors.")
    return suggestions
