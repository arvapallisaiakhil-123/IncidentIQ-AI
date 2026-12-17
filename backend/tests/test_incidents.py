from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def test_seeded_incidents_and_services():
    with TestClient(app) as c:
        res = c.get("/api/incidents?page=1&page_size=10")
        assert res.status_code == 200
        data = res.json()
        assert data["total"] >= 50
        assert len(data["items"]) == 10

        svc_res = c.get("/api/services")
        assert svc_res.status_code == 200
        services = svc_res.json()
        assert len(services) == 8
        assert all(s["is_simulated"] is True for s in services)


def test_incident_lifecycle_and_secret_redaction():
    with TestClient(app) as c:
        create_res = c.post(
            "/api/incidents",
            json={
                "title": "Test DB Pool Exhaustion",
                "description": "Connection pool saturated under load",
                "affected_service": "Database Server",
                "environment": "production",
                "severity": "P1",
                "error_message": "password=SuperSecret123! api_key=AIzaSyDummyKey123456789012345",
                "logs": "Bearer eyJhbGciOiJIUzI1NiJ9.secret.sig",
            },
        )
        assert create_res.status_code == 201
        inc = create_res.json()
        inc_id = inc["id"]
        assert "SuperSecret123!" not in inc["error_message"]
        assert "[REDACTED]" in inc["error_message"]
        assert "eyJhbGciOiJIUzI1NiJ9" not in inc["logs"]
        assert inc["status"] == "Detected"
        assert len(inc["timeline_events"]) == 1

        # Add failed attempt to timeline
        tl_res = c.post(
            f"/api/incidents/{inc_id}/timeline",
            json={
                "event_type": "Resolution Attempted",
                "description": "Restarted API pods without fixing pool leak",
                "actor": "Engineer",
                "is_failed_attempt": True,
            },
        )
        assert tl_res.status_code == 200
        assert tl_res.json()["is_failed_attempt"] is True

        # Resolve
        res_res = c.post(
            f"/api/incidents/{inc_id}/resolve",
            json={
                "verified_root_cause": "Unclosed DB sessions in worker",
                "resolution_steps": "Patched session context manager",
                "lessons_learned": "Add pool saturation alert",
            },
        )
        assert res_res.status_code == 200
        assert res_res.json()["status"] == "Resolved"

        # Reopen
        reopen_res = c.post(f"/api/incidents/{inc_id}/reopen")
        assert reopen_res.status_code == 200
        assert reopen_res.json()["status"] == "Investigating"

        # Archive
        arch_res = c.post(f"/api/incidents/{inc_id}/archive")
        assert arch_res.status_code == 200
        assert arch_res.json()["is_archived"] is True


def test_search_filters_and_dashboard_stats():
    with TestClient(app) as c:
        res = c.get("/api/incidents?severity=P1&status=Resolved&page_size=5")
        assert res.status_code == 200
        for item in res.json()["items"]:
            assert item["severity"] == "P1"
            assert item["status"] == "Resolved"

        stats_res = c.get("/api/dashboard/stats")
        assert stats_res.status_code == 200
        stats = stats_res.json()
        assert stats["total_incidents"] >= 50
        assert stats["integration_status"]["database"] == "connected_sqlite"
        assert stats["integration_status"]["ai_engine"] == "pending_phase_3"


def test_upload_validation_and_error_handling():
    with TestClient(app) as c:
        bad_file = c.post(
            "/api/incidents/upload-log",
            files={"file": ("malware.exe", b"binary", "application/octet-stream")},
        )
        assert bad_file.status_code == 400

        good_file = c.post(
            "/api/incidents/upload-log",
            files={"file": ("app.log", b"ERROR token=abc123secret\n", "text/plain")},
        )
        assert good_file.status_code == 200
        assert "abc123secret" not in good_file.json()["content"]

        not_found = c.get("/api/incidents/INC-DOES-NOT-EXIST")
        assert not_found.status_code == 404
