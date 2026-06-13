from fastapi import APIRouter

from app.api.endpoints import expenses, summary

api_router = APIRouter()
api_router.include_router(expenses.router, prefix="/expenses", tags=["expenses"])
api_router.include_router(summary.router, prefix="/summary", tags=["summary"])
