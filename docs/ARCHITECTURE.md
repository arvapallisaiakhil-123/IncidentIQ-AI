# IncidentIQ AI Architecture

- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS v4, Framer Motion, Recharts, Lucide Icons.
- **Backend**: FastAPI, SQLAlchemy, SQLite (`incidentiq.db`), Pydantic v2, `hindsight-client==1.3.2`.
- **Memory Engine**: Native Hindsight (`hindsight-api==1.3.2`, `pg0-embedded==0.18.1`) on `127.0.0.1:8888`.
- **Local LLM**: Ollama (`llama3.2:latest`) on `127.0.0.1:11434`.
