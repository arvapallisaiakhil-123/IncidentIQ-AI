from fastapi.testclient import TestClient
from app.main import app


def test_investigation_workflow_and_feedback():
    with TestClient(app) as c:
        # Create an incident with realistic logs
        inc_res = c.post(
            "/api/incidents",
            json={
                "title": "Checkout DB Pool Exhaustion",
                "description": "Requests timing out waiting for DB connections",
                "affected_service": "Database Server",
                "environment": "production",
                "severity": "P1",
                "error_message": "HikariPool-1 - Connection is not available, request timed out after 30000ms",
                "logs": "2026-12-17T10:00:00Z ERROR [Database Server] max_connections=100 reached\n",
            },
        )
        assert inc_res.status_code == 201
        inc_id = inc_res.json()["id"]

        # Start investigation
        inv_res = c.post(
            "/api/investigations/start",
            json={"incident_id": inc_id, "provider": "gemini"},
        )
        assert inv_res.status_code == 200
        inv = inv_res.json()
        inv_id = inv["investigation_id"]
        assert inv["incident_id"] == inc_id
        assert inv["status"] == "Completed"
        assert "Hindsight" in inv["hindsight_status"]
        assert len(inv["extracted_evidence"]) >= 1
        assert len(inv["hypotheses"]) >= 1
        assert len(inv["stage_events"]) >= 4

        # Submit engineer feedback
        fb_res = c.post(
            f"/api/investigations/{inv_id}/feedback",
            json={
                "hypothesis_title": inv["hypotheses"][0]["title"],
                "decision": "accepted",
                "notes": "Confirmed via pg_stat_activity",
            },
        )
        assert fb_res.status_code == 200
        assert fb_res.json()["decision"] == "accepted"

        # Follow-up question
        fu_res = c.post(
            f"/api/investigations/{inv_id}/followup",
            json={"question": "Why did you recommend this root cause?"},
        )
        assert fu_res.status_code == 200
        assert len(fu_res.json()["answer"]) > 0

        # List investigations for incident
        list_res = c.get(f"/api/investigations/incident/{inc_id}")
        assert list_res.status_code == 200
        assert len(list_res.json()) >= 1


def test_provider_connectivity_endpoint():
    with TestClient(app) as c:
        res = c.post("/api/providers/test", json={"provider": "gemini"})
        assert res.status_code == 200
        data = res.json()
        assert data["provider"] == "gemini"
        assert "GEMINI_API_KEY" not in data.get("message", "").lower() or data["connected"] is False
