from pydantic import BaseModel, EmailStr
from typing import List, Optional

class LoginRequest(BaseModel):
    email: EmailStr
    password: str

class SignupRequest(BaseModel):
    email: EmailStr
    password: str
    full_name: str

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

