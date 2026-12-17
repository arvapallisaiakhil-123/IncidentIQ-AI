import json
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.ai.llm_provider import LLMProviderManager
from app.ai.orchestrator import run_investigation, to_result
from app.db.database import get_db
from app.db.models import IncidentTimelineEvent, Investigation, InvestigationFeedback
from app.repositories import incident_repo
from app.schemas.investigation import (
    FollowUpRequest,
    FollowUpResponse,
    InvestigationFeedbackRequest,
    InvestigationResult,
    InvestigationStartRequest,
    ProviderTestRequest,
)

router = APIRouter(prefix="/api", tags=["investigations"])


@router.post("/investigations/start", response_model=InvestigationResult)
async def start_investigation(
    payload: InvestigationStartRequest, db: Session = Depends(get_db)
) -> InvestigationResult:
    inc = incident_repo.get_incident(db, payload.incident_id)
    if not inc:
        raise HTTPException(status_code=404, detail="Incident not found")
    return await run_investigation(
        db, inc, provider=payload.provider, model=payload.model, use_memory=payload.use_memory
    )


@router.get("/investigations/incident/{incident_id}", response_model=list[InvestigationResult])
def list_incident_investigations(
    incident_id: str, db: Session = Depends(get_db)
) -> list[InvestigationResult]:
    rows = (
        db.query(Investigation)
        .filter(Investigation.incident_id == incident_id)
        .order_by(Investigation.created_at.desc())
        .all()
    )
    return [to_result(r) for r in rows]


@router.post("/investigations/{investigation_id}/cancel", response_model=InvestigationResult)
def cancel_investigation(investigation_id: str, db: Session = Depends(get_db)) -> InvestigationResult:
    inv = db.query(Investigation).filter(Investigation.id == investigation_id).first()
    if not inv:
        raise HTTPException(status_code=404, detail="Investigation not found")
    inv.status = "Cancelled"
    db.commit()
    db.refresh(inv)
    return to_result(inv)


@router.post("/investigations/{investigation_id}/feedback")
def submit_feedback(
    investigation_id: str, payload: InvestigationFeedbackRequest, db: Session = Depends(get_db)
) -> dict[str, str]:
    inv = db.query(Investigation).filter(Investigation.id == investigation_id).first()
    if not inv:
        raise HTTPException(status_code=404, detail="Investigation not found")

    fb = InvestigationFeedback(
        investigation_id=investigation_id,
        hypothesis_title=payload.hypothesis_title,
        decision=payload.decision,
        notes=payload.notes,
    )
    db.add(fb)
    db.add(
        IncidentTimelineEvent(
            incident_id=inv.incident_id,
            event_type=f"Engineer Feedback ({payload.decision})",
            description=payload.notes or f"Hypothesis '{payload.hypothesis_title}' marked {payload.decision}.",
            actor="Engineer",
        )
    )
    db.commit()
    return {"status": "recorded", "decision": payload.decision}


@router.post("/investigations/{investigation_id}/followup", response_model=FollowUpResponse)
async def ask_followup(
    investigation_id: str, payload: FollowUpRequest, db: Session = Depends(get_db)
) -> FollowUpResponse:
    inv = db.query(Investigation).filter(Investigation.id == investigation_id).first()
    if not inv:
        raise HTTPException(status_code=404, detail="Investigation not found")

    evidence = json.loads(inv.extracted_evidence_json)
    hypotheses = json.loads(inv.hypotheses_json)
    missing = json.loads(inv.missing_info_json)
    q = payload.question.lower()

    grounded = [e.get("excerpt", "") for e in evidence[:3]]
    if "missing" in q:
        answer = f"Missing information: {', '.join(missing) if missing else 'None identified.'}"
    elif "why" in q or "root cause" in q:
        top = hypotheses[0] if hypotheses else {}
        answer = top.get("explanation", inv.summary)
    elif "first" in q or "investigate" in q:
        diags = json.loads(inv.diagnostic_recommendations_json)
        answer = diags[0]["action"] if diags else "Review the extracted log evidence."
    else:
        answer = f"Investigation {inv.id} summary: {inv.summary} (Severity: {inv.severity_recommendation})."

    return FollowUpResponse(
        investigation_id=inv.id,
        answer=answer,
        grounded_evidence=grounded,
    )


@router.post("/providers/test")
async def test_provider(payload: ProviderTestRequest) -> dict[str, str | bool]:
    mgr = LLMProviderManager()
    return await mgr.test_connectivity(payload.provider, payload.model)


@router.get("/providers/diagnostics")
async def get_provider_diagnostics() -> list[dict]:
    import asyncio
    from scripts.test_providers import diagnose_cloud, diagnose_ollama

    return list(
        await asyncio.gather(
            diagnose_ollama(),
            diagnose_cloud("gemini", "GEMINI_API_KEY"),
            diagnose_cloud("groq", "GROQ_API_KEY"),
        )
    )
