import os
import time
from typing import Any
import httpx
from hindsight_client import Hindsight
from sqlalchemy.orm import Session

from app.core.security import redact_secrets
from app.db.models import Incident

DEFAULT_BANK_ID = os.getenv("HINDSIGHT_BANK_ID", "incidentiq-prod-memory")


class HindsightMemoryManager:
    """Real Hindsight persistent memory integration using hindsight-client."""

    def __init__(self, base_url: str | None = None, bank_id: str | None = None):
        self.base_url = (base_url or os.getenv("HINDSIGHT_API_URL", "http://127.0.0.1:8888")).rstrip("/")
        self.api_key = os.getenv("HINDSIGHT_API_KEY", "").strip() or None
        self.bank_id = bank_id or DEFAULT_BANK_ID

    def _client(self) -> Hindsight:
        return Hindsight(base_url=self.base_url, api_key=self.api_key) if self.api_key else Hindsight(base_url=self.base_url)

    async def check_health(self) -> dict[str, Any]:
        try:
            headers = {"Authorization": f"Bearer {self.api_key}"} if self.api_key else {}
            async with httpx.AsyncClient(timeout=3.0) as client:
                r = await client.get(f"{self.base_url}/health", headers=headers)
                r.raise_for_status()
                return {"connected": True, "url": self.base_url, "bank_id": self.bank_id, "detail": r.json()}
        except Exception as exc:
            return {"connected": False, "url": self.base_url, "bank_id": self.bank_id, "error": type(exc).__name__}

    def retain_verified_incident(self, incident: Incident, bank_id: str | None = None) -> dict[str, Any]:
        if incident.status not in ("Resolved", "Closed") or not incident.verified_root_cause:
            return {"retained": False, "reason": "Only verified/resolved incidents can be retained."}

        target_bank = bank_id or self.bank_id
        content = (
            f"[Incident {incident.id}] Title: {incident.title} | Service: {incident.affected_service} | "
            f"Environment: {incident.environment} | Severity: {incident.severity} | "
            f"Symptoms: {redact_secrets(incident.description)} | "
            f"Error: {redact_secrets(incident.error_message) or 'N/A'} | "
            f"Verified Root Cause: {redact_secrets(incident.verified_root_cause)} | "
            f"Successful Resolution: {redact_secrets(incident.resolution_steps) or 'N/A'} | "
            f"Failed Attempts: {redact_secrets(incident.failed_attempts) or 'None'} | "
            f"Lessons Learned: {redact_secrets(incident.lessons_learned) or 'N/A'}"
        )
        t0 = time.perf_counter()
        client = self._client()
        res = client.retain(
            bank_id=target_bank,
            content=content,
            document_id=incident.id,
            metadata={
                "incident_id": incident.id,
                "service": incident.affected_service,
                "severity": incident.severity,
                "environment": incident.environment,
                "is_synthetic": str(incident.is_synthetic).lower(),
            },
        )
        return {
            "retained": True,
            "incident_id": incident.id,
            "bank_id": target_bank,
            "duration_ms": int((time.perf_counter() - t0) * 1000),
            "result": str(res),
        }

    def recall_similar(self, query: str, bank_id: str | None = None, limit: int = 4) -> dict[str, Any]:
        target_bank = bank_id or self.bank_id
        t0 = time.perf_counter()
        try:
            client = self._client()
            res = client.recall(bank_id=target_bank, query=query)
            raw_results = getattr(res, "results", []) or []
            memories = []
            for m in raw_results[:limit]:
                memories.append(
                    {
                        "text": getattr(m, "text", str(m)),
                        "type": getattr(m, "type", "experience"),
                        "document_id": getattr(m, "document_id", None),
                    }
                )
            return {
                "success": True,
                "bank_id": target_bank,
                "count": len(memories),
                "duration_ms": int((time.perf_counter() - t0) * 1000),
                "memories": memories,
            }
        except Exception as exc:
            return {
                "success": False,
                "bank_id": target_bank,
                "count": 0,
                "duration_ms": int((time.perf_counter() - t0) * 1000),
                "memories": [],
                "error": str(exc),
            }

    def reflect_patterns(self, query: str, bank_id: str | None = None) -> dict[str, Any]:
        target_bank = bank_id or self.bank_id
        t0 = time.perf_counter()
        try:
            client = self._client()
            res = client.reflect(bank_id=target_bank, query=query, budget="low")
            return {
                "success": True,
                "bank_id": target_bank,
                "duration_ms": int((time.perf_counter() - t0) * 1000),
                "synthesis": getattr(res, "text", str(res)),
            }
        except Exception as exc:
            detail = getattr(exc, "body", None) or str(exc)
            status = getattr(exc, "status", "")
            return {
                "success": False,
                "mode": "native_reflect",
                "label": "Native Hindsight Reflect (Experimental)",
                "bank_id": target_bank,
                "duration_ms": int((time.perf_counter() - t0) * 1000),
                "synthesis": f"Reflection unavailable ({type(exc).__name__} {status}): {str(detail)[:240]}",
            }

    async def quick_synthesis(self, query: str, bank_id: str | None = None) -> dict[str, Any]:
        """Single-pass synthesis: genuine Hindsight Recall + one Ollama inference."""
        import asyncio
        from app.ai.llm_provider import LLMProviderManager

        target_bank = bank_id or self.bank_id
        recall_res = await asyncio.to_thread(self.recall_similar, query, target_bank, 5)
        memories = recall_res.get("memories", [])
        recall_ms = recall_res.get("duration_ms", 0)

        if not recall_res.get("success") or not memories:
            return {
                "success": False,
                "mode": "quick_synthesis",
                "label": "Hindsight Recall + Local AI Synthesis",
                "bank_id": target_bank,
                "recalled_count": 0,
                "recall_duration_ms": recall_ms,
                "duration_ms": recall_ms,
                "sources": [],
                "synthesis": "No matching Hindsight memories found for this query.",
            }

        sources = sorted({m["document_id"] for m in memories if m.get("document_id")})
        evidence_text = "\n".join(f"- [{m.get('document_id') or 'memory'}] {m['text'][:200]}" for m in memories)
        prompt = (
            "You are IncidentIQ AI. Synthesize ONLY from the recalled Hindsight memories below. "
            "Do not invent facts. Return JSON: {\"synthesis\": \"concise 2-4 sentence summary covering root causes, resolutions, and failed attempts\"}.\n\n"
            f"Query: {query}\nRecalled Memories:\n{evidence_text}"
        )
        t_llm = time.perf_counter()
        provider = os.getenv("LLM_PROVIDER", "ollama").strip().lower() or "ollama"
        try:
            llm = LLMProviderManager(timeout_seconds=90.0)
            out = await llm.generate_json(provider, None, prompt)
            llm_ms = int((time.perf_counter() - t_llm) * 1000)
            return {
                "success": True,
                "mode": "quick_synthesis",
                "label": "Hindsight Recall + Local AI Synthesis",
                "bank_id": target_bank,
                "recalled_count": len(memories),
                "recall_duration_ms": recall_ms,
                "duration_ms": recall_ms + llm_ms,
                "sources": sources,
                "synthesis": str(out.get("synthesis", out)),
            }
        except Exception as exc:
            return {
                "success": False,
                "mode": "quick_synthesis",
                "label": "Hindsight Recall + Local AI Synthesis",
                "bank_id": target_bank,
                "recalled_count": len(memories),
                "recall_duration_ms": recall_ms,
                "duration_ms": recall_ms + int((time.perf_counter() - t_llm) * 1000),
                "sources": sources,
                "synthesis": f"Local synthesis failed ({type(exc).__name__}).",
            }

    def build_graph_from_verified(self, db: Session) -> dict[str, Any]:
        """Derive transparent memory graph nodes & edges from actual verified incidents."""
        verified = (
            db.query(Incident)
            .filter(
                Incident.is_archived.is_(False),
                Incident.status.in_(["Resolved", "Closed"]),
                Incident.verified_root_cause.isnot(None),
            )
            .order_by(Incident.resolved_at.desc())
            .limit(18)
            .all()
        )
        nodes: list[dict[str, str]] = []
        edges: list[dict[str, str]] = []
        seen_services: set[str] = set()

        for inc in verified:
            nodes.append({"id": inc.id, "label": inc.id, "category": "incident", "detail": inc.title})
            svc_id = f"svc::{inc.affected_service}"
            if svc_id not in seen_services:
                seen_services.add(svc_id)
                nodes.append({"id": svc_id, "label": inc.affected_service, "category": "service", "detail": "Affected Service"})
            edges.append({"source": inc.id, "target": svc_id, "label": "affected"})

            if inc.failed_attempts:
                fail_id = f"fail::{inc.id}"
                nodes.append({"id": fail_id, "label": "Failed Attempt", "category": "failure", "detail": inc.failed_attempts})
                edges.append({"source": inc.id, "target": fail_id, "label": "failed_fix"})

        return {
            "verified_count": len(verified),
            "nodes": nodes,
            "edges": edges,
        }
