import math
from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile, status
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.security import redact_secrets, validate_upload_file
from app.db.database import get_db
from app.repositories import incident_repo
from app.schemas.incident import (
    DashboardStats,
    IncidentCreate,
    IncidentRead,
    IncidentResolveRequest,
    IncidentUpdate,
    PaginatedIncidents,
    ServiceNodeRead,
    TimelineEventCreate,
    TimelineEventRead,
)
from app.services import incident_service

router = APIRouter(prefix="/api", tags=["incidents"])


@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(db: Session = Depends(get_db)) -> DashboardStats:
    return incident_service.compute_dashboard_stats(db)


@router.get("/services", response_model=list[ServiceNodeRead])
def get_services(db: Session = Depends(get_db)) -> list[ServiceNodeRead]:
    nodes = incident_repo.list_services(db)
    active_counts = incident_repo.get_active_counts_by_service(db)
    result: list[ServiceNodeRead] = []
    for node in nodes:
        count = active_counts.get(node.name, 0)
        computed_status = node.status
        if count > 0:
            computed_status = "critical" if count >= 2 else "warning"
        result.append(
            ServiceNodeRead(
                id=node.id,
                name=node.name,
                tier=node.tier,
                status=computed_status,
                depends_on=node.depends_on,
                description=node.description,
                is_simulated=node.is_simulated,
                active_incident_count=count,
            )
        )
    return result


@router.get("/incidents", response_model=PaginatedIncidents)
def list_incidents(
    search: str | None = Query(default=None),
    severity: str | None = Query(default=None),
    status_filter: str | None = Query(default=None, alias="status"),
    service: str | None = Query(default=None),
    include_archived: bool = Query(default=False),
    sort_by: str = Query(default="detected_at"),
    sort_dir: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=15, ge=1, le=100),
    db: Session = Depends(get_db),
) -> PaginatedIncidents:
    items, total = incident_repo.list_incidents(
        db=db,
        search=search,
        severity=severity,
        status=status_filter,
        service=service,
        include_archived=include_archived,
        sort_by=sort_by,
        sort_dir=sort_dir,
        page=page,
        page_size=page_size,
    )
    total_pages = max(1, math.ceil(total / page_size))
    return PaginatedIncidents(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


@router.post("/incidents", response_model=IncidentRead, status_code=status.HTTP_201_CREATED)
def create_incident(payload: IncidentCreate, db: Session = Depends(get_db)) -> IncidentRead:
    return incident_service.create_incident(db, payload)


@router.post("/incidents/upload-log")
async def upload_log_file(file: UploadFile = File(...)) -> dict[str, str | int]:
    content = await file.read()
    try:
        validate_upload_file(file.filename or "log.txt", len(content), settings.max_upload_bytes)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    text = content.decode("utf-8", errors="replace")
    redacted = redact_secrets(text) or ""
    return {
        "filename": file.filename or "log.txt",
        "size_bytes": len(content),
        "content": redacted,
    }


@router.get("/incidents/{incident_id}", response_model=IncidentRead)
def get_incident(incident_id: str, db: Session = Depends(get_db)) -> IncidentRead:
    inc = incident_repo.get_incident(db, incident_id)
    if not inc:
        raise HTTPException(status_code=404, detail="Incident not found")
    return inc


@router.patch("/incidents/{incident_id}", response_model=IncidentRead)
def update_incident(
    incident_id: str, payload: IncidentUpdate, db: Session = Depends(get_db)
) -> IncidentRead:
    inc = incident_repo.get_incident(db, incident_id)
    if not inc:
        raise HTTPException(status_code=404, detail="Incident not found")
    return incident_service.update_incident(db, inc, payload)


@router.post("/incidents/{incident_id}/resolve", response_model=IncidentRead)
def resolve_incident(
    incident_id: str, payload: IncidentResolveRequest, db: Session = Depends(get_db)
) -> IncidentRead:
    inc = incident_repo.get_incident(db, incident_id)
    if not inc:
        raise HTTPException(status_code=404, detail="Incident not found")
    return incident_service.resolve_incident(db, inc, payload)


@router.post("/incidents/{incident_id}/reopen", response_model=IncidentRead)
def reopen_incident(incident_id: str, db: Session = Depends(get_db)) -> IncidentRead:
    inc = incident_repo.get_incident(db, incident_id)
    if not inc:
        raise HTTPException(status_code=404, detail="Incident not found")
    return incident_service.reopen_incident(db, inc)


@router.post("/incidents/{incident_id}/archive", response_model=IncidentRead)
def archive_incident(incident_id: str, db: Session = Depends(get_db)) -> IncidentRead:
    inc = incident_repo.get_incident(db, incident_id)
    if not inc:
        raise HTTPException(status_code=404, detail="Incident not found")
    return incident_service.archive_incident(db, inc)


@router.post("/incidents/{incident_id}/timeline", response_model=TimelineEventRead)
def add_timeline_event(
    incident_id: str, payload: TimelineEventCreate, db: Session = Depends(get_db)
) -> TimelineEventRead:
    inc = incident_repo.get_incident(db, incident_id)
    if not inc:
        raise HTTPException(status_code=404, detail="Incident not found")
    return incident_repo.add_timeline_event(
        db=db,
        incident_id=incident_id,
        event_type=payload.event_type,
        description=payload.description,
        actor=payload.actor,
        is_failed_attempt=payload.is_failed_attempt,
    )
