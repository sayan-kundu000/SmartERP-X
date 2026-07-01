import logging
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base, Session
from sqlalchemy.exc import OperationalError
from app.core.config import settings

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("SmartERP-DB")

Base = declarative_base()

def get_engine():
    # Attempt connecting to PostgreSQL first
    try:
        if "sqlite" not in settings.DATABASE_URL:
            logger.info(f"Connecting to primary database: {settings.DATABASE_URL}")
            # Quick validation connection with small timeout
            temp_engine = create_engine(
                settings.DATABASE_URL, 
                connect_args={"connect_timeout": 3}
            )
            # Try to connect to verify availability
            with temp_engine.connect() as conn:
                logger.info("Successfully connected to primary PostgreSQL database.")
            return temp_engine
    except (OperationalError, Exception) as e:
        logger.warning(
            f"Primary PostgreSQL database connection failed: {e}. "
            f"Falling back to local SQLite database: {settings.SQLITE_FALLBACK_URL}"
        )
    
    # Fallback to SQLite
    connect_args = {}
    if "sqlite" in settings.SQLITE_FALLBACK_URL:
        connect_args = {"check_same_thread": False}
    
    return create_engine(
        settings.SQLITE_FALLBACK_URL,
        connect_args=connect_args
    )

engine = get_engine()
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
