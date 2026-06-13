from sqlalchemy.orm import Session
from sqlalchemy import desc, func, extract
from typing import Optional, List, Tuple
from datetime import date
from app.models.expense import Expense
from app.schemas.expense import ExpenseCreate, ExpenseUpdate

class ExpenseRepository:
    def __init__(self, db: Session):
        self.db = db

    def get_by_id(self, expense_id: int) -> Optional[Expense]:
        return self.db.query(Expense).filter(Expense.id == expense_id).first()

    def get_multi(
        self,
        *,
        skip: int = 0,
        limit: int = 100,
        category: Optional[str] = None,
        start_date: Optional[date] = None,
        end_date: Optional[date] = None,
        title_search: Optional[str] = None
    ) -> Tuple[List[Expense], int]:
        query = self.db.query(Expense)

        if category:
            query = query.filter(Expense.category == category)
        if start_date:
            query = query.filter(Expense.date >= start_date)
        if end_date:
            query = query.filter(Expense.date <= end_date)
        if title_search:
            query = query.filter(Expense.title.ilike(f"%{title_search}%"))

        total = query.count()
        # Order by most recent date first, then by id descending as fallback
        items = query.order_by(desc(Expense.date), desc(Expense.id)).offset(skip).limit(limit).all()
        
        return items, total

    def create(self, obj_in: ExpenseCreate) -> Expense:
        db_obj = Expense(**obj_in.model_dump())
        self.db.add(db_obj)
        self.db.commit()
        self.db.refresh(db_obj)
        return db_obj

    def update(self, db_obj: Expense, obj_in: ExpenseUpdate) -> Expense:
        update_data = obj_in.model_dump(exclude_unset=True)
        for field, value in update_data.items():
            setattr(db_obj, field, value)
            
        self.db.add(db_obj)
        self.db.commit()
        self.db.refresh(db_obj)
        return db_obj

    def delete(self, id: int) -> Expense:
        obj = self.db.query(Expense).get(id)
        self.db.delete(obj)
        self.db.commit()
        return obj

    def get_monthly_summary(self, year: int, month: int) -> Tuple[float, List[Tuple[str, float]]]:
        # Calculate total amount for the given month and year
        total_amount = self.db.query(func.sum(Expense.amount)).filter(
            extract('year', Expense.date) == year,
            extract('month', Expense.date) == month
        ).scalar() or 0.0

        # Calculate category breakdown
        breakdown = self.db.query(
            Expense.category,
            func.sum(Expense.amount).label('total')
        ).filter(
            extract('year', Expense.date) == year,
            extract('month', Expense.date) == month
        ).group_by(Expense.category).all()

        return total_amount, breakdown
