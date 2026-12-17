import uuid
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.ai.orchestrator import run_investigation
from app.db.database import get_db
from app.db.models import BenchmarkRun
from app.db.seed import SCENARIO_TEMPLATES
from app.repositories import incident_repo
from app.schemas.incident import IncidentCreate
from app.services import incident_service

router = APIRouter(prefix="/api/simulation", tags=["simulation"])


class TriggerSimulationRequest(BaseModel):
    scenario_index: int = 0
    environment: str = "staging"


class ABCompareRequest(BaseModel):
    incident_id: str
    provider: str = "ollama"
    model: str | None = None


@router.get("/scenarios")
def list_scenarios():
    return [
        {
            "index": idx,
            "title": tpl[0],
            "affected_service": tpl[1],
            "severity": tpl[2],
            "error_message": tpl[3],
            "sample_log": tpl[4],
            "tags": tpl[8],
        }
        for idx, tpl in enumerate(SCENARIO_TEMPLATES)
    ]


@router.post("/trigger")
def trigger_simulation(payload: TriggerSimulationRequest, db: Session = Depends(get_db)):
    if payload.scenario_index < 0 or payload.scenario_index >= len(SCENARIO_TEMPLATES):
        raise HTTPException(status_code=400, detail="Invalid scenario_index")
    tpl = SCENARIO_TEMPLATES[payload.scenario_index]
    title, service, severity, err_msg, log_line, *_ = tpl
    inc = incident_service.create_incident(
        db,
        IncidentCreate(
            title=f"[Simulated] {title}",
            description=f"Isolated simulation of {title.lower()} on {service}.",
            affected_service=service,
            environment=payload.environment,
            severity=severity,
            error_message=err_msg,
            logs=f"SIMULATED_TELEMETRY ERROR [{service}] {log_line}",
            tags="simulation,synthetic",
            is_synthetic=True,
        ),
    )
    return inc


@router.post("/ab-compare")
async def run_ab_comparison(payload: ABCompareRequest, db: Session = Depends(get_db)):
    inc = incident_repo.get_incident(db, payload.incident_id)
    if not inc:
        raise HTTPException(status_code=404, detail="Incident not found")

    mode_a = await run_investigation(
        db, inc, provider=payload.provider, model=payload.model, use_memory=False
    )
    mode_b = await run_investigation(
        db, inc, provider=payload.provider, model=payload.model, use_memory=True
    )

    run_id = f"BENCH-{uuid.uuid4().hex[:8].upper()}"
    record = BenchmarkRun(
        id=run_id,
        incident_id=inc.id,
        provider=mode_b.provider,
        model=mode_b.model,
        mode_a_duration_ms=mode_a.duration_ms,
        mode_b_duration_ms=mode_b.duration_ms,
        mode_a_summary=mode_a.summary,
        mode_b_summary=mode_b.summary,
        recalled_count=len(mode_b.recalled_memories),
    )
    db.add(record)
    db.commit()

    return {
        "benchmark_id": run_id,
        "incident_id": inc.id,
        "mode_a_without_memory": mode_a.model_dump(),
        "mode_b_with_memory": mode_b.model_dump(),
    }


@router.get("/benchmarks")
def list_benchmarks(db: Session = Depends(get_db)):
    rows = db.query(BenchmarkRun).order_by(BenchmarkRun.created_at.desc()).limit(20).all()
    return [
        {
            "id": r.id,
            "incident_id": r.incident_id,
            "provider": r.provider,
            "model": r.model,
            "mode_a_duration_ms": r.mode_a_duration_ms,
            "mode_b_duration_ms": r.mode_b_duration_ms,
            "mode_a_summary": r.mode_a_summary,
            "mode_b_summary": r.mode_b_summary,
            "recalled_count": r.recalled_count,
            "created_at": r.created_at.isoformat(),
        }
        for r in rows
    ]
