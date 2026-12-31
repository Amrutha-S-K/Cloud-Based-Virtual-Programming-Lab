import os
from pathlib import Path

from dotenv import load_dotenv

BACKEND_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BACKEND_DIR / ".env")


class Config:
    SECRET_KEY = os.getenv("SECRET_KEY")

    # Teacher registration invitation code
    TEACHER_INVITATION_CODE = os.getenv("TEACHER_INVITATION_CODE", "")

    # Database configuration
    SQLALCHEMY_DATABASE_URI = os.getenv(
        "DATABASE_URL",
        "sqlite:///cvpl.db"
    )

    # Session cookie security
    SESSION_COOKIE_HTTPONLY = True
    SESSION_COOKIE_SAMESITE = os.getenv("SESSION_COOKIE_SAMESITE", "Lax")
    WTF_CSRF_SSL_STRICT = False
    SESSION_COOKIE_SECURE = (
        os.getenv("SESSION_COOKIE_SECURE", "false").lower() == "true"
    )

    # Maximum request size: 256 KB
    MAX_CONTENT_LENGTH = 256 * 1024

    # Judge0 configuration (for Phase 7)
    JUDGE0_URL = os.getenv(
        "JUDGE0_URL",
        "https://ce.judge0.com"
    )
    JUDGE0_API_KEY = os.getenv("JUDGE0_API_KEY", "")

    # OnlineCompiler configuration
    ONLINECOMPILER_API_KEY = os.getenv("ONLINECOMPILER_API_KEY", "")

    GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")

    CPU_TIME_LIMIT = float(os.getenv("CPU_TIME_LIMIT", "2"))
    WALL_TIME_LIMIT = float(os.getenv("WALL_TIME_LIMIT", "5"))