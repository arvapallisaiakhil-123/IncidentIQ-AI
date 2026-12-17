from datetime import datetime, timedelta, timezone
from sqlalchemy.orm import Session

from app.db.models import Incident, IncidentTimelineEvent, ServiceNode

SIMULATED_SERVICES = [
    ("svc-lb", "Load Balancer", "edge", "", "Simulated L7 traffic distributor"),
    ("svc-gw", "API Gateway", "edge", "svc-lb", "Simulated API routing & rate-limiting gateway"),
    ("svc-auth", "Authentication Service", "core", "svc-gw", "Simulated OAuth2/JWT token issuer"),
    ("svc-app", "Application Server", "core", "svc-gw,svc-auth", "Simulated primary business logic cluster"),
    ("svc-pay", "Payment Service", "core", "svc-app,svc-auth", "Simulated payment processing microservice"),
    ("svc-cache", "Cache Service", "data", "svc-app,svc-auth", "Simulated Redis distributed cache"),
    ("svc-db", "Database Server", "data", "svc-app,svc-pay", "Simulated PostgreSQL primary cluster"),
    ("svc-notif", "Notification Service", "async", "svc-app,svc-pay", "Simulated email/webhook dispatch worker"),
]

SCENARIO_TEMPLATES = [
    (
        "Database connection pool exhaustion",
        "Database Server",
        "P1",
        "FATAL: remaining connection slots are reserved for non-replication superuser connections",
        "HikariPool-1 - Connection is not available, request timed out after 30000ms.",
        "Unbounded connection leak in batch worker combined with max_connections=100.",
        "Increased max_connections to 250, added idleTimeout=60000ms, and patched worker session close.",
        "Restarted API pods without fixing worker leak (pool exhausted again in 12 mins).",
        "db-pool,postgres,timeout",
    ),
    (
        "API gateway timeout",
        "API Gateway",
        "P1",
        "504 Gateway Time-out: upstream timed out (110: Connection timed out)",
        "upstream_response_time=60.002s status=504 route=/v2/checkout",
        "Downstream Payment Service thread starvation caused gateway proxy read timeout.",
        "Enabled circuit breaker on /v2/checkout and tuned upstream_read_timeout to 15s.",
        "Increased gateway timeout to 120s (worsened cascading queue buildup).",
        "gateway,504,timeout",
    ),
    (
        "Application memory leak",
        "Application Server",
        "P2",
        "java.lang.OutOfMemoryError: Java heap space",
        "GC overhead limit exceeded; heap usage 99.4% before pod OOMKilled (exit 137).",
        "Unbounded in-memory cache map retaining request payloads across retries.",
        "Replaced unbounded HashMap with LRU cache (maxSize=5000) and rolling restarted pods.",
        "Increased container memory limit from 2Gi to 4Gi (delayed OOM by 3 hours).",
        "oom,memory-leak,heap",
    ),
    (
        "High CPU utilization",
        "Application Server",
        "P2",
        "CPU throttling alert: 98.7% sustained utilization across 6 replicas",
        "perf_events: regex_match_backtrack consuming 84% CPU on /api/v1/search",
        "Catastrophic regex backtracking on malformed user query input.",
        "Replaced vulnerable regex with linear-time parser and added query length validation.",
        "Scaled horizontal pod autoscaler to max replicas (cost spike, latency remained high).",
        "cpu,regex,performance",
    ),
    (
        "Disk space exhaustion",
        "Database Server",
        "P1",
        "PANIC: could not write to file pg_wal/000000010000004A: No space left on device",
        "df -h /var/lib/postgresql/data -> 100% used (500G/500G)",
        "Unrotated WAL archive segments accumulated after backup target became unreachable.",
        "Cleared stale WAL segments after verifying basebackup and enabled automated logrotate.",
        "Deleted application temp logs on /tmp (did not free /var/lib/postgresql).",
        "disk,wal,storage",
    ),
    (
        "DNS resolution problems",
        "Load Balancer",
        "P2",
        "getaddrinfo EAI_AGAIN auth.internal.cluster.local",
        "CoreDNSSERVFAIL rate > 18% on kube-dnsUDP:53",
        "CoreDNS pod memory limit hit during traffic surge, dropping UDP DNS queries.",
        "Scaled CoreDNS replicas to 4, enabled NodeLocal DNSCache.",
        "Flushed application DNS cache only (resolved briefly for 2 minutes).",
        "dns,coredns,network",
    ),
    (
        "Deployment configuration errors",
        "Payment Service",
        "P1",
        "CrashLoopBackOff: Missing required env var STRIPE_WEBHOOK_SECRET",
        "ConfigMap v42 mounted without secretKeyRef; container exited with code 1.",
        "Helm chart values override omitted secret reference during v2.14.0 release.",
        "Rolled back Helm release to v2.13.9 and added CI schema validation for ConfigMaps.",
        "Manually patched running pod env (overwritten by ReplicaSet controller).",
        "deployment,config,helm",
    ),
    (
        "Cache service failures",
        "Cache Service",
        "P2",
        "MISCONF Redis is configured to save RDB snapshots, but is currently not able to persist on disk",
        "READONLY You can't write against a read only replica / RDB bgsave failed.",
        "Redis RDB snapshot failed due to vm.overcommit_memory=0 on host node.",
        "Set vm.overcommit_memory=1 on cache node and switched persistence to AOF everysec.",
        "Flushed Redis keys (data loss on session store, error persisted on next bgsave).",
        "redis,cache,persistence",
    ),
    (
        "Authentication service failures",
        "Authentication Service",
        "P1",
        "JWKS verification failed: kid 'key-2026-12' not found in public keyset",
        "401 Unauthorized spike across all downstream services (error_rate=42%).",
        "Asymmetric key rotation published new private key before JWKS endpoint cache expired.",
        "Purged CDN/API Gateway JWKS cache and enforced 15-minute overlap window on key rotation.",
        "Restarted Application Server pods (stale JWKS remained cached at API Gateway).",
        "auth,jwt,jwks",
    ),
    (
        "Application dependency failures",
        "Notification Service",
        "P3",
        "SMTPConnectError: 421 4.7.0 Too many concurrent connections from this IP",
        "Dead-letter queue depth reached 14,200 messages.",
        "Upstream email relay rate-limited burst of password-reset notifications.",
        "Implemented exponential backoff with jitter and token-bucket rate limiter (50 msg/sec).",
        "Increased worker concurrency from 10 to 50 (triggered immediate IP block).",
        "dependency,smtp,queue",
    ),
]


def seed_database(db: Session) -> dict[str, int]:
    """Idempotently seed simulated services and 52 synthetic incidents."""
    services_created = 0
    for svc_id, name, tier, deps, desc in SIMULATED_SERVICES:
        if not db.query(ServiceNode).filter(ServiceNode.id == svc_id).first():
            db.add(
                ServiceNode(
                    id=svc_id,
                    name=name,
                    tier=tier,
                    status="healthy",
                    depends_on=deps,
                    description=desc,
                    is_simulated=True,
                )
            )
            services_created += 1

    existing_count = db.query(Incident).count()
    incidents_created = 0
    if existing_count == 0:
        now = datetime.now(timezone.utc)
        for idx in range(1, 53):
            tpl = SCENARIO_TEMPLATES[(idx - 1) % len(SCENARIO_TEMPLATES)]
            title_base, service, severity, err_msg, log_line, root_cause, resolution, failed, tags = tpl
            detected = now - timedelta(days=(53 - idx) // 4, hours=(idx * 3) % 24)
            is_resolved = idx <= 46
            status = "Resolved" if is_resolved else ("Investigating" if idx <= 50 else "Detected")
            resolved_at = detected + timedelta(minutes=25 + (idx * 7) % 95) if is_resolved else None
            investigated_at = detected + timedelta(minutes=5) if status != "Detected" else None

            inc_id = f"INC-SYN-{idx:03d}"
            inc = Incident(
                id=inc_id,
                title=f"[Synthetic] {title_base} #{idx}",
                description=f"Synthetic demonstration incident #{idx} simulating {title_base.lower()} on {service}.",
                affected_service=service,
                environment="staging" if idx % 4 == 0 else "production",
                severity=severity,
                status=status,
                error_message=err_msg,
                logs=f"{detected.isoformat()} ERROR [{service}] {log_line}",
                detected_at=detected,
                investigated_at=investigated_at,
                resolved_at=resolved_at,
                suspected_root_cause=root_cause if status != "Detected" else None,
                verified_root_cause=root_cause if is_resolved else None,
                resolution_steps=resolution if is_resolved else None,
                failed_attempts=failed if is_resolved else None,
                engineer_feedback="Verified in synthetic dataset." if is_resolved else None,
                lessons_learned=f"Monitor {service} saturation metrics proactively." if is_resolved else None,
                tags=f"synthetic,{tags}",
                is_synthetic=True,
                is_archived=False,
            )
            db.add(inc)
            db.add(
                IncidentTimelineEvent(
                    incident_id=inc_id,
                    event_type="Incident Detected",
                    description=f"Synthetic incident registered on {service} ({severity}).",
                    actor="Synthetic Seeder",
                    timestamp=detected,
                )
            )
            if is_resolved and resolved_at:
                db.add(
                    IncidentTimelineEvent(
                        incident_id=inc_id,
                        event_type="Resolution Attempted (Failed)",
                        description=failed,
                        actor="Engineer",
                        is_failed_attempt=True,
                        timestamp=detected + timedelta(minutes=12),
                    )
                )
                db.add(
                    IncidentTimelineEvent(
                        incident_id=inc_id,
                        event_type="Incident Resolved",
                        description=f"Verified root cause: {root_cause}",
                        actor="Engineer",
                        timestamp=resolved_at,
                    )
                )
            incidents_created += 1

    db.commit()
    return {"services_created": services_created, "incidents_created": incidents_created}
