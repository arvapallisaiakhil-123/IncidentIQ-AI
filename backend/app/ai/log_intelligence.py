import re
from app.schemas.investigation import EvidenceItem

_HTTP_STATUS_RE = re.compile(r"\b(50[0-4]|429|40[134])\b")
_EXCEPTION_RE = re.compile(r"\b([A-Za-z]+(?:Error|Exception|Panic|Timeout|Failure))\b")
_TIMEOUT_RE = re.compile(r"(?i)(timed?\s*out|timeout|deadline exceeded|EAI_AGAIN|connection refused)")
_RESOURCE_RE = re.compile(r"(?i)(OutOfMemoryError|OOMKilled|No space left|connection pool|max_connections|CPU throttling|99\.\d%|100%)")
_LEVEL_RE = re.compile(r"\b(FATAL|PANIC|CRITICAL|ERROR|WARN|WARNING)\b", re.IGNORECASE)


def parse_logs(logs: str | None, error_message: str | None = None) -> list[EvidenceItem]:
    """Deterministically extract structured evidence from redacted logs and error messages."""
    evidence: list[EvidenceItem] = []
    combined = []
    if error_message:
        combined.append((0, error_message))
    if logs:
        for idx, line in enumerate(logs.splitlines(), start=1):
            if line.strip():
                combined.append((idx, line.strip()))

    for line_no, text in combined[:120]:
        if _RESOURCE_RE.search(text):
            evidence.append(EvidenceItem(line_number=line_no or None, category="Resource Exhaustion", excerpt=text[:240], severity_signal="critical"))
        elif _TIMEOUT_RE.search(text):
            evidence.append(EvidenceItem(line_number=line_no or None, category="Timeout / Connectivity", excerpt=text[:240], severity_signal="high"))
        elif _HTTP_STATUS_RE.search(text):
            evidence.append(EvidenceItem(line_number=line_no or None, category="HTTP Error", excerpt=text[:240], severity_signal="high"))
        elif _EXCEPTION_RE.search(text):
            evidence.append(EvidenceItem(line_number=line_no or None, category="Exception", excerpt=text[:240], severity_signal="high"))
        elif _LEVEL_RE.search(text):
            evidence.append(EvidenceItem(line_number=line_no or None, category="Log Alert", excerpt=text[:240], severity_signal="medium"))

    return evidence[:25]
