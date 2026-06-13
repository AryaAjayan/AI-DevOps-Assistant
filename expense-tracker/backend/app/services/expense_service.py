from sqlalchemy.orm import Session
from fastapi import HTTPException, status
from typing import Optional
from datetime import date

from app.schemas.expense import (
    ExpenseCreate, 
    ExpenseUpdate, 
    ExpenseResponse, 
    PaginatedExpenseResponse,
    MonthlySummaryResponse,
    CategoryBreakdown
)
from app.repositories.expense_repository import ExpenseRepository

class ExpenseService:
    def __init__(self, db: Session):
        self.repository = ExpenseRepository(db)

    def create_expense(self, expense_in: ExpenseCreate) -> ExpenseResponse:
        expense = self.repository.create(expense_in)
        return expense

    def get_expense(self, expense_id: int) -> ExpenseResponse:
        expense = self.repository.get_by_id(expense_id)
        if not expense:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Expense not found")
        return expense

    def get_expenses(
        self,
        page: int = 1,
        size: int = 50,
        category: Optional[str] = None,
        start_date: Optional[date] = None,
        end_date: Optional[date] = None,
        title_search: Optional[str] = None
    ) -> PaginatedExpenseResponse:
        skip = (page - 1) * size
        items, total = self.repository.get_multi(
            skip=skip,
            limit=size,
            category=category,
            start_date=start_date,
            end_date=end_date,
            title_search=title_search
        )
        return PaginatedExpenseResponse(
            items=items,
            total=total,
            page=page,
            size=size
        )

    def update_expense(self, expense_id: int, expense_in: ExpenseUpdate) -> ExpenseResponse:
        expense = self.repository.get_by_id(expense_id)
        if not expense:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Expense not found")
        updated_expense = self.repository.update(expense, expense_in)
        return updated_expense

    def delete_expense(self, expense_id: int) -> ExpenseResponse:
        expense = self.repository.get_by_id(expense_id)
        if not expense:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Expense not found")
        self.repository.delete(expense_id)
        return expense

    def get_monthly_summary(self, year: int, month: int) -> MonthlySummaryResponse:
        if month < 1 or month > 12:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid month")
            
        total_amount, breakdown_data = self.repository.get_monthly_summary(year, month)
        
        breakdown = [
            CategoryBreakdown(category=row[0], total_amount=row[1]) 
            for row in breakdown_data
        ]
        
        return MonthlySummaryResponse(
            month=month,
            year=year,
            total_amount=total_amount,
            category_breakdown=breakdown
        )
