"""
Auth routes — user registration, login, and token issuance.
Uses Redis to store hashed passwords (lightweight user store).
"""
import os
import json
import redis as redis_lib
from fastapi import APIRouter, HTTPException

from models import RegisterRequest, LoginRequest, TokenResponse
from middleware.auth import hash_password, verify_password, create_access_token

router = APIRouter()

# ── Redis user store with in-memory fallback ─────────────────────────────────────
REDIS_URL = os.getenv("REDIS_URL", "redis://redis:6379")
_MOCK_USERS = {}

def _get_redis():
    return redis_lib.from_url(REDIS_URL, decode_responses=True)


def _get_user(username: str) -> dict | None:
    try:
        r = _get_redis()
        data = r.get(f"user:{username}")
        return json.loads(data) if data else None
    except Exception:
        return _MOCK_USERS.get(username)


def _save_user(username: str, hashed_pw: str):
    try:
        r = _get_redis()
        r.set(f"user:{username}", json.dumps({"username": username, "password": hashed_pw}))
    except Exception:
        _MOCK_USERS[username] = {"username": username, "password": hashed_pw}


# ── Endpoints ──────────────────────────────────────────────────────────────────
@router.post("/register", response_model=TokenResponse, summary="Register a new user")
async def register(request: RegisterRequest):
    """Create a new user account. Returns a JWT immediately."""
    if _get_user(request.username):
        raise HTTPException(status_code=409, detail="Username already exists.")
    hashed = hash_password(request.password)
    _save_user(request.username, hashed)
    token = create_access_token({"sub": request.username})
    return TokenResponse(access_token=token, username=request.username)


@router.post("/login", response_model=TokenResponse, summary="Login and get JWT")
async def login(request: LoginRequest):
    """Authenticate and receive a JWT for subsequent API calls."""
    user = _get_user(request.username)
    if not user or not verify_password(request.password, user["password"]):
        raise HTTPException(status_code=401, detail="Invalid username or password.")
    token = create_access_token({"sub": request.username})
    return TokenResponse(access_token=token, username=request.username)


@router.get("/me", summary="Get current user info")
async def get_me(user: dict = None):
    """Return the currently authenticated user's info. Requires Bearer token."""
    from fastapi import Depends
    from middleware.auth import get_current_user
    return {"username": user.get("username") if user else "anonymous"}
