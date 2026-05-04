"""
LLM Service — all Gemini API interactions for the AI DevOps Assistant.
Handles: chat, log analysis, Dockerfile gen/optimize, CI/CD, cloud, security, K8s.
"""
import os
import re
from typing import Optional
import google.generativeai as genai
from dotenv import load_dotenv

load_dotenv()

# ── Configure Gemini ───────────────────────────────────────────────────────────
api_key = os.getenv("GEMINI_API_KEY")
if api_key:
    genai.configure(api_key=api_key)

# Use gemini-1.5-flash for low-latency responses
_model = genai.GenerativeModel('gemini-1.5-flash') if api_key else None

MOCK_MODE = not bool(api_key)

def _call_llm(prompt: str) -> str:
    """Synchronous LLM call — wrap in asyncio executor for async routes."""
    if MOCK_MODE:
        return "[MOCK] GEMINI_API_KEY not set. Set it in your .env file."
    response = _model.generate_content(prompt)
    return response.text


# ── Chat ───────────────────────────────────────────────────────────────────────
async def generate_chat_response(query: str, history: list, rag_context: str = "") -> str:
    """
    Generate a conversational DevOps assistant response.
    Injects conversation history and optional RAG context.
    """
    if MOCK_MODE:
        return f"[MOCK] You asked: {query}. Set GEMINI_API_KEY for real responses."

    history_text = "\n".join(
        [f"{m['role'].upper()}: {m['content']}" for m in history[-10:]]
    )
    rag_block = f"\n\nRelevant past knowledge:\n{rag_context}" if rag_context else ""

    prompt = f"""You are an expert DevOps engineer and AI assistant specializing in:
- Docker, Kubernetes, containerization
- CI/CD pipelines (GitHub Actions, GitLab CI)
- Cloud platforms (AWS, Azure)
- Log analysis, debugging, root cause analysis
- Infrastructure as Code

{rag_block}

Conversation history:
{history_text}

USER: {query}

Respond concisely and accurately. For commands, use code blocks. For multi-step answers, use numbered lists."""

    return _call_llm(prompt)


# ── Log Analysis ───────────────────────────────────────────────────────────────
async def analyze_log(log_content: str) -> dict:
    """
    Analyze system/Docker logs. Detect issues, root cause, and suggest fixes.
    Returns structured dict with analysis, root_cause, suggested_fix, detected_issues, severity.
    """
    if MOCK_MODE:
        return {
            "analysis": "Mock analysis — GEMINI_API_KEY not configured.",
            "root_cause": "Unknown (mock mode)",
            "suggested_fix": "Set GEMINI_API_KEY in your .env file.",
            "detected_issues": ["Mock issue"],
            "severity": "low",
        }

    prompt = f"""You are an expert DevOps/SRE engineer. Analyze this log and return ONLY the following format:

ANALYSIS: <1-3 sentence summary of what is happening>
ROOT_CAUSE: <specific root cause>
SUGGESTED_FIX: <actionable fix with commands if applicable>
DETECTED_ISSUES: <comma-separated list of issue types: port-conflict, oom, dependency-error, network-failure, crash-loop, auth-error, disk-full, timeout, other>
SEVERITY: <critical|high|medium|low>

Log to analyze:
---
{log_content[:4000]}
---"""

    text = _call_llm(prompt)

    # Parse the structured response
    result = {
        "analysis": "Could not extract analysis.",
        "root_cause": "Could not extract root cause.",
        "suggested_fix": "Could not extract fix.",
        "detected_issues": [],
        "severity": "unknown",
    }

    for line in text.splitlines():
        line = line.strip()
        if line.startswith("ANALYSIS:"):
            result["analysis"] = line[9:].strip()
        elif line.startswith("ROOT_CAUSE:"):
            result["root_cause"] = line[11:].strip()
        elif line.startswith("SUGGESTED_FIX:"):
            result["suggested_fix"] = line[14:].strip()
        elif line.startswith("DETECTED_ISSUES:"):
            raw = line[16:].strip()
            result["detected_issues"] = [i.strip() for i in raw.split(",") if i.strip()]
        elif line.startswith("SEVERITY:"):
            result["severity"] = line[9:].strip().lower()

    return result


# ── Dockerfile Generator ───────────────────────────────────────────────────────
async def generate_dockerfile(language: str, framework: Optional[str], requirements: Optional[str]) -> tuple[str, str]:
    """
    Generate a production-ready Dockerfile + explanation.
    Returns (dockerfile_content, explanation).
    """
    if MOCK_MODE:
        return (f"FROM {language.lower()}:slim\nWORKDIR /app\n# Mock Dockerfile", "Mock mode active.")

    prompt = f"""Generate a production-ready Dockerfile for a {language} application.
Framework: {framework or 'None'}
Additional requirements: {requirements or 'None'}

Requirements for the Dockerfile:
- Use official slim/alpine base images
- Multi-stage build if appropriate
- Non-root user for security
- Proper WORKDIR
- Health check
- Optimized layer caching (copy deps first, then code)
- Only expose necessary ports

Return EXACTLY this format:
DOCKERFILE:
<dockerfile content here>
EXPLANATION:
<2-3 sentence explanation of key design choices>"""

    text = _call_llm(prompt)

    dockerfile = ""
    explanation = ""
    current_section = None

    lines = text.splitlines()
    for i, line in enumerate(lines):
        if line.strip() == "DOCKERFILE:":
            current_section = "dockerfile"
            continue
        elif line.strip() == "EXPLANATION:":
            current_section = "explanation"
            continue

        if current_section == "dockerfile":
            dockerfile += line + "\n"
        elif current_section == "explanation":
            explanation += line + " "

    # Fallback: strip markdown if format not followed
    if not dockerfile.strip():
        dockerfile = re.sub(r"```[a-zA-Z]*\n?", "", text).replace("```", "").strip()

    return dockerfile.strip(), explanation.strip()


# ── Dockerfile Optimizer ───────────────────────────────────────────────────────
async def optimize_dockerfile(dockerfile_content: str) -> dict:
    """Analyze a Dockerfile and return an optimized version with improvement list."""
    if MOCK_MODE:
        return {"optimized": dockerfile_content, "improvements": ["Mock mode — no real analysis"]}

    prompt = f"""You are a Docker expert. Analyze this Dockerfile for inefficiencies and return an optimized version.

Original Dockerfile:
---
{dockerfile_content}
---

Return EXACTLY this format:
OPTIMIZED:
<optimized dockerfile content>
IMPROVEMENTS:
- <improvement 1>
- <improvement 2>
- <improvement 3 etc>"""

    text = _call_llm(prompt)

    optimized = ""
    improvements = []
    current_section = None

    for line in text.splitlines():
        if line.strip() == "OPTIMIZED:":
            current_section = "optimized"
            continue
        elif line.strip() == "IMPROVEMENTS:":
            current_section = "improvements"
            continue

        if current_section == "optimized":
            optimized += line + "\n"
        elif current_section == "improvements" and line.strip().startswith("-"):
            improvements.append(line.strip().lstrip("- "))

    if not optimized.strip():
        optimized = dockerfile_content  # fallback

    return {"optimized": optimized.strip(), "improvements": improvements}


# ── CI/CD Generator ────────────────────────────────────────────────────────────
async def generate_cicd_pipeline(
    platform: str, app_type: str, docker_registry: str,
    registry_username: Optional[str], image_name: str,
    deploy_target: str, run_tests: bool
) -> tuple[str, str, str]:
    """
    Generate CI/CD pipeline YAML for GitHub Actions or GitLab CI.
    Returns (pipeline_yaml, filename, explanation).
    """
    if MOCK_MODE:
        return ("# Mock pipeline — set GEMINI_API_KEY", ".github/workflows/ci.yml", "Mock mode.")

    filename_map = {
        "github-actions": ".github/workflows/ci-cd.yml",
        "gitlab-ci": ".gitlab-ci.yml",
    }
    filename = filename_map.get(platform.lower(), "pipeline.yml")

    prompt = f"""Generate a production-ready {platform} CI/CD pipeline YAML for a {app_type} application.

Configuration:
- Docker registry: {docker_registry}
- Registry username: {registry_username or '$DOCKER_USERNAME'}
- Image name: {image_name}
- Deploy target: {deploy_target}
- Run tests: {run_tests}

Include these stages:
1. Lint & test (if run_tests=True)
2. Docker build & push to {docker_registry}
3. Security scan (basic)
4. Deploy to {deploy_target} (if not "none")

Use environment secrets for credentials. Add comments explaining each step.

Return ONLY valid YAML, no markdown code blocks."""

    text = _call_llm(prompt)
    # Clean markdown if present
    yaml_content = re.sub(r"```[a-zA-Z]*\n?", "", text).replace("```", "").strip()

    explanation = f"Generated {platform} pipeline with Docker build, push to {docker_registry}, and deployment to {deploy_target}."
    return yaml_content, filename, explanation


# ── Cloud Deployment ───────────────────────────────────────────────────────────
async def generate_cloud_deploy_script(
    provider: str, service_type: str, app_name: str,
    image_tag: str, region: str, instance_type: Optional[str],
    env_vars: dict, port: int
) -> tuple[str, str, Optional[str], list]:
    """
    Generate cloud deployment shell script + cost estimate + instructions.
    Returns (script, filename, cost_estimate, instructions).
    """
    if MOCK_MODE:
        return ("#!/bin/bash\n# Mock script", "deploy.sh", None, ["Set GEMINI_API_KEY"])

    env_exports = "\n".join([f'export {k}="{v}"' for k, v in env_vars.items()])

    prompt = f"""Generate a production-grade deployment script for {provider.upper()} using {service_type}.

App: {app_name}
Docker image: {image_tag}
Region: {region}
Instance type: {instance_type or 'auto-select appropriate'}
Port: {port}
Environment variables: {list(env_vars.keys()) or 'none'}

Include:
- Prerequisites check
- Authentication setup comments
- Full deployment commands
- Health check verification
- Rollback instructions as comments

Return EXACTLY this format:
SCRIPT:
<bash script content>
COST_ESTIMATE:
<estimated monthly cost range>
INSTRUCTIONS:
- <step 1>
- <step 2>
- <step 3 etc>"""

    text = _call_llm(prompt)

    script = ""
    cost_estimate = None
    instructions = []
    current_section = None
    ext = "sh" if provider == "aws" else "sh"
    filename = f"deploy_{provider}_{service_type}.sh"

    for line in text.splitlines():
        if line.strip() == "SCRIPT:":
            current_section = "script"
            continue
        elif line.strip() == "COST_ESTIMATE:":
            current_section = "cost"
            continue
        elif line.strip() == "INSTRUCTIONS:":
            current_section = "instructions"
            continue

        if current_section == "script":
            script += line + "\n"
        elif current_section == "cost":
            cost_estimate = (cost_estimate or "") + line.strip()
        elif current_section == "instructions" and line.strip().startswith("-"):
            instructions.append(line.strip().lstrip("- "))

    if not script.strip():
        script = text  # fallback

    return script.strip(), filename, cost_estimate, instructions


# ── Security Scanner ───────────────────────────────────────────────────────────
async def scan_dockerfile_security(dockerfile_content: str) -> dict:
    """
    Analyze a Dockerfile for security vulnerabilities using pattern matching + LLM.
    Returns list of SecurityIssue dicts and an overall risk rating.
    """
    if MOCK_MODE:
        return {
            "overall_risk": "unknown",
            "issues": [],
            "summary": "Mock mode — set GEMINI_API_KEY",
            "hardened_dockerfile": None
        }

    prompt = f"""You are a container security expert. Analyze this Dockerfile for security vulnerabilities.

Dockerfile:
---
{dockerfile_content}
---

Check for:
1. Running as root (missing USER instruction)
2. Using latest tags (unpinned versions)
3. Exposed secrets or credentials
4. Large attack surface (unnecessary packages)
5. Missing health checks
6. Unverified downloads (curl | sh patterns)
7. Writable filesystem
8. Excessive privileges

Return EXACTLY this format:
OVERALL_RISK: <critical|high|medium|low|safe>
SUMMARY: <2-sentence overall assessment>
ISSUES:
SEVERITY:<severity>|CATEGORY:<category>|LINE:<line_number or 0>|DESCRIPTION:<description>|FIX:<fix>
ISSUES_END
HARDENED:
<hardened dockerfile with security fixes applied>"""

    text = _call_llm(prompt)

    overall_risk = "unknown"
    summary = ""
    issues = []
    hardened = None
    current_section = None

    for line in text.splitlines():
        stripped = line.strip()
        if stripped.startswith("OVERALL_RISK:"):
            overall_risk = stripped[13:].strip().lower()
        elif stripped.startswith("SUMMARY:"):
            summary = stripped[8:].strip()
        elif stripped == "ISSUES:":
            current_section = "issues"
        elif stripped == "ISSUES_END":
            current_section = None
        elif stripped == "HARDENED:":
            current_section = "hardened"
            hardened = ""
        elif current_section == "issues" and "|" in stripped:
            # Parse pipe-delimited issue format
            parts = {}
            for segment in stripped.split("|"):
                if ":" in segment:
                    key, _, val = segment.partition(":")
                    parts[key.strip()] = val.strip()
            if parts:
                issues.append({
                    "severity": parts.get("SEVERITY", "info").lower(),
                    "category": parts.get("CATEGORY", "other").lower(),
                    "line": int(parts.get("LINE", 0)),
                    "description": parts.get("DESCRIPTION", ""),
                    "fix": parts.get("FIX", ""),
                })
        elif current_section == "hardened" and hardened is not None:
            hardened += line + "\n"

    return {
        "overall_risk": overall_risk,
        "issues": issues,
        "summary": summary,
        "hardened_dockerfile": hardened.strip() if hardened else None,
    }


# ── Kubernetes YAML Generator ──────────────────────────────────────────────────
async def generate_k8s_manifests(
    app_name: str, image_tag: str, replicas: int,
    container_port: int, env_vars: dict,
    memory_limit: str, cpu_limit: str, service_type: str
) -> dict:
    """Generate Kubernetes Deployment, Service, ConfigMap, and HPA manifests."""
    if MOCK_MODE:
        return {
            "deployment_yaml": "# Mock K8s deployment — set GEMINI_API_KEY",
            "service_yaml": "# Mock K8s service",
            "configmap_yaml": None,
            "hpa_yaml": None,
        }

    env_block = "\n".join([f"        - name: {k}\n          value: \"{v}\"" for k, v in env_vars.items()])

    prompt = f"""Generate production-ready Kubernetes manifests for this application.

App name: {app_name}
Docker image: {image_tag}
Replicas: {replicas}
Container port: {container_port}
Memory limit: {memory_limit}
CPU limit: {cpu_limit}
Service type: {service_type}
Environment variables: {list(env_vars.keys())}

Include:
1. Deployment with rolling update strategy, resource limits, liveness/readiness probes
2. Service ({service_type})
3. ConfigMap for env vars (if any)
4. HorizontalPodAutoscaler (min={replicas}, max={replicas*3})

Return EXACTLY this format:
DEPLOYMENT:
<deployment yaml>
SERVICE:
<service yaml>
CONFIGMAP:
<configmap yaml or NONE>
HPA:
<hpa yaml>"""

    text = _call_llm(prompt)

    sections = {"deployment": "", "service": "", "configmap": "", "hpa": ""}
    current = None

    for line in text.splitlines():
        s = line.strip()
        if s == "DEPLOYMENT:": current = "deployment"
        elif s == "SERVICE:": current = "service"
        elif s == "CONFIGMAP:": current = "configmap"
        elif s == "HPA:": current = "hpa"
        elif current:
            sections[current] += line + "\n"

    return {
        "deployment_yaml": sections["deployment"].strip(),
        "service_yaml": sections["service"].strip(),
        "configmap_yaml": sections["configmap"].strip() if sections["configmap"].strip() != "NONE" else None,
        "hpa_yaml": sections["hpa"].strip(),
    }
