from contextlib import asynccontextmanager
from pathlib import Path
from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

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
