import importlib
import os
import sys
import uuid
from datetime import datetime, timedelta

import pytest
import pytest_asyncio
from sqlalchemy import select

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.models.user import Profile, UserRole, AppRole
from app.models.refresh_token import RefreshToken
from app.auth.jwt import create_access_token, create_refresh_token, hash_password
from tests.conftest import make_user, login

pytestmark = pytest.mark.asyncio


# ---------- F1: JWT_SECRET validation ----------

def test_f1_missing_secret_refused(monkeypatch):
    import app.config as cfg
    monkeypatch.delenv("JWT_ALLOW_INSECURE", raising=False)
    monkeypatch.setattr(cfg.settings, "JWT_SECRET", "")
    with pytest.raises(RuntimeError):
        cfg._validate_jwt_secret()


def test_f1_default_secret_refused(monkeypatch):
    import app.config as cfg
    monkeypatch.delenv("JWT_ALLOW_INSECURE", raising=False)
    monkeypatch.setattr(cfg.settings, "JWT_SECRET", cfg._INSECURE_JWT_SECRET)
    with pytest.raises(RuntimeError):
        cfg._validate_jwt_secret()


def test_f1_short_secret_refused(monkeypatch):
    import app.config as cfg
    monkeypatch.delenv("JWT_ALLOW_INSECURE", raising=False)
    monkeypatch.setattr(cfg.settings, "JWT_SECRET", "short")
    with pytest.raises(RuntimeError):
        cfg._validate_jwt_secret()


def test_f1_strong_secret_accepted(monkeypatch):
    import app.config as cfg
    monkeypatch.delenv("JWT_ALLOW_INSECURE", raising=False)
    monkeypatch.setattr(cfg.settings, "JWT_SECRET", "x" * 48)
    cfg._validate_jwt_secret()  # must not raise


# ---------- F2: privilege escalation via PATCH /api/users/{id} ----------

async def test_f2_employee_cannot_change_own_role(client, db):
    emp = await make_user(db, "emp1@test.com", role="employee")
    token = (await login(client, "emp1@test.com"))["access_token"]
    h = {"Authorization": f"Bearer {token}"}

    r = await client.patch(f"/api/users/{emp.id}", headers=h,
                           json={"role": "admin", "is_active": True})
    assert r.status_code in (200, 400, 403)

    # role must NOT have become admin
    roles = (await db.execute(select(UserRole).where(UserRole.user_id == emp.id))).scalars().all()
    assert all(r.role != AppRole.admin for r in roles), "employee escalated to admin!"


async def test_f2_employee_cannot_deactivate_self(client, db):
    emp = await make_user(db, "emp2@test.com", role="employee")
    token = (await login(client, "emp2@test.com"))["access_token"]
    h = {"Authorization": f"Bearer {token}"}
    r = await client.patch(f"/api/users/{emp.id}", headers=h, json={"is_active": False})
    assert r.status_code == 400


async def test_f2_employee_cannot_update_other_user(client, db):
    emp = await make_user(db, "emp3@test.com", role="employee")
    other = await make_user(db, "other@test.com", role="employee")
    token = (await login(client, "emp3@test.com"))["access_token"]
    h = {"Authorization": f"Bearer {token}"}
    r = await client.patch(f"/api/users/{other.id}", headers=h, json={"full_name": "Hacked"})
    assert r.status_code == 403


async def test_f2_admin_can_change_role(client, db):
    admin = await make_user(db, "admin@test.com", role="admin")
    emp = await make_user(db, "emp4@test.com", role="employee")
    token = (await login(client, "admin@test.com"))["access_token"]
    h = {"Authorization": f"Bearer {token}"}
    r = await client.patch(f"/api/users/{emp.id}", headers=h, json={"role": "admin"})
    assert r.status_code == 200
    roles = (await db.execute(select(UserRole).where(UserRole.user_id == emp.id))).scalars().all()
    assert any(r.role == AppRole.admin for r in roles)


# ---------- F5: refresh token revocation / reuse ----------

async def test_f5_revoked_refresh_rejected(client, db):
    emp = await make_user(db, "emp5@test.com", role="employee")
    login_data = await login(client, "emp5@test.com")
    rt = login_data["refresh_token"]

    # revoke the token directly in DB
    row = (await db.execute(select(RefreshToken).where(RefreshToken.jti == __import__("app.auth.jwt", fromlist=["decode_refresh_token"]).decode_refresh_token(rt)["jti"]))).scalar_one()
    row.revoked = True
    await db.commit()

    r = await client.post("/api/auth/refresh", json={"refresh_token": rt})
    assert r.status_code == 401


async def test_f5_mfa_pending_token_not_accepted_as_access(client, db):
    emp = await make_user(db, "emp6@test.com", role="employee")
    pending = create_access_token(emp.id, ["employee"], expires_delta=timedelta(minutes=5))
    # forge type=mfa_pending
    import jwt as jose_jwt
    tok = jose_jwt.encode({"sub": emp.id, "type": "mfa_pending", "exp": datetime.utcnow() + timedelta(minutes=5)},
                          __import__("app.config", fromlist=["settings"]).settings.JWT_SECRET,
                          algorithm="HS256")
    r = await client.get("/api/auth/me", headers={"Authorization": f"Bearer {tok}"})
    assert r.status_code == 401


# ---------- F6: MFA enforcement at login ----------

async def test_f6_mfa_enabled_requires_second_step(client, db):
    import pyotp
    emp = await make_user(db, "emp7@test.com", role="employee")
    secret = pyotp.random_base32()
    emp.mfa_secret = secret
    emp.mfa_enabled = True
    await db.commit()

    r = await client.post("/api/auth/login", json={"email": "emp7@test.com", "password": "Test@1234"})
    assert r.status_code == 200
    data = r.json()
    assert data.get("mfa_required") is True
    assert "access_token" not in data


# ---------- F8: export formula-injection sanitisation ----------

def test_f8_export_cells_neutralise_formulas():
    from app.routers.reports import _safe_export_cell
    assert _safe_export_cell("=cmd|'/c calc'!A1") == "'=cmd|'/c calc'!A1"
    assert _safe_export_cell("+1+1") == "'+1+1"
    assert _safe_export_cell("@SUM(1)") == "'@SUM(1)"
    assert _safe_export_cell("normal text") == "normal text"
    assert _safe_export_cell(None) == ""
    assert _safe_export_cell(42) == "42"


# ---------- F3: persistent login/MFA rate limiting ----------

async def test_f3_login_lockout_after_threshold(client, db, monkeypatch):
    import app.config as cfg
    monkeypatch.setattr(cfg.settings, "LOGIN_MAX_FAILS_PER_EMAIL", 3)
    monkeypatch.setattr(cfg.settings, "LOGIN_MAX_FAILS_PER_IP", 100)
    await make_user(db, "lock@test.com", role="employee")
    for _ in range(3):
        r = await client.post("/api/auth/login", json={"email": "lock@test.com", "password": "wrong"})
        assert r.status_code == 401
    r = await client.post("/api/auth/login", json={"email": "lock@test.com", "password": "wrong"})
    assert r.status_code == 429
    # even correct password is blocked while locked
    r = await client.post("/api/auth/login", json={"email": "lock@test.com", "password": "Test@1234"})
    assert r.status_code == 429


async def test_f3_ip_limit_blocks_regardless_of_email(client, db, monkeypatch):
    import app.config as cfg
    monkeypatch.setattr(cfg.settings, "LOGIN_MAX_FAILS_PER_EMAIL", 100)
    monkeypatch.setattr(cfg.settings, "LOGIN_MAX_FAILS_PER_IP", 3)
    for i in range(3):
        await client.post("/api/auth/login", json={"email": f"u{i}@test.com", "password": "wrong"})
    r = await client.post("/api/auth/login", json={"email": "new@test.com", "password": "wrong"})
    assert r.status_code == 429


async def test_f3_successful_login_records_and_unlocks(client, db, monkeypatch):
    import app.config as cfg
    monkeypatch.setattr(cfg.settings, "LOGIN_MAX_FAILS_PER_EMAIL", 2)
    monkeypatch.setattr(cfg.settings, "LOGIN_MAX_FAILS_PER_IP", 100)
    await make_user(db, "ok@test.com", role="employee")
    await client.post("/api/auth/login", json={"email": "ok@test.com", "password": "wrong"})
    r = await client.post("/api/auth/login", json={"email": "ok@test.com", "password": "Test@1234"})
    assert r.status_code == 200
    # success doesn't count toward failures — next bad attempt still allowed once
    r = await client.post("/api/auth/login", json={"email": "ok@test.com", "password": "wrong"})
    assert r.status_code == 401


async def test_f3_mfa_attempts_rate_limited(client, db, monkeypatch):
    import pyotp
    import app.config as cfg
    from app.routers.auth import _mfa_pending_token
    monkeypatch.setattr(cfg.settings, "MFA_MAX_ATTEMPTS", 2)
    monkeypatch.setattr(cfg.settings, "LOGIN_MAX_FAILS_PER_EMAIL", 100)
    monkeypatch.setattr(cfg.settings, "LOGIN_MAX_FAILS_PER_IP", 100)
    emp = await make_user(db, "mfa@test.com", role="employee")
    emp.mfa_secret = pyotp.random_base32()
    emp.mfa_enabled = True
    await db.commit()
    mtok = _mfa_pending_token(emp.id)
    for _ in range(2):
        r = await client.post("/api/auth/mfa/verify", json={"mfa_token": mtok, "code": "000000"})
        assert r.status_code == 401
    r = await client.post("/api/auth/mfa/verify", json={"mfa_token": mtok, "code": "000000"})
    assert r.status_code == 429


# ---------- F4: server-side password policy ----------

def test_f4_short_password_rejected():
    from app.schemas.auth import SignupRequest
    with pytest.raises(Exception):
        SignupRequest(email="a@b.com", password="short1", full_name="A")


def test_f4_common_password_rejected():
    from app.schemas.auth import SignupRequest
    with pytest.raises(Exception):
        SignupRequest(email="a@b.com", password="password123", full_name="A")


def test_f4_email_name_in_password_rejected():
    from app.schemas.auth import SignupRequest
    with pytest.raises(Exception):
        SignupRequest(email="john@b.com", password="myjohnpass99", full_name="A")


def test_f4_strong_password_accepted():
    from app.schemas.auth import SignupRequest
    r = SignupRequest(email="a@b.com", password="Tr0ub4dor&3xK9", full_name="A")
    assert r.password == "Tr0ub4dor&3xK9"


# ---------- IDOR / role access ----------

async def _mk_evidence(db, owner, eid=None):
    import uuid as _u
    from app.models.evidence import Evidence
    ev = Evidence(id=eid or str(_u.uuid4()), user_id=owner.id,
                  file_path="nonexistent.pdf", file_name="cert.pdf")
    db.add(ev); await db.commit(); return ev


async def test_idor_evidence_file_other_user_denied(client, db):
    owner = await make_user(db, "owner@test.com", role="employee")
    attacker = await make_user(db, "atk@test.com", role="employee")
    ev = await _mk_evidence(db, owner)
    token = (await login(client, "atk@test.com"))["access_token"]
    r = await client.get(f"/api/evidence/{ev.id}/file",
                         headers={"Authorization": f"Bearer {token}"})
    assert r.status_code == 403


async def test_idor_evidence_file_owner_allowed_past_authz(client, db):
    owner = await make_user(db, "own2@test.com", role="employee")
    ev = await _mk_evidence(db, owner)
    token = (await login(client, "own2@test.com"))["access_token"]
    r = await client.get(f"/api/evidence/{ev.id}/file",
                         headers={"Authorization": f"Bearer {token}"})
    # passes authz, fails only on missing physical file
    assert r.status_code == 404


async def test_role_users_list_scoping(client, db):
    emp = await make_user(db, "empA@test.com", role="employee")
    await make_user(db, "empB@test.com", role="employee")
    token = (await login(client, "empA@test.com"))["access_token"]
    r = await client.get("/api/users", headers={"Authorization": f"Bearer {token}"})
    assert r.status_code == 200
    data = r.json()
    assert len(data) == 1 and data[0]["email"] == "empA@test.com"


async def test_role_admin_sees_all_users(client, db):
    await make_user(db, "adm@test.com", role="admin")
    await make_user(db, "u1@test.com", role="employee")
    await make_user(db, "u2@test.com", role="employee")
    token = (await login(client, "adm@test.com"))["access_token"]
    r = await client.get("/api/users", headers={"Authorization": f"Bearer {token}"})
    assert r.status_code == 200
    assert len(r.json()) == 3


async def test_role_employee_cannot_create_user(client, db):
    await make_user(db, "empC@test.com", role="employee")
    token = (await login(client, "empC@test.com"))["access_token"]
    r = await client.post("/api/users", headers={"Authorization": f"Bearer {token}"},
                          json={"email": "x@x.com", "full_name": "X", "password": "Tr0ub4dor&3xK9", "role": "admin"})
    assert r.status_code == 403


async def test_unauthenticated_rejected(client):
    r = await client.get("/api/users")
    assert r.status_code in (401, 403)


# ---------- PyJWT migration: token strictness ----------

def test_jwt_expired_token_rejected():
    from app.auth.jwt import create_access_token, decode_access_token
    tok = create_access_token("u1", ["employee"], expires_delta=timedelta(seconds=-10))
    assert decode_access_token(tok) is None


def test_jwt_tampered_token_rejected():
    from app.auth.jwt import create_access_token, decode_access_token
    tok = create_access_token("u1", ["employee"])
    tampered = tok[:-4] + ("AAAA" if not tok.endswith("AAAA") else "BBBB")
    assert decode_access_token(tampered) is None
    # wrong secret
    import jwt as pyjwt
    bad = pyjwt.encode({"sub": "u1", "type": "access", "exp": datetime.utcnow() + timedelta(minutes=5)},
                       "wrong-secret-wrong-secret-wrong-secret!!", algorithm="HS256")
    assert decode_access_token(bad) is None


def test_jwt_wrong_type_rejected():
    from app.auth.jwt import create_access_token, decode_access_token, decode_refresh_token
    access = create_access_token("u1", ["employee"])
    assert decode_refresh_token(access) is None  # access token is not a refresh token
    refresh, _ = __import__("app.auth.jwt", fromlist=["create_refresh_token"]).create_refresh_token("u1")
    assert decode_access_token(refresh) is None   # refresh token is not an access token


def test_jwt_missing_exp_rejected():
    import jwt as pyjwt
    from app.config import settings
    from app.auth.jwt import decode_access_token
    tok = pyjwt.encode({"sub": "u1", "type": "access"}, settings.JWT_SECRET, algorithm="HS256")
    assert decode_access_token(tok) is None


# ---------- IDOR/role: credits, bulk, exports ----------

async def test_idor_credits_create_admin_only(client, db):
    await make_user(db, "empD@test.com", role="employee")
    token = (await login(client, "empD@test.com"))["access_token"]
    r = await client.post("/api/credits", headers={"Authorization": f"Bearer {token}"},
                          json={"user_id": "x", "credits": 5, "txn_type": "award", "year": 2026})
    assert r.status_code == 403


async def test_idor_bulk_import_admin_only(client, db):
    await make_user(db, "empE@test.com", role="employee")
    token = (await login(client, "empE@test.com"))["access_token"]
    r = await client.post("/api/bulk/import-users", headers={"Authorization": f"Bearer {token}"},
                          files={"file": ("u.csv", b"email,full_name\na@b.com,A\n", "text/csv")})
    assert r.status_code == 403


async def test_idor_export_requires_auth(client):
    r = await client.get("/api/reports/export?type=credits&format=csv")
    assert r.status_code in (401, 403)


async def test_idor_export_employee_denied(client, db):
    emp = await make_user(db, "empF@test.com", role="employee")
    token = (await login(client, "empF@test.com"))["access_token"]
    r = await client.get("/api/reports/export?type=credits&format=csv",
                         headers={"Authorization": f"Bearer {token}"})
    assert r.status_code == 403


async def test_idor_export_admin_allowed(client, db):
    await make_user(db, "admE@test.com", role="admin")
    token = (await login(client, "admE@test.com"))["access_token"]
    r = await client.get("/api/reports/export?type=credits&format=csv",
                         headers={"Authorization": f"Bearer {token}"})
    assert r.status_code == 200
    assert "text/csv" in r.headers.get("content-type", "")


# ---------- Access tests: admin / assignments / targets / assets ----------

async def _emp(client, db, email):
    await make_user(db, email, role="employee")
    return {"Authorization": f"Bearer {(await login(client, email))['access_token']}"}


async def test_admin_targets_employee_denied(client, db):
    h = await _emp(client, db, "t1@t.com")
    assert (await client.get("/api/admin/targets", headers=h)).status_code == 403


async def test_admin_audit_employee_denied(client, db):
    h = await _emp(client, db, "t2@t.com")
    assert (await client.get("/api/admin/audit", headers=h)).status_code == 403


async def test_admin_targets_admin_allowed(client, db):
    await make_user(db, "admT@t.com", role="admin")
    h = {"Authorization": f"Bearer {(await login(client, 'admT@t.com'))['access_token']}"}
    assert (await client.get("/api/admin/targets", headers=h)).status_code == 200


async def test_assignment_create_employee_denied(client, db):
    h = await _emp(client, db, "t3@t.com")
    r = await client.post("/api/assignments", headers=h, json={"user_id": "x", "course_id": "y"})
    assert r.status_code == 403


async def test_asset_create_employee_denied(client, db):
    h = await _emp(client, db, "t4@t.com")
    r = await client.post("/api/assets", headers=h, json={"name": "X", "serial_number": "S1", "category_id": "c"})
    assert r.status_code == 403


async def test_asset_list_employee_scoped(client, db):
    h = await _emp(client, db, "t5@t.com")
    r = await client.get("/api/assets", headers=h)
    assert r.status_code == 200
    assert r.json() == []  # employee sees only own assets — none assigned
