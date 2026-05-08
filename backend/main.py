"""
AI DevOps Assistant — FastAPI Application Entry Point
Production-grade API Gateway with:
  - All microservice routes registered
  - JWT authentication middleware
  - Rate limiting (slowapi)
  - CORS
  - Prometheus metrics
  - Health checks
"""
from fastapi import FastAPI, Request
from fastapi.openapi.utils import get_openapi
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from prometheus_fastapi_instrumentator import Instrumentator
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded

# ── Route imports ──────────────────────────────────────────────────────────────
from routes import chat, logs, docker, docker_ops, cicd, cloud, security, auth, ws
from routes.auth import _get_user, _save_user
from middleware.auth import hash_password

# ── Rate limiter ───────────────────────────────────────────────────────────────
limiter = Limiter(key_func=get_remote_address, default_limits=["200/minute"])

# ── Startup seed ───────────────────────────────────────────────────────────────
from contextlib import asynccontextmanager

@asynccontextmanager
async def lifespan(app: FastAPI):
    """Seed default admin user into Redis on startup if not already present."""
    try:
        if not _get_user("admin"):
            _save_user("admin", hash_password("secret123"))
            print("[startup] Default user 'admin' created.")
        else:
            print("[startup] User 'admin' already exists — skipping seed.")
    except Exception as e:
        print(f"[startup] Could not seed admin user (Redis may not be ready): {e}")
    yield


app = FastAPI(
    title="AI DevOps Assistant",
    description=(
        "Production-grade AI-powered platform for Docker intelligence, "
        "log analysis, CI/CD generation, cloud deployment, and DevOps automation."
    ),
    version="2.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
)

def custom_openapi():
    if app.openapi_schema:
        return app.openapi_schema
    openapi_schema = get_openapi(
        title=app.title,
        version=app.version,
        description=app.description,
        routes=app.routes,
    )
    openapi_schema["openapi"] = "3.0.2"  # Downgrade for Swagger UI compatibility
    app.openapi_schema = openapi_schema
    return app.openapi_schema

app.openapi = custom_openapi

# Attach rate limiter
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

# ── CORS ───────────────────────────────────────────────────────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],   # Restrict to specific domains in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Prometheus metrics ─────────────────────────────────────────────────────────
Instrumentator().instrument(app).expose(app)

# ── Routers ────────────────────────────────────────────────────────────────────
app.include_router(auth.router,       prefix="/auth",     tags=["Authentication"])
app.include_router(chat.router,                           tags=["AI Chat"])
app.include_router(logs.router,       prefix="/logs",     tags=["Log Analysis"])
app.include_router(docker.router,     prefix="/docker",   tags=["Dockerfile Generator"])
app.include_router(docker_ops.router, prefix="/docker",   tags=["Docker Build & Run"])
app.include_router(cicd.router,       prefix="/cicd",     tags=["CI/CD Generator"])
app.include_router(cloud.router,      prefix="/cloud",    tags=["Cloud Deployment"])
app.include_router(security.router,   prefix="/security", tags=["Security Scanner"])
app.include_router(ws.router,         prefix="/ws",       tags=["WebSocket"])


# ── Health checks ──────────────────────────────────────────────────────────────
@app.get("/api/root", tags=["Root"])
def read_root():
    return {
        "service": "AI DevOps Assistant",
        "version": "2.0.0",
        "status": "running",
        "docs": "/docs",
    }


@app.get("/api/health", tags=["Root"])
def health_check():
    """Health check endpoint for load balancers and Docker healthchecks."""
    import os
    return {
        "status": "healthy",
        "gemini_configured": bool(os.getenv("GEMINI_API_KEY")),
        "redis_url": os.getenv("REDIS_URL", "redis://redis:6379"),
    }


# ── Global error handler ───────────────────────────────────────────────────────
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    return JSONResponse(
        status_code=500,
        content={"detail": f"Internal server error: {str(exc)}"},
    )


# ── Serve Frontend Static Files ────────────────────────────────────────────────
import os
frontend_dist = os.path.abspath(os.path.join(os.path.dirname(__file__), "../frontend/dist"))
if os.path.exists(frontend_dist):
    app.mount("/", StaticFiles(directory=frontend_dist, html=True), name="static")

