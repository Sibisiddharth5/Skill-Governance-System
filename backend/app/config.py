import os
from pathlib import Path
from dotenv import load_dotenv

# Load env file
env_path = Path(__file__).resolve().parent.parent / ".env"
load_dotenv(dotenv_path=env_path)

_INSECURE_JWT_SECRET = "sgs-secret-key-change-in-production-1234567890"


class Settings:
    MYSQL_HOST: str = os.getenv("MYSQL_HOST", "localhost")
    MYSQL_PORT: int = int(os.getenv("MYSQL_PORT", "3306"))
    MYSQL_USER: str = os.getenv("MYSQL_USER", "root")
    MYSQL_PASSWORD: str = os.getenv("MYSQL_PASSWORD", "")
    MYSQL_DATABASE: str = os.getenv("MYSQL_DATABASE", "sgs_database")

    JWT_SECRET: str = os.getenv("JWT_SECRET", "")
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "60"))  # 1 hour
    REFRESH_TOKEN_EXPIRE_DAYS: int = int(os.getenv("REFRESH_TOKEN_EXPIRE_DAYS", "30"))

    UPLOAD_DIR: str = os.getenv("UPLOAD_DIR", "uploads")

    # Login rate limiting (persistent, DB-backed)
    TRUST_PROXY_HEADERS: bool = os.getenv("TRUST_PROXY_HEADERS", "0") == "1"
    LOGIN_WINDOW_MINUTES: int = int(os.getenv("LOGIN_WINDOW_MINUTES", "15"))
    LOGIN_MAX_FAILS_PER_EMAIL: int = int(os.getenv("LOGIN_MAX_FAILS_PER_EMAIL", "10"))
    LOGIN_MAX_FAILS_PER_IP: int = int(os.getenv("LOGIN_MAX_FAILS_PER_IP", "30"))
    MFA_MAX_ATTEMPTS: int = int(os.getenv("MFA_MAX_ATTEMPTS", "5"))
    LOGIN_ATTEMPT_RETENTION_DAYS: int = int(os.getenv("LOGIN_ATTEMPT_RETENTION_DAYS", "30"))

    @property
    def database_url(self) -> str:
        # Standard pymysql URL for migrations or sync
        return f"mysql+pymysql://{self.MYSQL_USER}:{self.MYSQL_PASSWORD}@{self.MYSQL_HOST}:{self.MYSQL_PORT}/{self.MYSQL_DATABASE}"

    @property
    def async_database_url(self) -> str:
        # aiomysql URL for async operations
        return f"mysql+aiomysql://{self.MYSQL_USER}:{self.MYSQL_PASSWORD}@{self.MYSQL_HOST}:{self.MYSQL_PORT}/{self.MYSQL_DATABASE}"


def _validate_jwt_secret() -> None:
    secret = settings.JWT_SECRET
    insecure = (
        not secret
        or secret == _INSECURE_JWT_SECRET
        or len(secret) < 32
    )
    if insecure and os.getenv("JWT_ALLOW_INSECURE") != "1":
        raise RuntimeError(
            "JWT_SECRET is missing, set to the insecure default, or shorter than 32 chars. "
            "Set a strong JWT_SECRET env var, or set JWT_ALLOW_INSECURE=1 for local development only."
        )
    if insecure:
        import warnings
        warnings.warn(
            "JWT_SECRET is insecure and JWT_ALLOW_INSECURE=1 is set — dev only, never use in production",
            stacklevel=2,
        )


settings = Settings()
_validate_jwt_secret()

