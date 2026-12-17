# Hindsight Integration

IncidentIQ AI integrates `hindsight-client==1.3.2` with a native Windows Hindsight server (`127.0.0.1:8888`) backed by `pg0-embedded` PostgreSQL and local Ollama (`llama3.2:latest`).

- **Retain**: Stores verified incident root causes, resolutions, and failed attempts in `incidentiq-prod-memory`.
- **Recall**: Retrieves relevant historical experiences in `379 ms`–`1522 ms` during AI investigations.
- **Quick Synthesis**: Combines genuine Hindsight Recall with single-pass Ollama synthesis (~`17.1s`–`18.3s`).
