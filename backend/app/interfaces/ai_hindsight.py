"""
Clean interface definitions for Phase 3 (AI Investigation) and Phase 4 (Hindsight Memory).
No simulated or fake AI outputs are returned here; these contracts ensure Phase 3 & 4
can be plugged in without rewriting the Phase 2 backend architecture.
"""
from abc import ABC, abstractmethod
from typing import Any


class LLMProviderManager(ABC):
    @abstractmethod
    async def generate_structured(self, prompt: str, schema: dict[str, Any]) -> dict[str, Any]:
        """Generate structured JSON output from configured LLM provider (Gemini/Groq/Ollama)."""


class LogAnalysisEngine(ABC):
    @abstractmethod
    async def analyze_logs(self, logs: str, error_message: str | None = None) -> dict[str, Any]:
        """Extract anomalies, error signatures, and affected components from redacted logs."""


class RootCauseAnalysisEngine(ABC):
    @abstractmethod
    async def evaluate_hypotheses(self, context: dict[str, Any]) -> list[dict[str, Any]]:
        """Rank probable root causes using current evidence and retrieved memories."""


class HindsightMemoryService(ABC):
    @abstractmethod
    async def retain_incident(self, incident_data: dict[str, Any]) -> str:
        """Persist verified incident knowledge into Hindsight."""

    @abstractmethod
    async def recall_similar(self, query: str, limit: int = 5) -> list[dict[str, Any]]:
        """Recall relevant historical incidents from Hindsight."""


class MemoryRetrievalEngine(ABC):
    @abstractmethod
    async def retrieve_context(self, incident_summary: str, service: str) -> dict[str, Any]:
        """Retrieve and rank historical memories for an active investigation."""


class FeedbackLearningEngine(ABC):
    @abstractmethod
    async def record_feedback(self, incident_id: str, accepted: bool, notes: str) -> None:
        """Record engineer verification feedback to improve future retrieval."""


class RecommendationEngine(ABC):
    @abstractmethod
    async def recommend_actions(self, rca_results: dict[str, Any]) -> list[dict[str, Any]]:
        """Generate ranked diagnostic and resolution recommendations."""


class PostMortemGenerator(ABC):
    @abstractmethod
    async def generate_post_mortem(self, incident_id: str) -> dict[str, Any]:
        """Generate structured post-mortem report from verified incident data."""
