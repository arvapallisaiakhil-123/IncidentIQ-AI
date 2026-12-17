import uuid
from collections import Counter
from datetime import datetime, timezone
from sqlalchemy.orm import Session

from app.core.security import redact_secrets
from app.db.models import Incident, IncidentTimelineEvent
from app.repositories import incident_repo
from app.schemas.incident import (
    DashboardStats,
    IncidentCreate,
    IncidentResolveRequest,
    IncidentUpdate,
)


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


def create_incident(db: Session, payload: IncidentCreate) -> Incident:
    inc_id = f"INC-{uuid.uuid4().hex[:8].upper()}"
    now = _utcnow()
    incident = Incident(
        id=inc_id,
        title=payload.title.strip(),
        description=payload.description.strip(),
        affected_service=payload.affected_service.strip(),
        environment=payload.environment.strip(),
        severity=payload.severity,
        status="Detected",
        error_message=redact_secrets(payload.error_message),
        logs=redact_secrets(payload.logs),
        tags=payload.tags,
        is_synthetic=payload.is_synthetic,
        detected_at=now,
    )
    db.add(incident)
    db.flush()

    db.add(
        IncidentTimelineEvent(
            incident_id=inc_id,
            event_type="Incident Detected",
            description=f"Incident registered for {incident.affected_service} ({incident.severity}).",
            actor="System",
            timestamp=now,
        )
    )
    db.commit()
    db.refresh(incident)
    return incident


def update_incident(db: Session, incident: Incident, payload: IncidentUpdate) -> Incident:
    data = payload.model_dump(exclude_unset=True)
    old_status = incident.status

    if "error_message" in data:
        data["error_message"] = redact_secrets(data["error_message"])
    if "logs" in data:
        data["logs"] = redact_secrets(data["logs"])

    for key, value in data.items():
        setattr(incident, key, value)

    now = _utcnow()
    if "status" in data and data["status"] != old_status:
        new_status = data["status"]
        if new_status == "Investigating" and not incident.investigated_at:
            incident.investigated_at = now
        elif new_status in ("Resolved", "Closed") and not incident.resolved_at:
            incident.resolved_at = now

        db.add(
            IncidentTimelineEvent(
                incident_id=incident.id,
                event_type="Status Changed",
                description=f"Status updated from {old_status} to {new_status}.",
                actor="Engineer",
                timestamp=now,
            )
        )

    db.commit()
    db.refresh(incident)
    return incident


def resolve_incident(db: Session, incident: Incident, payload: IncidentResolveRequest) -> Incident:
    now = _utcnow()
    incident.verified_root_cause = payload.verified_root_cause.strip()
    incident.resolution_steps = payload.resolution_steps.strip()
    if payload.engineer_feedback:
        incident.engineer_feedback = payload.engineer_feedback.strip()
    if payload.lessons_learned:
        incident.lessons_learned = payload.lessons_learned.strip()
    incident.status = "Resolved"
    incident.resolved_at = now

    db.add(
        IncidentTimelineEvent(
            incident_id=incident.id,
            event_type="Incident Resolved",
            description=f"Verified root cause: {incident.verified_root_cause}",
            actor="Engineer",
            timestamp=now,
        )
    )
    db.commit()
    db.refresh(incident)
    return incident


def reopen_incident(db: Session, incident: Incident, reason: str = "Reopened for further investigation") -> Incident:
    now = _utcnow()
    incident.status = "Investigating"
    incident.resolved_at = None
    if not incident.investigated_at:
        incident.investigated_at = now

    db.add(
        IncidentTimelineEvent(
            incident_id=incident.id,
            event_type="Incident Reopened",
            description=reason,
            actor="Engineer",
            timestamp=now,
        )
    )
    db.commit()
    db.refresh(incident)
    return incident


def archive_incident(db: Session, incident: Incident) -> Incident:
    incident.is_archived = True
    db.add(
        IncidentTimelineEvent(
            incident_id=incident.id,
            event_type="Incident Archived",
            description="Incident archived by engineer.",
            actor="Engineer",
            timestamp=_utcnow(),
        )
    )
    db.commit()
    db.refresh(incident)
    return incident


def compute_dashboard_stats(db: Session) -> DashboardStats:
    incidents = db.query(Incident).filter(Incident.is_archived.is_(False)).all()
    total = len(incidents)
    active = sum(1 for i in incidents if i.status not in ("Resolved", "Closed"))
    critical = sum(1 for i in incidents if i.severity == "P1" and i.status not in ("Resolved", "Closed"))
    resolved = sum(1 for i in incidents if i.status in ("Resolved", "Closed"))
    resolution_rate = round((resolved / total) * 100, 1) if total > 0 else 0.0

    durations: list[float] = []
    for i in incidents:
        if i.resolved_at and i.detected_at:
            det = i.detected_at.replace(tzinfo=timezone.utc) if i.detected_at.tzinfo is None else i.detected_at
            res = i.resolved_at.replace(tzinfo=timezone.utc) if i.resolved_at.tzinfo is None else i.resolved_at
            mins = (res - det).total_seconds() / 60.0
            if mins >= 0:
                durations.append(mins)
    avg_res = round(sum(durations) / len(durations), 1) if durations else 0.0

    sev_counts = Counter(i.severity for i in incidents)
    severity_distribution = [
        {"severity": sev, "count": sev_counts.get(sev, 0)}
        for sev in ("P1", "P2", "P3", "P4")
    ]

    svc_counts = Counter(i.affected_service for i in incidents)
    frequently_affected_services = [
        {"service": svc, "count": count}
        for svc, count in svc_counts.most_common(6)
    ]

    # Recurring: services with >= 2 incidents
    recurring_incidents = sum(count for _, count in svc_counts.items() if count >= 2)
    synthetic_count = sum(1 for i in incidents if i.is_synthetic)

    # Group trends by date (YYYY-MM-DD)
    date_counts: Counter[str] = Counter()
    for i in incidents:
        if i.detected_at:
            date_counts[i.detected_at.strftime("%Y-%m-%d")] += 1
    incident_trends = [
        {"date": d, "count": c} for d, c in sorted(date_counts.items())[-14:]
    ]

    return DashboardStats(
        total_incidents=total,
        active_incidents=active,
        critical_incidents=critical,
        resolved_incidents=resolved,
        resolution_rate=resolution_rate,
        avg_resolution_minutes=avg_res,
        recurring_incidents=recurring_incidents,
        synthetic_count=synthetic_count,
        severity_distribution=severity_distribution,
        frequently_affected_services=frequently_affected_services,
        incident_trends=incident_trends,
        integration_status={
            "database": "connected_sqlite",
            "ai_engine": "pending_phase_3",
            "hindsight_memory": "pending_phase_4",
        },
    )
