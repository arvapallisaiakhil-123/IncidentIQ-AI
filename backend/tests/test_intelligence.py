from fastapi.testclient import TestClient
from app.main import app


def test_predictive_risk_and_preventive_recommendations():
    with TestClient(app) as c:
        risk_res = c.get("/api/intelligence/risk")
        assert risk_res.status_code == 200
        risk = risk_res.json()
        assert "overall_risk_score" in risk
        assert len(risk["service_risks"]) == 8

        prev_res = c.get("/api/intelligence/preventive")
        assert prev_res.status_code == 200
        recs = prev_res.json()
        assert len(recs) >= 1
        assert len(recs[0]["supporting_incident_ids"]) >= 1


def test_postmortem_and_knowledge_evolution():
    with TestClient(app) as c:
        pm_res = c.post("/api/intelligence/postmortem/INC-SYN-001")
        assert pm_res.status_code == 200
        pm = pm_res.json()
        assert pm["incident_id"] == "INC-SYN-001"
        assert "# IncidentIQ AI Post-Mortem: INC-SYN-001" in pm["markdown"]

        evo_res = c.get("/api/intelligence/evolution")
        assert evo_res.status_code == 200
        evo = evo_res.json()
        assert evo["verified_incidents"] >= 1
        assert "not LLM weight retraining" in evo["note"]
