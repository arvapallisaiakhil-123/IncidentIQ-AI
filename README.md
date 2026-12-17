# IncidentIQ AI

**Every Incident Becomes Intelligence.**

> A self-improving, memory-powered AI Incident Response Agent built for **HackwithHyderabad 4.0**, powered by **Hindsight by Vectorize**, **Ollama (`llama3.2:latest`)**, **FastAPI**, and **React + TypeScript**.

![Python](https://img.shields.io/badge/Python-3.13-blue?logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-0.115+-009688?logo=fastapi&logoColor=white)
![React](https://img.shields.io/badge/React-18.3-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5.6-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-6.0-646CFF?logo=vite&logoColor=white)
![Ollama](https://img.shields.io/badge/Ollama-Local_LLM-black)
![Llama 3.2](https://img.shields.io/badge/Llama_3.2-2.0GB-D9BC83)
![Hindsight](https://img.shields.io/badge/Hindsight-1.3.2_Memory-D9BC83)
![SQLite](https://img.shields.io/badge/SQLite-Persistent_DB-003B57?logo=sqlite&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-pg0--embedded-4169E1?logo=postgresql&logoColor=white)
![Windows](https://img.shields.io/badge/Platform-Windows-0078D6?logo=windows&logoColor=white)

---

## Problem Statement

Organizations repeatedly encounter infrastructure failures, database pool exhaustion, API gateway timeouts, and deployment misconfigurations. Engineers often investigate the same problems repeatedly because knowledge from previous incidents is scattered across logs, tickets, and individual team members—and unsuccessful troubleshooting attempts are forgotten.

## Proposed Solution & Innovation

**IncidentIQ AI** combines deterministic log intelligence, local LLM reasoning (**Ollama `llama3.2:latest`**), and **Hindsight Persistent Memory** so every verified incident becomes institutional intelligence:

- **Memory-Assisted Investigation**: Retrieves verified historical root causes, resolutions, and lessons learned before generating new hypotheses.
- **Failure Memory**: Remembers unsuccessful troubleshooting attempts and warns engineers before repeating them.
- **Evidence-Grounded & Advisory**: Separates observed log evidence, AI hypotheses, and engineer-verified facts; never executes arbitrary shell commands.
- **Operational Risk & Post-Mortems**: Normalized `0–98` heuristic risk scoring, service-specific preventive recommendations, and 1-click Markdown / Print-PDF post-mortems.

---

## System Architecture

```mermaid
flowchart LR
    User["Engineer / Judge"] --> UI["React + TypeScript + Framer Motion (:5173)"]
    UI --> API["FastAPI Backend (:8000)"]
    API --> Orch["AI Investigation Orchestrator"]
    Orch --> DB["SQLite (Incidents, Timelines, Benchmarks)"]
    Orch --> LLM["Ollama llama3.2:latest (:11434)"]
    Orch --> HS["Native Hindsight API (:8888)"]
    HS --> PG["pg0-embedded PostgreSQL"]
```

## AI Investigation Workflow

```mermaid
flowchart TD
    A["Incident Report & Logs"] --> B["Secret Redaction & Validation"]
    B --> C["Deterministic Log Parsing"]
    C --> D["Hindsight Memory Recall"]
    D --> E["Ollama llama3.2 Investigation"]
    E --> F["Ranked Root Cause Hypotheses & Advisory Actions"]
    F --> G["Human Engineer Verification"]
    G --> H["Hindsight Retain (Verified Knowledge)"]
```

---

## Hindsight Persistent Memory Integration

- **Retain**: Stores verified incident root causes, successful resolutions, and failed troubleshooting attempts in `incidentiq-prod-memory` (backed by `pg0-embedded` PostgreSQL).
- **Recall**: Executes semantic + keyword retrieval in `379 ms`–`1522 ms` to ground new investigations.
- **Quick Synthesis**: Combines genuine Hindsight Recall with single-pass Ollama synthesis (~`17.1s`–`18.3s` on CPU).
- **Native Reflect (Experimental)**: Available as an opt-in mode; times out at `300s` on CPU-only `llama3.2:latest`, which is why Quick Synthesis is the default.

---

## Verified Evaluation Results

- **Backend Automated Suite (`pytest -v`)**: `14 passed`
- **Frontend Production Build (`tsc -b && vite build`)**: `0` TypeScript errors (`7.75s`)
- **Hindsight Health**: `Connected` (`db_acquire_ms: 0.8`)
- **Live Hindsight Recall**: `3` memories retrieved in `550 ms`
- **Live Quick Synthesis**: `17.1s` (`17,124 ms`), grounded source `INC-SYN-001`

### Recorded Individual A/B Benchmark (`BENCH-83EF5064`)

| Metric | Without Hindsight (Mode A) | With Hindsight (Mode B) |
|---|---:|---:|
| Investigation Time | `85.0s` | `66.6s` |
| Historical Memories Recalled | `0` | `3` |

*Note: This represents one individual benchmark comparison (~21.6% latency reduction in this run), not a guaranteed average improvement.*

---

## Installation & Quick Start (Windows)

### Prerequisites
- Python `3.13+`, Node.js `20+`, Git
- [Ollama](https://ollama.com/download) with `llama3.2:latest` (`ollama pull llama3.2`)

### Fresh Installation (Clean Windows Machine)
```powershell
# 1. Clone the repository
git clone https://github.com/arvapallisaiakhil-123/IncidentIQ-AI.git
cd IncidentIQ-AI

# 2. Configure environment variables
Copy-Item .env.example backend\.env

# 3. Setup FastAPI Backend
cd backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
cd ..

# 4. Setup Native Hindsight Server (isolated venv)
python -m venv hindsight_venv
.\hindsight_venv\Scripts\python.exe -m pip install hindsight-embed==1.3.2 hindsight-api==1.3.2 hindsight-client==1.3.2

# 5. Setup React Frontend
cd frontend
npm install
cd ..

# 6. Pull local Ollama model
ollama pull llama3.2
```

### One-Click Launch
From `IncidentIQ_AI/`:
```powershell
.\start.ps1
```
Opens `http://localhost:5173` and starts Ollama (`11434`), Native Hindsight (`8888`), FastAPI (`8000`), and React (`5173`).

To stop all IncidentIQ-owned processes cleanly:
```powershell
.\stop.ps1
```

---

## Documentation Index
- [System Architecture](docs/ARCHITECTURE.md)
- [Hindsight Integration](docs/HINDSIGHT_INTEGRATION.md)
- [Security & Reliability](docs/SECURITY.md)
- [Phase 8 Verification & Backup Report](docs/PHASE_8_REPORT.md)

## Demonstration Video
- **Official Project Demonstration Video**: *Pending — to be recorded and linked.*

## Known Limitations & Future Scope
- **CPU Inference Latency**: Local `llama3.2:latest` on CPU takes ~`55s`–`85s` per investigation; native Hindsight `reflect` exceeds `300s` on CPU.
- **Future Scope**: Enterprise observability connectors (Prometheus, Datadog, PagerDuty) and GPU-accelerated inference.
