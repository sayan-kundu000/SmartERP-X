import os
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    PROJECT_NAME: str = "SmartERP X"
    API_V1_STR: str = "/api/v1"
    SECRET_KEY: str = os.getenv("SECRET_KEY", "smarterp_x_super_secret_key_change_me_in_production")
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7  # 7 days

    # Database
    DATABASE_URL: str = os.getenv("DATABASE_URL", "postgresql://postgres:postgres@localhost:5432/smarterp_x")
    BACKUP_DATABASE_URL: str = os.getenv("BACKUP_DATABASE_URL", "postgresql://postgres:postgres@localhost:5432/smarterp_x_backup")
    SQLITE_FALLBACK_URL: str = "sqlite:///smarterp.db"

    # AI Configuration
    EMBEDDING_MODEL: str = "all-MiniLM-L6-v2"
    VECTOR_DIMENSION: int = 384  # Dimension of all-MiniLM-L6-v2

    class Config:
        case_sensitive = True

settings = Settings()
