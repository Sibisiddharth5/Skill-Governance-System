from pydantic import BaseModel, EmailStr, field_validator
from typing import List, Optional

from app.auth.password_policy import validate_password_strength


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class SignupRequest(BaseModel):
    email: EmailStr
    password: str
    full_name: str

    @field_validator("password")
    @classmethod
    def _check_password(cls, v, info):
        return validate_password_strength(v, info.data.get("email"))

class Token(BaseModel):
    access_token: str
    token_type: str
    refresh_token: Optional[str] = None

class RefreshRequest(BaseModel):
    refresh_token: str

class MfaCodeRequest(BaseModel):
    code: str

class MfaVerifyRequest(BaseModel):
    mfa_token: str
    code: str

class TokenData(BaseModel):
    user_id: str
    roles: List[str]

class ChangePasswordRequest(BaseModel):
    current_password: str
    new_password: str

