from datetime import datetime
from typing import Literal
from pydantic import BaseModel, Field

SeverityLevel = Literal["P1", "P2", "P3", "P4"]
IncidentStatus = Literal[
    "Detected",
    "Investigating",
    "Awaiting Verification",
    "Resolved",
    "Closed",
]


class TimelineEventCreate(BaseModel):
    event_type: str = Field(..., min_length=2, max_length=60)
    description: str = Field(..., min_length=2, max_length=2000)
    actor: str = Field(default="Engineer", max_length=80)
    is_failed_attempt: bool = False


class TimelineEventRead(BaseModel):
    id: int
    incident_id: str
    event_type: str
    description: str
    actor: str
    is_failed_attempt: bool
    timestamp: datetime

    model_config = {"from_attributes": True}


class IncidentCreate(BaseModel):
    title: str = Field(..., min_length=3, max_length=200)
    description: str = Field(..., min_length=5, max_length=5000)
    affected_service: str = Field(..., min_length=2, max_length=100)
    environment: str = Field(default="production", max_length=50)
    severity: SeverityLevel = "P3"
    error_message: str | None = None
    logs: str | None = None
    tags: str | None = None
    is_synthetic: bool = False


class IncidentUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=3, max_length=200)
    description: str | None = Field(default=None, min_length=5, max_length=5000)
    affected_service: str | None = Field(default=None, min_length=2, max_length=100)
    environment: str | None = Field(default=None, max_length=50)
    severity: SeverityLevel | None = None
    status: IncidentStatus | None = None
    error_message: str | None = None
    logs: str | None = None
    suspected_root_cause: str | None = None
    verified_root_cause: str | None = None
    resolution_steps: str | None = None
    failed_attempts: str | None = None
    engineer_feedback: str | None = None
    lessons_learned: str | None = None
    tags: str | None = None


class IncidentResolveRequest(BaseModel):
    verified_root_cause: str = Field(..., min_length=3, max_length=2000)
    resolution_steps: str = Field(..., min_length=3, max_length=3000)
    engineer_feedback: str | None = None
    lessons_learned: str | None = None


class IncidentRead(BaseModel):
    id: str
    title: str
    description: str
    affected_service: str
    environment: str
    severity: str
    status: str
    error_message: str | None = None
    logs: str | None = None
    detected_at: datetime
    investigated_at: datetime | None = None
    resolved_at: datetime | None = None
    suspected_root_cause: str | None = None
    verified_root_cause: str | None = None
    resolution_steps: str | None = None
    failed_attempts: str | None = None
    engineer_feedback: str | None = None
    lessons_learned: str | None = None
    related_incidents: str | None = None
    tags: str | None = None
    is_synthetic: bool
    is_archived: bool
    created_at: datetime
    updated_at: datetime
    timeline_events: list[TimelineEventRead] = []

    model_config = {"from_attributes": True}


class PaginatedIncidents(BaseModel):
    items: list[IncidentRead]
    total: int
    page: int
    page_size: int
    total_pages: int


class ServiceNodeRead(BaseModel):
    id: str
    name: str
    tier: str
    status: str
    depends_on: str | None = None
    description: str | None = None
    is_simulated: bool
    active_incident_count: int = 0

    model_config = {"from_attributes": True}


class DashboardStats(BaseModel):
    total_incidents: int
    active_incidents: int
    critical_incidents: int
    resolved_incidents: int
    resolution_rate: float
    avg_resolution_minutes: float
    recurring_incidents: int
    synthetic_count: int
    severity_distribution: list[dict[str, str | int]]
    frequently_affected_services: list[dict[str, str | int]]
    incident_trends: list[dict[str, str | int]]
    integration_status: dict[str, str]
