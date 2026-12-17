# Security & Reliability

- **Secret Redaction**: API keys, Bearer tokens, DB connection strings, passwords, and emails are redacted before storage, LLM inference, and Hindsight retention.
- **Prompt Injection Defense**: Untrusted logs and recalled memories are isolated as data; AI outputs are never executed as shell commands.
- **Localhost Binding**: All services bind to `127.0.0.1` / `localhost` by default.
