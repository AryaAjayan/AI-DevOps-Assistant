from pydantic_settings import BaseSettings
from pydantic import ConfigDict

class Settings(BaseSettings):
    PROJECT_NAME: str = "Personal Expense Tracker"
    API_V1_STR: str = "/api/v1"
    
    # SQLite Database Configuration
    SQLALCHEMY_DATABASE_URI: str = "sqlite:///./expense_tracker.db"
    
    # CORS Configuration
    BACKEND_CORS_ORIGINS: list[str] = ["http://localhost:5173", "http://localhost:3000"]

    model_config = ConfigDict(case_sensitive=True)

settings = Settings()
