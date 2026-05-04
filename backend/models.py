"""
Pydantic models / schemas for all API endpoints.
"""
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any


# ─── Auth ──────────────────────────────────────────────────────────────────────
class RegisterRequest(BaseModel):
    username: str = Field(..., min_length=3, max_length=50)
    password: str = Field(..., min_length=6)

class LoginRequest(BaseModel):
    username: str
    password: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    username: str


# ─── Chat ──────────────────────────────────────────────────────────────────────
class ChatMessage(BaseModel):
    role: str          # "user" | "assistant"
    content: str

class ChatRequest(BaseModel):
    query: str
    session_id: Optional[str] = "default"
    use_rag: Optional[bool] = True

class ChatResponse(BaseModel):
    response: str
    session_id: str
    sources: Optional[List[str]] = []


# ─── Logs ──────────────────────────────────────────────────────────────────────
class LogUploadRequest(BaseModel):
    service_name: str
    log_content: str

class LogUploadResponse(BaseModel):
    status: str
    log_id: str

class LogAnalyzeRequest(BaseModel):
    log_id: Optional[str] = None
    log_content: Optional[str] = None

class LogAnalyzeResponse(BaseModel):
    analysis: str
    root_cause: str
    suggested_fix: str
    detected_issues: Optional[List[str]] = []
    severity: Optional[str] = "unknown"

# Docker log integration
class ContainerInfo(BaseModel):
    id: str
    name: str
    image: str
    status: str
    ports: Optional[Dict[str, Any]] = {}

class DockerLogRequest(BaseModel):
    container_id: str
    tail: Optional[int] = 200   # last N lines to fetch


# ─── Docker Generator ──────────────────────────────────────────────────────────
class DockerGenerateRequest(BaseModel):
    language: str
    framework: Optional[str] = None
    requirements: Optional[str] = None

class DockerGenerateResponse(BaseModel):
    dockerfile: str
    explanation: Optional[str] = ""

class DockerOptimizeRequest(BaseModel):
    dockerfile_content: str

class DockerOptimizeResponse(BaseModel):
    original: str
    optimized: str
    improvements: List[str]


# ─── Docker Build & Run ────────────────────────────────────────────────────────
class DockerBuildRequest(BaseModel):
    dockerfile_content: str
    image_tag: str = Field(..., example="myapp:latest")
    build_args: Optional[Dict[str, str]] = {}

class DockerBuildResponse(BaseModel):
    success: bool
    image_id: Optional[str] = None
    image_tag: str
    build_logs: str
    error: Optional[str] = None
    suggestions: Optional[List[str]] = []

class DockerRunRequest(BaseModel):
    image_tag: str
    container_name: Optional[str] = None
    host_port: Optional[int] = None          # e.g. 8080
    container_port: Optional[int] = 8000
    env_vars: Optional[Dict[str, str]] = {}
    memory_limit: Optional[str] = "512m"     # e.g. "512m", "1g"
    cpu_limit: Optional[float] = 1.0

class DockerRunResponse(BaseModel):
    success: bool
    container_id: Optional[str] = None
    container_name: Optional[str] = None
    port_mapping: Optional[str] = None
    startup_logs: Optional[str] = None
    error: Optional[str] = None
    debug_suggestions: Optional[List[str]] = []

class DockerStopResponse(BaseModel):
    success: bool
    container_id: str
    message: str


# ─── Kubernetes ────────────────────────────────────────────────────────────────
class K8sGenerateRequest(BaseModel):
    app_name: str
    image_tag: str
    replicas: Optional[int] = 2
    container_port: Optional[int] = 8000
    env_vars: Optional[Dict[str, str]] = {}
    memory_limit: Optional[str] = "512Mi"
    cpu_limit: Optional[str] = "500m"
    service_type: Optional[str] = "ClusterIP"  # or "LoadBalancer"

class K8sGenerateResponse(BaseModel):
    deployment_yaml: str
    service_yaml: str
    configmap_yaml: Optional[str] = None
    hpa_yaml: Optional[str] = None


# ─── CI/CD Generator ───────────────────────────────────────────────────────────
class CICDGenerateRequest(BaseModel):
    platform: str = Field(..., example="github-actions")  # or "gitlab-ci"
    app_type: str = Field(..., example="fastapi")
    docker_registry: Optional[str] = "dockerhub"          # or "ecr", "acr"
    registry_username: Optional[str] = None
    image_name: Optional[str] = "myapp"
    deploy_target: Optional[str] = "none"                  # "aws-ecs", "azure-aca", "k8s", "none"
    run_tests: Optional[bool] = True

class CICDGenerateResponse(BaseModel):
    platform: str
    pipeline_yaml: str
    filename: str
    explanation: str


# ─── Cloud Deployment ──────────────────────────────────────────────────────────
class CloudDeployRequest(BaseModel):
    provider: str = Field(..., example="aws")  # "aws" | "azure"
    service_type: str = Field(..., example="ecs")  # aws: "ec2"|"ecs" | azure: "aca"|"vm"
    app_name: str
    image_tag: str
    region: Optional[str] = "us-east-1"
    instance_type: Optional[str] = None
    env_vars: Optional[Dict[str, str]] = {}
    port: Optional[int] = 8000

class CloudDeployResponse(BaseModel):
    provider: str
    service_type: str
    deploy_script: str
    script_filename: str
    estimated_cost: Optional[str] = None
    instructions: List[str]


# ─── Security Scanner ──────────────────────────────────────────────────────────
class SecurityScanRequest(BaseModel):
    dockerfile_content: Optional[str] = None
    image_tag: Optional[str] = None  # for future Trivy integration
    scan_secrets: Optional[bool] = True

class SecurityIssue(BaseModel):
    severity: str     # "critical" | "high" | "medium" | "low" | "info"
    category: str     # "base-image" | "secret" | "user" | "package" | "network"
    description: str
    line: Optional[int] = None
    fix: str

class SecurityScanResponse(BaseModel):
    overall_risk: str   # "critical" | "high" | "medium" | "low" | "safe"
    issues: List[SecurityIssue]
    summary: str
    hardened_dockerfile: Optional[str] = None
