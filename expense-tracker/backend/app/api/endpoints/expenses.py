from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session
from typing import Optional
from datetime import date

from app.db.session import get_db
from app.schemas.expense import ExpenseCreate, ExpenseUpdate, ExpenseResponse, PaginatedExpenseResponse
from app.services.expense_service import ExpenseService

router = APIRouter()

@router.post("/", response_model=ExpenseResponse, status_code=status.HTTP_201_CREATED)
def create_expense(
    expense_in: ExpenseCreate,
    db: Session = Depends(get_db)
):
    service = ExpenseService(db)
    return service.create_expense(expense_in)

@router.get("/", response_model=PaginatedExpenseResponse)
def get_expenses(
    page: int = Query(1, ge=1),
    size: int = Query(50, ge=1, le=100),
    category: Optional[str] = None,
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    title_search: Optional[str] = None,
    db: Session = Depends(get_db)
):
    service = ExpenseService(db)
    return service.get_expenses(
        page=page,
        size=size,
        category=category,
        start_date=start_date,
        end_date=end_date,
        title_search=title_search
    )

@router.get("/{expense_id}", response_model=ExpenseResponse)
def get_expense(
    expense_id: int,
    db: Session = Depends(get_db)
):
    service = ExpenseService(db)
    return service.get_expense(expense_id)

@router.put("/{expense_id}", response_model=ExpenseResponse)
def update_expense(
    expense_id: int,
    expense_in: ExpenseUpdate,
    db: Session = Depends(get_db)
):
    service = ExpenseService(db)
    return service.update_expense(expense_id, expense_in)

@router.delete("/{expense_id}", response_model=ExpenseResponse)
def delete_expense(
    expense_id: int,
    db: Session = Depends(get_db)
):
    service = ExpenseService(db)
    return service.delete_expense(expense_id)
