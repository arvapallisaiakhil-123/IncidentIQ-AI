from datetime import datetime
from sqlalchemy import asc, desc, func, or_
from sqlalchemy.orm import Session

from app.db.models import Incident, IncidentTimelineEvent, ServiceNode


def list_incidents(
    db: Session,
    search: str | None = None,
    severity: str | None = None,
    status: str | None = None,
    service: str | None = None,
    include_archived: bool = False,
    sort_by: str = "detected_at",
    sort_dir: str = "desc",
    page: int = 1,
    page_size: int = 15,
) -> tuple[list[Incident], int]:
    query = db.query(Incident)
    if not include_archived:
        query = query.filter(Incident.is_archived.is_(False))
    if search:
        like = f"%{search.strip()}%"
        query = query.filter(
            or_(
                Incident.id.ilike(like),
                Incident.title.ilike(like),
                Incident.description.ilike(like),
                Incident.affected_service.ilike(like),
                Incident.error_message.ilike(like),
            )
        )
    if severity:
        query = query.filter(Incident.severity == severity)
    if status:
        query = query.filter(Incident.status == status)
    if service:
        query = query.filter(Incident.affected_service == service)

    total = query.count()
    sort_col = getattr(Incident, sort_by, Incident.detected_at)
    order_fn = desc if sort_dir.lower() == "desc" else asc
    items = (
        query.order_by(order_fn(sort_col))
        .offset((page - 1) * page_size)
        .limit(page_size)
        .all()
    )
    return items, total


def get_incident(db: Session, incident_id: str) -> Incident | None:
    return db.query(Incident).filter(Incident.id == incident_id).first()


def add_timeline_event(
    db: Session,
    incident_id: str,
    event_type: str,
    description: str,
    actor: str = "Engineer",
    is_failed_attempt: bool = False,
) -> IncidentTimelineEvent:
    ev = IncidentTimelineEvent(
        incident_id=incident_id,
        event_type=event_type,
        description=description,
        actor=actor,
        is_failed_attempt=is_failed_attempt,
    )
    db.add(ev)
    db.commit()
    db.refresh(ev)
    return ev


def list_services(db: Session) -> list[ServiceNode]:
    return db.query(ServiceNode).order_by(ServiceNode.tier, ServiceNode.name).all()


def get_active_counts_by_service(db: Session) -> dict[str, int]:
    rows = (
        db.query(Incident.affected_service, func.count(Incident.id))
        .filter(
            Incident.is_archived.is_(False),
            Incident.status.notin_(["Resolved", "Closed"]),
        )
        .group_by(Incident.affected_service)
        .all()
    )
    return {svc: count for svc, count in rows}
