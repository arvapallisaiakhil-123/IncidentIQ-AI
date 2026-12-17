from datetime import datetime, timezone
from sqlalchemy import Boolean, Column, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import relationship

from app.db.database import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class Incident(Base):
    __tablename__ = "incidents"

    id = Column(String(36), primary_key=True, index=True)
    title = Column(String(200), nullable=False, index=True)
    description = Column(Text, nullable=False)
    affected_service = Column(String(100), nullable=False, index=True)
    environment = Column(String(50), nullable=False, default="production")
    severity = Column(String(10), nullable=False, index=True)  # P1, P2, P3, P4
    status = Column(String(30), nullable=False, default="Detected", index=True)
    error_message = Column(Text, nullable=True)
    logs = Column(Text, nullable=True)
    detected_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    investigated_at = Column(DateTime(timezone=True), nullable=True)
    resolved_at = Column(DateTime(timezone=True), nullable=True)
    suspected_root_cause = Column(Text, nullable=True)
    verified_root_cause = Column(Text, nullable=True)
    resolution_steps = Column(Text, nullable=True)
    failed_attempts = Column(Text, nullable=True)
    engineer_feedback = Column(Text, nullable=True)
    lessons_learned = Column(Text, nullable=True)
    related_incidents = Column(String(500), nullable=True)
    tags = Column(String(300), nullable=True)
    is_synthetic = Column(Boolean, default=False, nullable=False)
    is_archived = Column(Boolean, default=False, nullable=False, index=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    timeline_events = relationship(
        "IncidentTimelineEvent",
        back_populates="incident",
        cascade="all, delete-orphan",
        order_by="IncidentTimelineEvent.timestamp.asc()",
    )


class IncidentTimelineEvent(Base):
    __tablename__ = "incident_timeline_events"

    id = Column(Integer, primary_key=True, autoincrement=True)
    incident_id = Column(String(36), ForeignKey("incidents.id", ondelete="CASCADE"), nullable=False, index=True)
    event_type = Column(String(60), nullable=False)
    description = Column(Text, nullable=False)
    actor = Column(String(80), nullable=False, default="Engineer")
    is_failed_attempt = Column(Boolean, default=False, nullable=False)
    timestamp = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    incident = relationship("Incident", back_populates="timeline_events")


class ServiceNode(Base):
    __tablename__ = "service_nodes"

    id = Column(String(60), primary_key=True)
    name = Column(String(100), nullable=False)
    tier = Column(String(40), nullable=False)
    status = Column(String(20), nullable=False, default="healthy")  # healthy, warning, critical
    depends_on = Column(String(300), nullable=True)  # comma-separated service IDs
    description = Column(String(250), nullable=True)
    is_simulated = Column(Boolean, default=True, nullable=False)


class Investigation(Base):
    __tablename__ = "investigations"

    id = Column(String(36), primary_key=True, index=True)
    incident_id = Column(String(36), ForeignKey("incidents.id", ondelete="CASCADE"), nullable=False, index=True)
    provider = Column(String(40), nullable=False, default="gemini")
    model = Column(String(80), nullable=False, default="gemini-2.0-flash")
    status = Column(String(30), nullable=False, default="Completed")  # Running, Completed, Cancelled, Failed
    summary = Column(Text, nullable=False)
    severity_recommendation = Column(String(10), nullable=False)
    severity_justification = Column(Text, nullable=False)
    extracted_evidence_json = Column(Text, nullable=False, default="[]")
    affected_services_json = Column(Text, nullable=False, default="[]")
    downstream_impact_json = Column(Text, nullable=False, default="[]")
    hypotheses_json = Column(Text, nullable=False, default="[]")
    diagnostic_recommendations_json = Column(Text, nullable=False, default="[]")
    resolution_recommendations_json = Column(Text, nullable=False, default="[]")
    missing_info_json = Column(Text, nullable=False, default="[]")
    follow_up_questions_json = Column(Text, nullable=False, default="[]")
    stage_events_json = Column(Text, nullable=False, default="[]")
    duration_ms = Column(Integer, nullable=False, default=0)
    is_llm_backed = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class InvestigationFeedback(Base):
    __tablename__ = "investigation_feedback"

    id = Column(Integer, primary_key=True, autoincrement=True)
    investigation_id = Column(String(36), ForeignKey("investigations.id", ondelete="CASCADE"), nullable=False, index=True)
    hypothesis_title = Column(String(200), nullable=True)
    decision = Column(String(30), nullable=False)  # accepted, rejected, corrected
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class PreventiveRecommendationStatus(Base):
    __tablename__ = "preventive_recommendation_status"

    id = Column(String(60), primary_key=True)
    status = Column(String(20), nullable=False, default="pending")
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)


class BenchmarkRun(Base):
    __tablename__ = "benchmark_runs"

    id = Column(String(36), primary_key=True, index=True)
    incident_id = Column(String(36), nullable=False)
    provider = Column(String(40), nullable=False)
    model = Column(String(80), nullable=False)
    mode_a_duration_ms = Column(Integer, nullable=False)
    mode_b_duration_ms = Column(Integer, nullable=False)
    mode_a_summary = Column(Text, nullable=False)
    mode_b_summary = Column(Text, nullable=False)
    recalled_count = Column(Integer, nullable=False, default=0)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
