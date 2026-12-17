from typing import Literal
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.ai.hindsight_service import HindsightMemoryManager
from app.db.database import get_db
from app.db.models import Incident
from app.repositories import incident_repo

router = APIRouter(prefix="/api/memory", tags=["memory"])


class RecallRequest(BaseModel):
    query: str = Field(..., min_length=2, max_length=1000)
    limit: int = Field(default=4, ge=1, le=10)


class ReflectRequest(BaseModel):
    query: str = Field(..., min_length=2, max_length=1000)
    mode: Literal["quick", "native"] = "quick"


@router.get("/health")
async def memory_health():
    mgr = HindsightMemoryManager()
    return await mgr.check_health()


@router.get("/overview")
async def memory_overview(db: Session = Depends(get_db)):
    mgr = HindsightMemoryManager()
    health = await mgr.check_health()
    graph = mgr.build_graph_from_verified(db)
    return {
        "health": health,
        "graph": graph,
    }


@router.post("/retain/{incident_id}")
def retain_incident(incident_id: str, db: Session = Depends(get_db)):
    inc = incident_repo.get_incident(db, incident_id)
    if not inc:
        raise HTTPException(status_code=404, detail="Incident not found")
    mgr = HindsightMemoryManager()
    return mgr.retain_verified_incident(inc)


@router.post("/recall")
def recall_memories(payload: RecallRequest):
    mgr = HindsightMemoryManager()
    return mgr.recall_similar(payload.query, limit=payload.limit)


@router.post("/reflect")
async def reflect_memories(payload: ReflectRequest):
    mgr = HindsightMemoryManager()
    if payload.mode == "native":
        return mgr.reflect_patterns(payload.query)
    return await mgr.quick_synthesis(payload.query)


@router.post("/seed-historical")
def seed_historical_memories(limit: int = 5, db: Session = Depends(get_db)):
    """Retain a controlled batch of verified synthetic incidents (excluding held-out cases)."""
    mgr = HindsightMemoryManager()
    verified = (
        db.query(Incident)
        .filter(
            Incident.is_synthetic.is_(True),
            Incident.status.in_(["Resolved", "Closed"]),
            Incident.verified_root_cause.isnot(None),
        )
        .order_by(Incident.id.asc())
        .limit(limit)
        .all()
    )
    retained = []
    for inc in verified:
        res = mgr.retain_verified_incident(inc)
        retained.append(res)
    return {"processed": len(retained), "results": retained}
