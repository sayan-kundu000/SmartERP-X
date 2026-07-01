import logging
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base, Session
from sqlalchemy.exc import OperationalError
from app.core.config import settings

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("SmartERP-DB")

Base = declarative_base()

def get_engine():
    # 1. Attempt connecting to primary PostgreSQL database first
    if settings.DATABASE_URL and "sqlite" not in settings.DATABASE_URL:
        try:
            logger.info(f"Connecting to primary database: {settings.DATABASE_URL}")
            # Quick validation connection with small timeout
            temp_engine = create_engine(
                settings.DATABASE_URL, 
                connect_args={"connect_timeout": 3}
            )
            # Try to connect to verify availability
            with temp_engine.connect() as conn:
                logger.info("Successfully connected to primary PostgreSQL database.")
            temp_engine.db_type = "primary"
            return temp_engine
        except (OperationalError, Exception) as e:
            logger.warning(
                f"Primary PostgreSQL database connection failed: {e}. "
                "Attempting fallback to backup PostgreSQL database..."
            )

    # 2. Attempt connecting to backup PostgreSQL database
    if settings.BACKUP_DATABASE_URL and "sqlite" not in settings.BACKUP_DATABASE_URL:
        try:
            logger.info(f"Connecting to backup database: {settings.BACKUP_DATABASE_URL}")
            # Quick validation connection with small timeout
            temp_engine = create_engine(
                settings.BACKUP_DATABASE_URL, 
                connect_args={"connect_timeout": 3}
            )
            # Try to connect to verify availability
            with temp_engine.connect() as conn:
                logger.info("Successfully connected to backup PostgreSQL database.")
            temp_engine.db_type = "backup"
            return temp_engine
        except (OperationalError, Exception) as e:
            logger.warning(
                f"Backup PostgreSQL database connection failed: {e}. "
                f"Falling back to local SQLite database: {settings.SQLITE_FALLBACK_URL}"
            )
    
    # 3. Fallback to SQLite
    connect_args = {}
    if "sqlite" in settings.SQLITE_FALLBACK_URL:
        connect_args = {"check_same_thread": False}
    
    sqlite_engine = create_engine(
        settings.SQLITE_FALLBACK_URL,
        connect_args=connect_args
    )
    sqlite_engine.db_type = "sqlite"
    return sqlite_engine

engine = get_engine()
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
