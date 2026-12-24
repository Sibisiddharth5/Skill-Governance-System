import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.routers import auth, users, courses, assignments, evidence, credits, knowledge, notifications, reports, admin
from app.routers import departments, skill_catalog, pathways, bulk, org_chart, email_logs, competency, assets
from app.services.scheduler import start_scheduler

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("sgs")

from app.config import settings as _settings
if _settings.JWT_SECRET == "sgs-secret-key-change-in-production-1234567890":
    logger.warning("JWT_SECRET is using the insecure default — set JWT_SECRET env var before production!")


@asynccontextmanager
async def lifespan(app: FastAPI):
    start_scheduler()
    logger.info("Notification scheduler started")
    yield


app = FastAPI(
    title="Skill Governance System (SGS) API",
    description="Backend API for SGS built with FastAPI and MySQL",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS — restrict to configured frontend origins (comma-separated env var).
import os
_cors_origins = [o.strip() for o in os.getenv(
    "CORS_ORIGINS", "http://localhost:5173,http://localhost:5174,http://localhost:3000"
).split(",") if o.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=_cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(auth.router, prefix="/api")
app.include_router(users.router, prefix="/api")
app.include_router(courses.router, prefix="/api")
app.include_router(assignments.router, prefix="/api")
app.include_router(evidence.router, prefix="/api")
app.include_router(credits.router, prefix="/api")
app.include_router(knowledge.router, prefix="/api")
app.include_router(notifications.router, prefix="/api")
app.include_router(reports.router, prefix="/api")
app.include_router(admin.router, prefix="/api")
app.include_router(departments.router, prefix="/api")
app.include_router(skill_catalog.router, prefix="/api")
app.include_router(pathways.router, prefix="/api")
app.include_router(bulk.router, prefix="/api")
app.include_router(org_chart.router, prefix="/api")
app.include_router(email_logs.router, prefix="/api")
app.include_router(competency.router, prefix="/api")
app.include_router(assets.router, prefix="/api")

@app.get("/")
async def root():
    return {
        "status": "healthy",
        "service": "Skill Governance System API",
        "documentation": "/docs"
    }

@app.get("/api/health")
async def health():
    return {"status": "healthy"}
