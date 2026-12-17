# IncidentIQ AI
**Every Incident Becomes Intelligence.**

A self-improving, memory-powered AI Incident Response Agent built for **HackwithHyderabad 4.0**, powered by **Hindsight by Vectorize**, **Ollama (`llama3.2:latest`)**, **FastAPI**, and **React + TypeScript**.

## Architecture

```mermaid
flowchart LR
    UI["React + TypeScript + Framer Motion"] --> API["FastAPI Backend (:8000)"]
    API --> DB["SQLite (Incidents, Timelines, Benchmarks)"]
    API --> LLM["Ollama llama3.2:latest (:11434)"]
    API --> HS["Native Hindsight API (:8888)"]
    HS --> PG["pg0-embedded PostgreSQL"]
```

## Key Features
- **Hybrid AI Investigation**: Deterministic log parsing + local Ollama (`llama3.2`) structured root cause analysis + Hindsight historical memory recall.
- **Hindsight Persistent Memory**: Genuine `Retain`, `Recall`, and `Quick Synthesis` (`Hindsight Recall + Local AI Synthesis`) backed by `pg0-embedded` PostgreSQL.
- **Failure Memory**: Remembers unsuccessful troubleshooting attempts and warns engineers before repeating them.
- **Predictive Risk & Post-Mortems**: Normalized `0–98` operational risk scoring, service-specific preventive recommendations, and 1-click Markdown / Print-PDF post-mortems.
- **Simulation Lab & A/B Benchmarking**: 10 synthetic failure scenarios with Mode A (Without Memory) vs. Mode B (With Hindsight Memory) comparison.

## Verified Results
- **Backend Automated Suite (`pytest`)**: `14 passed`
- **Frontend Production Build (`tsc -b && vite build`)**: `0` TypeScript errors
- **Live Hindsight Recall**: `3` memories retrieved in `550 ms`
- **Live Quick Synthesis**: `17.1s` (`17,124 ms`)
- **Recorded A/B Benchmark (`BENCH-83EF5064`)**: Mode A `85.0s` vs. Mode B `66.6s` (`3` memories recalled)

## Quick Start (Windows)
From `IncidentIQ_AI/`:
```powershell
.\start.ps1
# To stop all IncidentIQ-owned processes:
.\stop.ps1
```
