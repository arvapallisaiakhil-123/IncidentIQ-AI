import re
from pathlib import Path

ALLOWED_LOG_EXTENSIONS = {".txt", ".log", ".json", ".csv"}

_SECRET_PATTERNS: list[tuple[re.Pattern[str], str]] = [
    (re.compile(r"(?i)(api[_-]?key|secret|token|password|passwd|pwd)\s*[:=]\s*['\"]?([^\s'\",;]+)['\"]?"), r"\1=[REDACTED]"),
    (re.compile(r"(?i)bearer\s+[a-zA-Z0-9\-._~+/]+=*"), "Bearer [REDACTED]"),
    (re.compile(r"(?i)(postgres|mysql|mongodb|redis)://[^:\s]+:[^@\s]+@"), r"\1://[REDACTED]:[REDACTED]@"),
    (re.compile(r"\bAIza[0-9A-Za-z\-_]{20,}\b"), "[REDACTED_API_KEY]"),
    (re.compile(r"\bsk-[0-9A-Za-z]{20,}\b"), "[REDACTED_API_KEY]"),
    (re.compile(r"\bghp_[0-9A-Za-z]{20,}\b"), "[REDACTED_TOKEN]"),
    (re.compile(r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b"), "[REDACTED_EMAIL]"),
]


def redact_secrets(text: str | None) -> str | None:
    """Redact credentials, tokens, connection strings, and emails from untrusted text."""
    if not text:
        return text
    result = text
    for pattern, replacement in _SECRET_PATTERNS:
        result = pattern.sub(replacement, result)
    return result


def validate_upload_file(filename: str, size_bytes: int, max_bytes: int) -> None:
    """Validate uploaded log file extension and size."""
    ext = Path(filename).suffix.lower()
    if ext not in ALLOWED_LOG_EXTENSIONS:
        raise ValueError(f"Unsupported file type '{ext}'. Allowed: {', '.join(sorted(ALLOWED_LOG_EXTENSIONS))}")
    if size_bytes > max_bytes:
        raise ValueError(f"File size ({size_bytes} bytes) exceeds limit ({max_bytes} bytes).")
