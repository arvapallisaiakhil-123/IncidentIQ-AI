import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, ShieldCheck, Sparkles } from 'lucide-react';

interface ServiceRisk {
  service: string;
  tier: string;
  risk_score: number;
  risk_level: string;
  total_incidents: number;
  active_incidents: number;
  p1_count: number;
  failed_attempts_recorded: number;
  breakdown?: { active: number; severity: number; frequency: number; failures: number };
}

interface RiskData {
  overall_risk_score: number;
  services_requiring_attention: number;
  recurring_service_count: number;
  methodology: string;
  service_risks: ServiceRisk[];
}

interface PreventiveRec {
  id: string;
  affected_service: string;
  observed_pattern: string;
  supporting_incident_ids: string[];
  proposed_measure: string;
  priority: string;
  expected_benefit: string;
  status?: string;
}

export const PredictiveRiskView: React.FC = () => {
  const [risk, setRisk] = useState<RiskData | null>(null);
  const [recs, setRecs] = useState<PreventiveRec[]>([]);
  const [recStatus, setRecStatus] = useState<Record<string, string>>({});

  useEffect(() => {
    fetch('/api/intelligence/risk').then((r) => r.json()).then(setRisk);
    fetch('/api/intelligence/preventive')
      .then((r) => r.json())
      .then((data: PreventiveRec[]) => {
        setRecs(data);
        const initial: Record<string, string> = {};
        data.forEach((d) => {
          if (d.status) initial[d.id] = d.status;
        });
        setRecStatus(initial);
      });
  }, []);

  const handleStatusChange = async (id: string, status: string) => {
    setRecStatus((p) => ({ ...p, [id]: status }));
    await fetch(`/api/intelligence/preventive/${id}/status`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
  };

  if (!risk) {
    return <div className="p-6 text-xs text-[var(--text-muted)]">Loading operational risk intelligence...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="p-4 rounded-xl border border-[var(--border-strong)] bg-[var(--accent-gold)]/10 text-xs">
        <strong>Evidence-Based Risk Methodology:</strong> {risk.methodology}
      </div>

      {/* Top KPIs with Animated Radial Gauge */}
      <div className="grid sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-2xl bg-[var(--bg-card)] gold-border-glow flex items-center justify-between">
          <div>
            <div className="text-xs text-[var(--text-muted)]">Overall Operational Risk</div>
            <div className="font-display text-3xl font-bold mt-2 text-[var(--accent-gold)]">
              {risk.overall_risk_score} / 100
            </div>
            <div className="text-[11px] text-[var(--text-muted)] mt-1">Heuristic Indicator</div>
          </div>
          <svg viewBox="0 0 80 80" className="w-16 h-16">
            <circle cx="40" cy="40" r="32" fill="none" stroke="rgba(217,188,131,0.18)" strokeWidth="6" />
            <motion.circle
              cx="40"
              cy="40"
              r="32"
              fill="none"
              stroke="#D9BC83"
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray={201}
              initial={{ strokeDashoffset: 201 }}
              animate={{ strokeDashoffset: 201 - (201 * Math.min(100, risk.overall_risk_score)) / 100 }}
              transition={{ duration: 1, ease: 'easeOut' }}
              transform="rotate(-90 40 40)"
            />
          </svg>
        </div>
        <div className="p-5 rounded-2xl bg-[var(--bg-card)] gold-border-glow">
          <div className="text-xs text-[var(--text-muted)] flex items-center justify-between">
            <span>Services Requiring Attention</span>
            <AlertTriangle className="w-4 h-4 text-[var(--status-warning)]" />
          </div>
          <div className="font-display text-3xl font-bold mt-2 text-[var(--status-warning)]">
            {risk.services_requiring_attention}
          </div>
        </div>
        <div className="p-5 rounded-2xl bg-[var(--bg-card)] gold-border-glow">
          <div className="text-xs text-[var(--text-muted)] flex items-center justify-between">
            <span>Recurring Incident Services</span>
            <ShieldCheck className="w-4 h-4 text-[var(--accent-gold)]" />
          </div>
          <div className="font-display text-3xl font-bold mt-2">{risk.recurring_service_count}</div>
        </div>
      </div>

      {/* Service Risk Rankings */}
      <div className="p-6 rounded-2xl bg-[var(--bg-card)] gold-border-glow space-y-3">
        <h3 className="font-display font-semibold text-base">Service-Level Risk Rankings</h3>
        <div className="space-y-2.5">
          {risk.service_risks.map((s) => (
            <motion.div
              key={s.service}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-3 text-xs"
            >
              <div>
                <div className="font-semibold text-sm">{s.service}</div>
                <div className="text-[var(--text-muted)]">
                  {s.total_incidents} total • {s.active_incidents} active • {s.p1_count} P1 • {s.failed_attempts_recorded} failed attempts
                  {s.breakdown && (
                    <span className="ml-2 font-mono text-[10px]">
                      [A:{s.breakdown.active} S:{s.breakdown.severity} F:{s.breakdown.frequency} Fail:{s.breakdown.failures}]
                    </span>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-32 h-2 rounded-full bg-[var(--bg-primary)] overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${s.risk_score}%`,
                      backgroundColor:
                        s.risk_score >= 70 ? '#E5484D' : s.risk_score >= 45 ? '#F5A524' : '#D9BC83',
                    }}
                  />
                </div>
                <span className="font-mono w-14 text-right">{s.risk_score}/100</span>
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Preventive Recommendations */}
      <div className="space-y-3">
        <h3 className="font-display font-semibold text-base flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[var(--accent-gold)]" />
          Preventive Intelligence Recommendations
        </h3>
        <div className="grid md:grid-cols-2 gap-4">
          {recs.map((r) => (
            <div key={r.id} className="p-5 rounded-2xl bg-[var(--bg-card)] gold-border-glow space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[var(--accent-gold)]">{r.affected_service}</span>
                <span className="px-2 py-0.5 rounded bg-[var(--bg-elevated)] font-mono">{r.priority}</span>
              </div>
              <div className="font-semibold text-sm">{r.proposed_measure}</div>
              <div className="text-[var(--text-secondary)]">Pattern: {r.observed_pattern}</div>
              <div className="text-[var(--text-muted)]">Supporting IDs: {r.supporting_incident_ids.join(', ')}</div>
              <div className="flex items-center gap-2 pt-1">
                {(['accepted', 'completed', 'rejected'] as const).map((st) => (
                  <button
                    key={st}
                    onClick={() => handleStatusChange(r.id, st)}
                    className={`px-2.5 py-1 rounded-lg border text-[11px] capitalize cursor-pointer ${
                      recStatus[r.id] === st
                        ? 'bg-[var(--accent-gold)] text-[#101010] border-transparent font-semibold'
                        : 'border-[var(--border-subtle)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
