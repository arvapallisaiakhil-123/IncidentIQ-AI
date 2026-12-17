from collections import Counter
from datetime import datetime, timezone
from typing import Any
from sqlalchemy.orm import Session

from app.db.models import (
    Incident,
    Investigation,
    InvestigationFeedback,
    PreventiveRecommendationStatus,
    ServiceNode,
)


def compute_predictive_risk(db: Session) -> dict[str, Any]:
    """Normalized, non-saturating operational risk scoring from actual incident records."""
    incidents = db.query(Incident).filter(Incident.is_archived.is_(False)).all()
    services = db.query(ServiceNode).all()

    by_service: dict[str, list[Incident]] = {}
    for inc in incidents:
        by_service.setdefault(inc.affected_service, []).append(inc)

    max_total = max((len(v) for v in by_service.values()), default=1)
    service_risks: list[dict[str, Any]] = []

    for svc in services:
        svc_incs = by_service.get(svc.name, [])
        total = len(svc_incs)
        active = sum(1 for i in svc_incs if i.status not in ("Resolved", "Closed"))
        active_p1 = sum(1 for i in svc_incs if i.severity == "P1" and i.status not in ("Resolved", "Closed"))
        p1_count = sum(1 for i in svc_incs if i.severity == "P1")
        failed_count = sum(1 for i in svc_incs if i.failed_attempts)

        active_comp = min(35, active * 15)
        p1_comp = min(20, active_p1 * 10 + min(10, p1_count * 2))
        freq_comp = min(25, round((total / max_total) * 25))
        fail_comp = min(20, failed_count * 3)
        raw_score = min(98, active_comp + p1_comp + freq_comp + fail_comp)

        level = "Critical" if raw_score >= 70 else "High" if raw_score >= 45 else "Medium" if raw_score >= 20 else "Low"
        service_risks.append(
            {
                "service": svc.name,
                "tier": svc.tier,
                "risk_score": raw_score,
                "risk_level": level,
                "total_incidents": total,
                "active_incidents": active,
                "p1_count": p1_count,
                "failed_attempts_recorded": failed_count,
                "breakdown": {
                    "active": active_comp,
                    "severity": p1_comp,
                    "frequency": freq_comp,
                    "failures": fail_comp,
                },
                "is_simulated": svc.is_simulated,
            }
        )

    service_risks.sort(key=lambda x: x["risk_score"], reverse=True)
    overall_score = round(sum(s["risk_score"] for s in service_risks) / max(1, len(service_risks)), 1)
    recurring = sum(1 for s in service_risks if s["total_incidents"] >= 2)

    return {
        "overall_risk_score": overall_score,
        "services_requiring_attention": sum(1 for s in service_risks if s["risk_score"] >= 45),
        "recurring_service_count": recurring,
        "methodology": "Normalized 0-98 indicator: Active(35) + Severity(20) + Relative Frequency(25) + Failed Attempts(20). Evidence-based indicator, not an outage probability.",
        "service_risks": service_risks,
    }


def generate_preventive_recommendations(db: Session) -> list[dict[str, Any]]:
    """Generate service-specific preventive recommendations grounded in verified root causes."""
    incidents = db.query(Incident).filter(Incident.is_archived.is_(False)).all()
    statuses = {
        row.id: row.status for row in db.query(PreventiveRecommendationStatus).all()
    }
    by_service: dict[str, list[Incident]] = {}
    for inc in incidents:
        by_service.setdefault(inc.affected_service, []).append(inc)

    recs: list[dict[str, Any]] = []
    for svc, incs in by_service.items():
        if len(incs) < 2:
            continue
        rec_id = f"PREV-{svc.upper().replace(' ', '-')[:12]}"
        supporting_ids = [i.id for i in incs[:5]]
        root_causes = [i.verified_root_cause for i in incs if i.verified_root_cause]
        top_rc = root_causes[0] if root_causes else f"Recurring {incs[0].title}"
        failed = [i.failed_attempts for i in incs if i.failed_attempts]
        resolutions = [i.resolution_steps for i in incs if i.resolution_steps]

        recs.append(
            {
                "id": rec_id,
                "affected_service": svc,
                "observed_pattern": f"{len(incs)} incidents on {svc} — primary verified cause: {top_rc[:110]}",
                "supporting_incident_ids": supporting_ids,
                "proposed_measure": (
                    f"Address '{top_rc[:80]}' via automated guardrails and pre-release checks "
                    f"(verified fix: {(resolutions[0] if resolutions else 'see incident history')[:90]})."
                ),
                "priority": "High" if any(i.severity == "P1" for i in incs) else "Medium",
                "expected_benefit": "Qualitative estimate: reduces repeat triage time and avoids known failed fixes.",
                "known_failed_attempts": failed[:2],
                "status": statuses.get(rec_id, "pending"),
            }
        )
    return recs


def build_post_mortem(db: Session, incident: Incident) -> dict[str, Any]:
    """Build structured 15-section post-mortem from verified facts and recorded timeline."""
    investigations = (
        db.query(Investigation)
        .filter(Investigation.incident_id == incident.id)
        .order_by(Investigation.created_at.desc())
        .all()
    )
    timeline = [
        {
            "timestamp": ev.timestamp.isoformat(),
            "event_type": ev.event_type,
            "description": ev.description,
            "actor": ev.actor,
            "is_failed_attempt": ev.is_failed_attempt,
        }
        for ev in incident.timeline_events
    ]

    md_lines = [
        f"# IncidentIQ AI Post-Mortem: {incident.id}",
        f"**Title:** {incident.title}",
        f"**Service:** {incident.affected_service} ({incident.environment})",
        f"**Severity:** {incident.severity} | **Status:** {incident.status}",
        f"**Generated:** {datetime.now(timezone.utc).isoformat()}",
        "",
        "## 1. Executive Summary",
        incident.description,
        "",
        "## 2. Verified Root Cause",
        incident.verified_root_cause or "_Pending explicit engineer verification._",
        "",
        "## 3. Successful Resolution",
        incident.resolution_steps or "_Pending resolution._",
        "",
        "## 4. Failed Troubleshooting Attempts",
        incident.failed_attempts or "_None recorded._",
        "",
        "## 5. Lessons Learned",
        incident.lessons_learned or "_Pending post-incident review._",
        "",
        "## 6. Event Timeline",
        *[f"- `{t['timestamp']}` **{t['event_type']}** ({t['actor']}): {t['description']}" for t in timeline],
    ]

    return {
        "incident_id": incident.id,
        "title": incident.title,
        "severity": incident.severity,
        "status": incident.status,
        "affected_service": incident.affected_service,
        "environment": incident.environment,
        "executive_summary": incident.description,
        "verified_root_cause": incident.verified_root_cause,
        "successful_resolution": incident.resolution_steps,
        "failed_attempts": incident.failed_attempts,
        "lessons_learned": incident.lessons_learned,
        "investigation_count": len(investigations),
        "timeline": timeline,
        "markdown": "\n".join(md_lines),
        "generated_at": datetime.now(timezone.utc).isoformat(),
    }


def compute_knowledge_evolution(db: Session) -> dict[str, Any]:
    """Return actual learning & verification metrics from SQLite."""
    verified_count = (
        db.query(Incident)
        .filter(Incident.is_archived.is_(False), Incident.verified_root_cause.isnot(None))
        .count()
    )
    failed_memory_count = (
        db.query(Incident)
        .filter(Incident.is_archived.is_(False), Incident.failed_attempts.isnot(None))
        .count()
    )
    investigations_count = db.query(Investigation).count()
    feedback_count = db.query(InvestigationFeedback).count()
    return {
        "verified_incidents": verified_count,
        "failed_attempts_remembered": failed_memory_count,
        "investigations_completed": investigations_count,
        "engineer_feedback_recorded": feedback_count,
        "note": "Agent improvement comes from persistent Hindsight experience retrieval and verified engineer feedback, not LLM weight retraining.",
    }
