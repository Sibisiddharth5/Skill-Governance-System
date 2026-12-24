from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload
import uuid
from datetime import datetime, timedelta

from app.database import get_db
import asyncio
from app.auth.jwt import (
    hash_password, verify_password, create_access_token,
    create_refresh_token, decode_refresh_token,
)
from app.auth.deps import get_current_user
from app.models.user import Profile, UserRole, AppRole
from app.models.refresh_token import RefreshToken
from app.models.login_attempt import LoginAttempt
import pyotp
import qrcode
import io
import base64
from jose import jwt as _jwt
from app.config import settings as _cfg
from app.schemas.auth import LoginRequest, SignupRequest, Token, RefreshRequest, MfaCodeRequest, MfaVerifyRequest
from app.schemas.user import ProfileWithRoles
from app.audit_hook import log_audit_action

router = APIRouter(prefix="/auth", tags=["auth"])

from app.config import settings


def _client_ip(request: Request) -> str | None:
    """Client IP. X-Forwarded-For is trusted ONLY when TRUST_PROXY_HEADERS=1
    (i.e. the app sits behind our own reverse proxy)."""
    if settings.TRUST_PROXY_HEADERS:
        fwd = request.headers.get("x-forwarded-for")
        if fwd:
            return fwd.split(",")[0].strip()
    return request.client.host if request.client else None


async def _attempts_blocked(db: AsyncSession, email: str, ip: str | None, kind: str = "login") -> bool:
    """Persistent rate limit: separate thresholds per email and per IP within the window,
    so IP rotation can't bypass the per-email cap and one attacker IP can't lock out a user."""
    since = datetime.utcnow() - timedelta(minutes=settings.LOGIN_WINDOW_MINUTES)
    email_limit = settings.MFA_MAX_ATTEMPTS if kind == "mfa" else settings.LOGIN_MAX_FAILS_PER_EMAIL
    ip_limit = settings.MFA_MAX_ATTEMPTS * 4 if kind == "mfa" else settings.LOGIN_MAX_FAILS_PER_IP
    email_fails = (await db.execute(
        select(LoginAttempt.id).where(
            LoginAttempt.email == email.lower(),
            LoginAttempt.kind == kind,
            LoginAttempt.success == False,  # noqa: E712
            LoginAttempt.created_at >= since,
        ).limit(email_limit)
    )).all()
    if len(email_fails) >= email_limit:
        return True
    if ip:
        ip_fails = (await db.execute(
            select(LoginAttempt.id).where(
                LoginAttempt.ip_address == ip,
                LoginAttempt.kind == kind,
                LoginAttempt.success == False,  # noqa: E712
                LoginAttempt.created_at >= since,
            ).limit(ip_limit)
        )).all()
        if len(ip_fails) >= ip_limit:
            return True
    return False


async def _record_attempt(db: AsyncSession, email: str, ip: str | None, kind: str, success: bool) -> None:
    db.add(LoginAttempt(
        id=str(uuid.uuid4()), email=email.lower(), ip_address=ip, kind=kind, success=success
    ))
    # opportunistic cleanup of expired records (login volume is low)
    cutoff = datetime.utcnow() - timedelta(days=settings.LOGIN_ATTEMPT_RETENTION_DAYS)
    from sqlalchemy import delete
    await db.execute(delete(LoginAttempt).where(LoginAttempt.created_at < cutoff))
    await db.commit()


async def _issue_token_pair(db: AsyncSession, user: Profile, roles: list[str]) -> dict:
    access = create_access_token(user_id=user.id, roles=roles)
    refresh, jti = create_refresh_token(user.id)
    db.add(RefreshToken(
        id=str(uuid.uuid4()), user_id=user.id, jti=jti,
        expires_at=datetime.utcnow() + timedelta(days=30),
    ))
    await db.commit()
    return {"access_token": access, "token_type": "bearer", "refresh_token": refresh}


@router.post("/signup", response_model=Token)
async def signup(payload: SignupRequest, db: AsyncSession = Depends(get_db)):
    stmt = select(Profile).where(Profile.email == payload.email)
    res = await db.execute(stmt)
    if res.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered"
        )

    stmt_count = select(Profile)
    res_count = await db.execute(stmt_count)
    is_first = res_count.first() is None
    user_role = AppRole.admin if is_first else AppRole.employee

    user_id = str(uuid.uuid4())
    new_profile = Profile(
        id=user_id,
        email=payload.email,
        full_name=payload.full_name,
        password_hash=hash_password(payload.password),
        is_active=True
    )
    db.add(new_profile)
    db.add(UserRole(id=str(uuid.uuid4()), user_id=user_id, role=user_role))
    await db.commit()
    await db.refresh(new_profile)
    new_profile.roles = [UserRole(id="", user_id=user_id, role=user_role)]

    return await _issue_token_pair(db, new_profile, [user_role.value])


def _mfa_pending_token(user_id: str) -> str:
    payload = {"sub": user_id, "type": "mfa_pending", "exp": datetime.utcnow() + timedelta(minutes=5)}
    return _jwt.encode(payload, _cfg.JWT_SECRET, algorithm=_cfg.JWT_ALGORITHM)


def _decode_mfa_pending(token: str) -> str | None:
    try:
        p = _jwt.decode(token, _cfg.JWT_SECRET, algorithms=[_cfg.JWT_ALGORITHM])
        return p["sub"] if p.get("type") == "mfa_pending" else None
    except Exception:
        return None


@router.post("/login")
async def login(payload: LoginRequest, request: Request, db: AsyncSession = Depends(get_db)):
    ip = _client_ip(request)
    email_key = payload.email.lower()
    if await _attempts_blocked(db, email_key, ip, "login"):
        raise HTTPException(status_code=429, detail="Too many failed attempts. Try again later.")

    stmt = select(Profile).where(Profile.email == payload.email).options(selectinload(Profile.roles))
    res = await db.execute(stmt)
    user = res.scalar_one_or_none()

    if not user or not verify_password(payload.password, user.password_hash):
        await _record_attempt(db, email_key, ip, "login", success=False)
        asyncio.ensure_future(log_audit_action(
            action="LOGIN_FAILED", entity_type="auth",
            after_data={"email": payload.email, "reason": "invalid_credentials"}
        ))
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password"
        )

    if not user.is_active:
        asyncio.ensure_future(log_audit_action(
            action="LOGIN_FAILED", entity_type="auth", entity_id=user.id,
            after_data={"email": payload.email, "reason": "account_inactive"}
        ))
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Account is inactive")

    await _record_attempt(db, email_key, ip, "login", success=True)
    roles = [r.role.value for r in user.roles]

    # MFA enabled → require TOTP verification before issuing tokens
    if user.mfa_enabled and user.mfa_secret:
        asyncio.ensure_future(log_audit_action(
            action="LOGIN_MFA_PENDING", entity_type="auth", entity_id=user.id,
            after_data={"email": user.email}, actor_id=user.id
        ))
        return {"mfa_required": True, "mfa_token": _mfa_pending_token(user.id)}

    asyncio.ensure_future(log_audit_action(
        action="LOGIN_SUCCESS", entity_type="auth", entity_id=user.id,
        after_data={"email": user.email, "roles": roles}, actor_id=user.id
    ))
    return await _issue_token_pair(db, user, roles)


@router.post("/mfa/setup")
async def mfa_setup(current_user: Profile = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    """Generate (or return existing) TOTP secret + QR code for authenticator apps."""
    if current_user.mfa_enabled:
        raise HTTPException(status_code=400, detail="MFA is already enabled")
    if not current_user.mfa_secret:
        current_user.mfa_secret = pyotp.random_base32()
        await db.commit()
    uri = pyotp.totp.TOTP(current_user.mfa_secret).provisioning_uri(
        name=current_user.email, issuer_name="SGS"
    )
    # QR as base64 PNG
    img = qrcode.make(uri)
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    qr_b64 = base64.b64encode(buf.getvalue()).decode()
    return {
        "secret": current_user.mfa_secret,
        "otpauth_uri": uri,
        "qr_code": f"data:image/png;base64,{qr_b64}",
    }


@router.post("/mfa/enable")
async def mfa_enable(payload: MfaCodeRequest, current_user: Profile = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    if not current_user.mfa_secret:
        raise HTTPException(status_code=400, detail="Run MFA setup first")
    if not pyotp.TOTP(current_user.mfa_secret).verify(payload.code, valid_window=1):
        raise HTTPException(status_code=400, detail="Invalid verification code")
    current_user.mfa_enabled = True
    await db.commit()
    asyncio.ensure_future(log_audit_action(
        action="MFA_ENABLED", entity_type="auth", entity_id=current_user.id, actor_id=current_user.id
    ))
    return {"message": "MFA enabled"}


@router.post("/mfa/disable")
async def mfa_disable(payload: MfaCodeRequest, current_user: Profile = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    if not current_user.mfa_enabled or not current_user.mfa_secret:
        raise HTTPException(status_code=400, detail="MFA is not enabled")
    if not pyotp.TOTP(current_user.mfa_secret).verify(payload.code, valid_window=1):
        raise HTTPException(status_code=400, detail="Invalid verification code")
    current_user.mfa_enabled = False
    current_user.mfa_secret = None
    # Revoke all refresh sessions for safety
    from app.models.refresh_token import RefreshToken as _RT
    stmt = select(_RT).where(_RT.user_id == current_user.id, _RT.revoked == False)
    for t in (await db.execute(stmt)).scalars().all():
        t.revoked = True
    await db.commit()
    return {"message": "MFA disabled"}


@router.post("/mfa/verify")
async def mfa_verify(payload: MfaVerifyRequest, request: Request, db: AsyncSession = Depends(get_db)):
    """Second login step: verify TOTP and issue the token pair."""
    ip = _client_ip(request)
    user_id = _decode_mfa_pending(payload.mfa_token)
    if not user_id:
        raise HTTPException(status_code=401, detail="MFA session expired — log in again")
    stmt = select(Profile).where(Profile.id == user_id).options(selectinload(Profile.roles))
    user = (await db.execute(stmt)).scalar_one_or_none()
    if not user or not user.is_active or not user.mfa_enabled or not user.mfa_secret:
        raise HTTPException(status_code=401, detail="MFA verification failed")
    if await _attempts_blocked(db, user.email.lower(), ip, "mfa"):
        raise HTTPException(status_code=429, detail="Too many MFA attempts. Log in again.")
    if not pyotp.TOTP(user.mfa_secret).verify(payload.code, valid_window=1):
        await _record_attempt(db, user.email, ip, "mfa", success=False)
        asyncio.ensure_future(log_audit_action(
            action="LOGIN_MFA_FAILED", entity_type="auth", entity_id=user.id, actor_id=user.id
        ))
        raise HTTPException(status_code=401, detail="Invalid verification code")
    await _record_attempt(db, user.email, ip, "mfa", success=True)
    roles = [r.role.value for r in user.roles]
    asyncio.ensure_future(log_audit_action(
        action="LOGIN_SUCCESS", entity_type="auth", entity_id=user.id,
        after_data={"email": user.email, "roles": roles, "mfa": True}, actor_id=user.id
    ))
    return await _issue_token_pair(db, user, roles)


@router.post("/refresh", response_model=Token)
async def refresh(payload: RefreshRequest, db: AsyncSession = Depends(get_db)):
    """Rotate refresh token: old jti is revoked, a new pair is issued.
    Presenting an already-revoked token revokes ALL of the user's sessions (reuse detection)."""
    data = decode_refresh_token(payload.refresh_token)
    if not data or "sub" not in data or "jti" not in data:
        raise HTTPException(status_code=401, detail="Invalid refresh token")

    jti = data["jti"]
    stmt = select(RefreshToken).where(RefreshToken.jti == jti)
    row = (await db.execute(stmt)).scalar_one_or_none()
    if not row:
        raise HTTPException(status_code=401, detail="Invalid refresh token")

    if row.revoked or row.expires_at < datetime.utcnow():
        # Reuse/theft detection: kill every session for this user
        stmt_all = select(RefreshToken).where(
            RefreshToken.user_id == row.user_id, RefreshToken.revoked == False
        )
        for t in (await db.execute(stmt_all)).scalars().all():
            t.revoked = True
        await db.commit()
        raise HTTPException(status_code=401, detail="Refresh token reuse detected — all sessions revoked")

    # Rotate
    stmt_user = select(Profile).where(Profile.id == row.user_id).options(selectinload(Profile.roles))
    user = (await db.execute(stmt_user)).scalar_one_or_none()
    if not user or not user.is_active:
        raise HTTPException(status_code=401, detail="Account unavailable")

    roles = [r.role.value for r in user.roles]
    new_refresh, new_jti = create_refresh_token(user.id)
    row.revoked = True
    row.replaced_by_jti = new_jti
    db.add(RefreshToken(
        id=str(uuid.uuid4()), user_id=user.id, jti=new_jti,
        expires_at=datetime.utcnow() + timedelta(days=30),
    ))
    await db.commit()
    return {
        "access_token": create_access_token(user_id=user.id, roles=roles),
        "token_type": "bearer",
        "refresh_token": new_refresh,
    }


@router.post("/logout")
async def logout(payload: RefreshRequest, current_user: Profile = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    """Revoke a refresh token on logout."""
    data = decode_refresh_token(payload.refresh_token)
    if data and data.get("sub") == current_user.id:
        stmt = select(RefreshToken).where(RefreshToken.jti == data["jti"], RefreshToken.user_id == current_user.id)
        row = (await db.execute(stmt)).scalar_one_or_none()
        if row:
            row.revoked = True
            await db.commit()
    return {"message": "Logged out"}


@router.get("/me", response_model=ProfileWithRoles)
async def get_me(current_user: Profile = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    manager_name = None
    if current_user.reporting_manager_id:
        stmt = select(Profile.full_name).where(Profile.id == current_user.reporting_manager_id)
        res = await db.execute(stmt)
        manager_name = res.scalar_one_or_none()

    collaborator_name = None
    if current_user.collaborating_employee_id:
        stmt_c = select(Profile.full_name).where(Profile.id == current_user.collaborating_employee_id)
        res_c = await db.execute(stmt_c)
        collaborator_name = res_c.scalar_one_or_none()

    roles = [r.role for r in current_user.roles]

    return ProfileWithRoles(
        id=current_user.id,
        email=current_user.email,
        full_name=current_user.full_name,
        employee_code=current_user.employee_code,
        department=current_user.department,
        team=current_user.team,
        role_title=current_user.role_title,
        reporting_manager_id=current_user.reporting_manager_id,
        collaborating_employee_id=current_user.collaborating_employee_id,
        is_active=current_user.is_active,
        created_at=current_user.created_at,
        updated_at=current_user.updated_at,
        roles=roles,
        manager_name=manager_name,
        collaborator_name=collaborator_name
    )
