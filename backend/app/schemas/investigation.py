from datetime import datetime
from typing import Literal
from pydantic import BaseModel, Field


class EvidenceItem(BaseModel):
    line_number: int | None = None
    category: str
    excerpt: str
    severity_signal: str = "info"


class RootCauseHypothesis(BaseModel):
    title: str
    explanation: str
    supporting_evidence: list[str] = []
    conflicting_evidence: list[str] = []
    missing_information: list[str] = []
    confidence: Literal["High", "Medium", "Low"] = "Medium"
    verification_procedure: str


class ActionRecommendation(BaseModel):
    action: str
    purpose: str
    supporting_evidence: list[str] = []
    preconditions: str = "Verify in staging or read-only first"
    expected_outcome: str
    risk_level: Literal["Low", "Medium", "High"] = "Low"
    verification_criteria: str
    rollback_considerations: str = "Revert configuration or scale-back if metrics degrade"


class InvestigationStartRequest(BaseModel):
    incident_id: str
    provider: Literal["gemini", "groq", "ollama"] = "gemini"
    model: str | None = None
    use_memory: bool = True


class InvestigationResult(BaseModel):
    investigation_id: str
    incident_id: str
    provider: str
    model: str
    status: str
    is_llm_backed: bool
    summary: str
    severity_recommendation: str
    severity_justification: str
    extracted_evidence: list[EvidenceItem] = []
    affected_services: list[str] = []
    downstream_impact: list[str] = []
    hypotheses: list[RootCauseHypothesis] = []
    diagnostic_recommendations: list[ActionRecommendation] = []
    resolution_recommendations: list[ActionRecommendation] = []
    missing_information: list[str] = []
    follow_up_questions: list[str] = []
    stage_events: list[dict[str, str]] = []
    duration_ms: int
    hindsight_status: str = "Connected"
    recalled_memories: list[dict[str, str | None]] = []
    created_at: datetime


class InvestigationFeedbackRequest(BaseModel):
    hypothesis_title: str | None = None
    decision: Literal["accepted", "rejected", "corrected"]
    notes: str | None = None


class FollowUpRequest(BaseModel):
    question: str = Field(..., min_length=2, max_length=1000)


class FollowUpResponse(BaseModel):
    investigation_id: str
    answer: str
    grounded_evidence: list[str] = []
    hindsight_note: str = "Cross-incident persistent memory is pending Phase 4."


class ProviderTestRequest(BaseModel):
    provider: Literal["gemini", "groq", "ollama"]
    model: str | None = None
