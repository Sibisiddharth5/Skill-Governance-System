from datetime import datetime, timedelta
from typing import Optional, List
import jwt as pyjwt
import bcrypt
import uuid
from app.config import settings


def hash_password(password: str) -> str:
    pwd_bytes = password.encode('utf-8')
    salt = bcrypt.gensalt()
    hashed = bcrypt.hashpw(pwd_bytes, salt)
    return hashed.decode('utf-8')


def verify_password(plain_password: str, hashed_password: str) -> bool:
    pwd_bytes = plain_password.encode('utf-8')
    hashed_bytes = hashed_password.encode('utf-8')
    return bcrypt.checkpw(pwd_bytes, hashed_bytes)


def create_access_token(user_id: str, roles: List[str], expires_delta: Optional[timedelta] = None) -> str:
    to_encode = {
        "sub": user_id,
        "roles": roles,
        "type": "access",
    }
    expire = datetime.utcnow() + (expires_delta or timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES))
    to_encode.update({"exp": expire, "jti": str(uuid.uuid4())})
    return pyjwt.encode(to_encode, settings.JWT_SECRET, algorithm=settings.JWT_ALGORITHM)


def create_refresh_token(user_id: str) -> tuple[str, str]:
    """Returns (token, jti). Refresh tokens live REFRESH_TOKEN_EXPIRE_DAYS."""
    jti = str(uuid.uuid4())
    expire = datetime.utcnow() + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS)
    payload = {"sub": user_id, "type": "refresh", "exp": expire, "jti": jti}
    return pyjwt.encode(payload, settings.JWT_SECRET, algorithm=settings.JWT_ALGORITHM), jti


def _decode(token: str) -> Optional[dict]:
    try:
        return pyjwt.decode(
            token,
            settings.JWT_SECRET,
            algorithms=[settings.JWT_ALGORITHM],
            options={"require": ["exp", "sub"]},
        )
    except pyjwt.PyJWTError:
        return None


def decode_access_token(token: str) -> Optional[dict]:
    payload = _decode(token)
    if payload and payload.get("type") in (None, "access"):
        return payload
    return None


def decode_refresh_token(token: str) -> Optional[dict]:
    payload = _decode(token)
    if payload and payload.get("type") == "refresh":
        return payload
    return None
