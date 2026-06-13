from pydantic import BaseModel, Field, field_validator
from datetime import date
from typing import Optional

class ExpenseBase(BaseModel):
    title: str = Field(..., min_length=1, max_length=100)
    amount: float = Field(..., gt=0, description="Amount must be greater than zero")
    category: str = Field(..., min_length=1, max_length=50)
    date: date
    note: Optional[str] = None

class ExpenseCreate(ExpenseBase):
    pass

class ExpenseUpdate(BaseModel):
    title: Optional[str] = Field(None, min_length=1, max_length=100)
    amount: Optional[float] = Field(None, gt=0)
    category: Optional[str] = Field(None, min_length=1, max_length=50)
    date: Optional[date] = None
    note: Optional[str] = None

class ExpenseResponse(ExpenseBase):
    id: int

    class Config:
        from_attributes = True

class PaginatedExpenseResponse(BaseModel):
    items: list[ExpenseResponse]
    total: int
    page: int
    size: int

class CategoryBreakdown(BaseModel):
    category: str
    total_amount: float

class MonthlySummaryResponse(BaseModel):
    month: int
    year: int
    total_amount: float
    category_breakdown: list[CategoryBreakdown]
