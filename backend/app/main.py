import os
import time
from collections import defaultdict
from contextlib import asynccontextmanager
from pathlib import Path
from dotenv import load_dotenv
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

_BACKEND_DIR = Path(__file__).resolve().parent.parent
load_dotenv(_BACKEND_DIR / ".env")
load_dotenv(_BACKEND_DIR.parent / ".env")

from app.api.health import router as health_router
from app.api.incidents import router as incidents_router
from app.api.investigations import router as investigations_router
from app.api.memory import router as memory_router
from app.api.intelligence import router as intelligence_router
from app.api.simulation import router as simulation_router
from app.core.config import settings
from app.db.database import Base, SessionLocal, engine
from app.db.seed import seed_database


@asynccontextmanager
async def lifespan(_app: FastAPI):
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_database(db)
    finally:
        db.close()
    yield


app = FastAPI(
    title=settings.app_name,
    description="Every Incident Becomes Intelligence — Self-improving AI Incident Response Agent",
    version="0.2.0",
    lifespan=lifespan,
)

cors_origins = [o.strip() for o in settings.cors_origins.split(",") if o.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

_RATE_BUCKETS: dict[str, list[float]] = defaultdict(list)


@app.middleware("http")
async def production_security_middleware(request: Request, call_next):
    # 1. Production Bearer token check on mutating API routes when configured
    prod_token = os.getenv("PRODUCTION_API_TOKEN", "").strip()
    if (
        os.getenv("APP_ENV", "development").lower() == "production"
        and prod_token
        and request.url.path.startswith("/api/")
        and request.method in ("POST", "PATCH", "DELETE")
    ):
        auth = request.headers.get("Authorization", "")
        if auth != f"Bearer {prod_token}":
            return JSONResponse(status_code=401, content={"detail": "Unauthorized"})

    # 2. Sliding-window rate limit on expensive AI/memory endpoints
    if request.method == "POST" and request.url.path in (
        "/api/investigations/start",
        "/api/memory/reflect",
        "/api/simulation/ab-compare",
    ):
        limit = int(os.getenv("RATE_LIMIT_PER_MINUTE", "20"))
        client_ip = request.client.host if request.client else "unknown"
        now = time.time()
        bucket = [t for t in _RATE_BUCKETS[client_ip] if now - t < 60.0]
        if len(bucket) >= limit:
            return JSONResponse(status_code=429, content={"detail": "Rate limit exceeded"})
        bucket.append(now)
        _RATE_BUCKETS[client_ip] = bucket

    return await call_next(request)

app.include_router(health_router)
app.include_router(incidents_router)
app.include_router(investigations_router)
app.include_router(memory_router)
app.include_router(intelligence_router)
app.include_router(simulation_router)


@app.get("/")
async def root() -> dict[str, str]:
    return {
        "name": settings.app_name,
        "tagline": "Every Incident Becomes Intelligence.",
        "phase": "Phase 2 - Persistent Backend & Incident Management",
        "docs": "/docs",
        "health": "/api/health",
    }
