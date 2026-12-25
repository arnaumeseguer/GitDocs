"""Keys read from the environment (or from backend/.env in development)."""

import os

from dotenv import load_dotenv

load_dotenv()


def _read_key(name: str) -> str:
    """Return the key, or an empty string while it is still the placeholder."""
    value = os.environ.get(name, "").strip()
    return "" if value == "CHANGE_ME" else value


GROQ_API_KEY = _read_key("GROQ_API_KEY")
GEMINI_API_KEY = _read_key("GEMINI_API_KEY")
GITHUB_TOKEN = _read_key("GITHUB_TOKEN")
DATABASE_URL = _read_key("DATABASE_URL")
DAILY_LIMIT = int(_read_key("DAILY_LIMIT") or 5)
# Vercel sets this variable by itself.
ON_VERCEL = bool(os.environ.get("VERCEL"))
