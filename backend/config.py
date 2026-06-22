import os
from datetime import timedelta
from dotenv import load_dotenv

# Load environment variables from .env file
load_dotenv()

class Config:
    SECRET_KEY = os.environ.get('SECRET_KEY', 'nagpur-smart-police-secret-key-12345')
    
    # DB URI with PostgreSQL default and SQLite fallback for local developer portability
    @staticmethod
    def get_db_uri():
        db_url = os.environ.get('DATABASE_URL')
        if db_url:
            return db_url
            
        # Check if local postgres is reachable
        try:
            import psycopg2
            conn = psycopg2.connect(
                dsn="postgresql://postgres:postgres@localhost:5432/nagpur_safety",
                connect_timeout=1
            )
            conn.close()
            return "postgresql://postgres:postgres@localhost:5432/nagpur_safety"
        except Exception:
            return "sqlite:///" + os.path.join(
                os.path.abspath(os.path.dirname(__file__)), "nagpur_safety.db"
            )

    SQLALCHEMY_DATABASE_URI = get_db_uri.__func__()

    
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    JWT_SECRET_KEY = os.environ.get('JWT_SECRET_KEY', 'nagpur-jwt-secret-key-54321')
    JWT_ACCESS_TOKEN_EXPIRES = timedelta(hours=24)
    
    # Gemini API Configuration
    GEMINI_API_KEY = os.environ.get('GEMINI_API_KEY', '')
    
    # Upload Folder
    UPLOAD_FOLDER = os.path.join(os.path.abspath(os.path.dirname(__file__)), 'uploads')
    MAX_CONTENT_LENGTH = 16 * 1024 * 1024  # 16 MB limit
