from sqlalchemy import Column, Integer, String, Float, Date, Text, Index
from app.db.session import Base

class Expense(Base):
    __tablename__ = "expenses"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, nullable=False)
    amount = Column(Float, nullable=False)
    category = Column(String, nullable=False, index=True)
    date = Column(Date, nullable=False, index=True)
    note = Column(Text, nullable=True)

    # Composite index for filtering
    __table_args__ = (
        Index("ix_expense_category_date", "category", "date"),
    )
