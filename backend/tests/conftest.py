import os
import sys
import uuid
from datetime import datetime

import pytest
import pytest_asyncio
from httpx import ASGITransport, AsyncClient
from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker, AsyncSession
from sqlalchemy.pool import StaticPool

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

os.environ.setdefault("JWT_ALLOW_INSECURE", "1")
os.environ.setdefault("JWT_SECRET", "test-secret-key-that-is-at-least-32-chars-long!!")

from app.database import Base, get_db
from app.main import app
from app.models.user import Profile, UserRole, AppRole
from app.auth.jwt import hash_password


@pytest_asyncio.fixture
async def engine():
    eng = create_async_engine(
        "sqlite+aiosqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    async with eng.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    yield eng
    await eng.dispose()


@pytest_asyncio.fixture
async def db(engine):
    Session = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)
    async with Session() as session:
        yield session


@pytest_asyncio.fixture
async def client(engine):
    Session = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

    async def override_get_db():
        async with Session() as session:
            yield session

    app.dependency_overrides[get_db] = override_get_db
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as c:
        yield c
    app.dependency_overrides.clear()


async def make_user(db, email, role="employee", password="Test@1234", active=True):
    p = Profile(
        id=str(uuid.uuid4()),
        email=email,
        full_name=email.split("@")[0],
        password_hash=hash_password(password),
        employee_code=f"EMP-{uuid.uuid4().hex[:6].upper()}",
        is_active=active,
        created_at=datetime.utcnow(),
        updated_at=datetime.utcnow(),
    )
    db.add(p)
    await db.flush()
    db.add(UserRole(id=str(uuid.uuid4()), user_id=p.id, role=AppRole(role)))
    await db.commit()
    return p


async def login(client, email, password="Test@1234"):
    r = await client.post("/api/auth/login", json={"email": email, "password": password})
    assert r.status_code == 200, r.text
    return r.json()
