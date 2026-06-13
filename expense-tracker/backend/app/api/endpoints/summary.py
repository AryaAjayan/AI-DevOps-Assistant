from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from datetime import datetime

from app.db.session import get_db
from app.schemas.expense import MonthlySummaryResponse
from app.services.expense_service import ExpenseService

router = APIRouter()

@router.get("/", response_model=MonthlySummaryResponse)
def get_monthly_summary(
    year: int = Query(default_factory=lambda: datetime.now().year),
    month: int = Query(default_factory=lambda: datetime.now().month, ge=1, le=12),
    db: Session = Depends(get_db)
):
    service = ExpenseService(db)
    return service.get_monthly_summary(year, month)
