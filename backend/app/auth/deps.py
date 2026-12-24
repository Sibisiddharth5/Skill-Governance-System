from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload
from typing import List
from app.database import get_db
from app.auth.jwt import decode_access_token
from app.models.user import Profile, UserRole, AppRole

security = HTTPBearer()

async def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: AsyncSession = Depends(get_db)
) -> Profile:
    token = credentials.credentials
    payload = decode_access_token(token)
    if not payload:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Could not validate credentials",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    user_id = payload.get("sub")
    if not user_id:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token payload",
            headers={"WWW-Authenticate": "Bearer"},
        )
        
    # Query user with roles
    stmt = select(Profile).where(Profile.id == user_id).options(selectinload(Profile.roles))
    result = await db.execute(stmt)
    user = result.scalar_one_or_none()
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found",
        )
        
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User account is inactive",
        )
        
    return user

def require_role(allowed_roles: List[AppRole]):
    async def role_dependency(current_user: Profile = Depends(get_current_user)) -> Profile:
        allowed_set = {
            r.value.lower() if hasattr(r, "value") else str(r).lower()
            for r in allowed_roles
        }
        user_roles = {
            r.role.value.lower() if hasattr(r.role, "value") else str(r.role).lower()
            for r in current_user.roles
        }
        has_role = bool(allowed_set & user_roles)
        if not has_role:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Operation not permitted for your role"
            )
        return current_user
    return role_dependency

# Defined roles dependencies
require_admin = require_role([AppRole.admin])
require_manager_or_admin = require_role([AppRole.manager, AppRole.admin])
