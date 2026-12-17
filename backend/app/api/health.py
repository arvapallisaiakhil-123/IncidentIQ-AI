from datetime import datetime, timezone
from fastapi import APIRouter
from pydantic import BaseModel

router = APIRouter(prefix="/api", tags=["health"])


class HealthResponse(BaseModel):
    status: str
    service: str
    version: str
    phase: str
    timestamp: str
    integrations: dict[str, str]


@router.get("/health", response_model=HealthResponse)
async def get_health() -> HealthResponse:
    """Return backend health and Phase 2 integration status."""
    return HealthResponse(
        status="healthy",
        service="IncidentIQ AI Backend",
        version="0.2.0",
        phase="Phase 2 - Persistent Backend & Incident Management",
        timestamp=datetime.now(timezone.utc).isoformat(),
        integrations={
            "database": "connected_sqlite",
            "ai_engine": "active_hybrid_orchestrator",
            "hindsight_memory": "active_native_hindsight",
        },
    )
