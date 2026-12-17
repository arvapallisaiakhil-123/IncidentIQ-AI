import os
import sys
import time
from pathlib import Path

from dotenv import load_dotenv
from hindsight_client import Hindsight

BACKEND_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BACKEND_DIR / ".env")
load_dotenv(BACKEND_DIR.parent / ".env")

BASE_URL = os.getenv("HINDSIGHT_API_URL", "http://127.0.0.1:8888")
TEST_BANK = "incidentiq-test-bank"


def main() -> None:
    client = Hindsight(base_url=BASE_URL)
    print(f"Connecting to Hindsight at {BASE_URL}...")

    t0 = time.perf_counter()
    retain_res = client.retain(
        bank_id=TEST_BANK,
        content=(
            "[Incident INC-TEST-001] Service: Database Server | Severity: P1 | "
            "Symptoms: HikariPool-1 connection timeout after 30000ms, max_connections=100 reached. | "
            "Verified Root Cause: Unbounded connection leak in batch worker. | "
            "Successful Resolution: Increased max_connections to 250 and closed worker sessions. | "
            "Failed Attempt: Restarting API pods without fixing worker leak failed."
        ),
        document_id="INC-TEST-001",
        metadata={"incident_id": "INC-TEST-001", "service": "Database Server", "severity": "P1"},
    )
    print(f"RETAIN OK ({int((time.perf_counter() - t0)*1000)}ms):", retain_res)

    t1 = time.perf_counter()
    recall_res = client.recall(
        bank_id=TEST_BANK,
        query="HikariPool connection timeout Database Server max_connections",
    )
    results = getattr(recall_res, "results", []) or []
    print(f"RECALL OK ({int((time.perf_counter() - t1)*1000)}ms): {len(results)} memories")
    for m in results[:3]:
        print(" -", getattr(m, "text", str(m))[:140])

    t2 = time.perf_counter()
    reflect_res = client.reflect(
        bank_id=TEST_BANK,
        query="What caused the Database Server connection pool exhaustion and what failed?",
    )
    print(f"REFLECT OK ({int((time.perf_counter() - t2)*1000)}ms):", getattr(reflect_res, "text", str(reflect_res))[:200])


if __name__ == "__main__":
    main()
