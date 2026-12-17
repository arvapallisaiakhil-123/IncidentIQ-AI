from typing import Literal
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.ai.intelligence_engine import (
    build_post_mortem,
    compute_knowledge_evolution,
    compute_predictive_risk,
    generate_preventive_recommendations,
)
from app.db.database import get_db
from app.db.models import PreventiveRecommendationStatus
from app.repositories import incident_repo

router = APIRouter(prefix="/api/intelligence", tags=["intelligence"])


class PreventiveStatusUpdate(BaseModel):
    status: Literal["pending", "accepted", "completed", "rejected"]


@router.get("/risk")
def get_predictive_risk(db: Session = Depends(get_db)):
    return compute_predictive_risk(db)


@router.get("/preventive")
def get_preventive_recommendations(db: Session = Depends(get_db)):
    return generate_preventive_recommendations(db)


@router.post("/preventive/{rec_id}/status")
def update_preventive_status(
    rec_id: str, payload: PreventiveStatusUpdate, db: Session = Depends(get_db)
):
    row = db.query(PreventiveRecommendationStatus).filter(PreventiveRecommendationStatus.id == rec_id).first()
    if not row:
        row = PreventiveRecommendationStatus(id=rec_id, status=payload.status)
        db.add(row)
    else:
        row.status = payload.status
    db.commit()
    return {"id": rec_id, "status": payload.status}


@router.get("/evolution")
def get_knowledge_evolution(db: Session = Depends(get_db)):
    return compute_knowledge_evolution(db)


@router.post("/postmortem/{incident_id}")
def generate_postmortem(incident_id: str, db: Session = Depends(get_db)):
    inc = incident_repo.get_incident(db, incident_id)
    if not inc:
        raise HTTPException(status_code=404, detail="Incident not found")
    return build_post_mortem(db, inc)
