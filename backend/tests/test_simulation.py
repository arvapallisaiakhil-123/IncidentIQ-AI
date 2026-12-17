from fastapi.testclient import TestClient
from app.main import app


def test_simulation_scenarios_and_trigger():
    with TestClient(app) as c:
        scen_res = c.get("/api/simulation/scenarios")
        assert scen_res.status_code == 200
        scenarios = scen_res.json()
        assert len(scenarios) == 10

        trig_res = c.post("/api/simulation/trigger", json={"scenario_index": 0, "environment": "staging"})
        assert trig_res.status_code == 200
        inc = trig_res.json()
        assert inc["is_synthetic"] is True
        assert "[Simulated]" in inc["title"]

        bench_res = c.get("/api/simulation/benchmarks")
        assert bench_res.status_code == 200
        assert isinstance(bench_res.json(), list)
