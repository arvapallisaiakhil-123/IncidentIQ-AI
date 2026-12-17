import React, { useEffect, useState } from 'react';
import { FlaskConical, Play, Sparkles, Terminal } from 'lucide-react';
import type { Incident } from '../types/incident';

interface Scenario {
  index: number;
  title: string;
  affected_service: string;
  severity: string;
  error_message: string;
  sample_log: string;
}

export const SimulationLabView: React.FC<{ onNavigateInvestigation: () => void }> = ({
  onNavigateInvestigation,
}) => {
  const [scenarios, setScenarios] = useState<Scenario[]>([]);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [env, setEnv] = useState('staging');
  const [triggered, setTriggered] = useState<Incident | null>(null);
  const [abResult, setAbResult] = useState<any | null>(null);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    fetch('/api/simulation/scenarios').then((r) => r.json()).then(setScenarios);
  }, []);

  const current = scenarios[selectedIdx];

  const handleTrigger = async () => {
    setRunning(true);
    setAbResult(null);
    try {
      const inc = await fetch('/api/simulation/trigger', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ scenario_index: selectedIdx, environment: env }),
      }).then((r) => r.json());
      setTriggered(inc);
    } finally {
      setRunning(false);
    }
  };

  const handleABCompare = async () => {
    if (!triggered) return;
    setRunning(true);
    try {
      const res = await fetch('/api/simulation/ab-compare', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ incident_id: triggered.id, provider: 'ollama' }),
      }).then((r) => r.json());
      setAbResult(res);
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="p-4 rounded-xl border border-[var(--border-strong)] bg-[var(--accent-gold)]/10 text-xs">
        <strong>Isolated Simulation Lab:</strong> Trigger synthetic incidents safely without affecting real infrastructure. Use <strong>Run A/B Comparison</strong> to compare Ollama without memory vs. Ollama with Hindsight memory.
      </div>

      {/* Scenario Selector */}
      <div className="p-5 rounded-2xl bg-[var(--bg-card)] gold-border-glow flex flex-wrap items-end gap-4">
        <div className="flex-1 min-w-[260px]">
          <label className="block text-xs font-medium mb-1.5">Select Synthetic Scenario</label>
          <select
            value={selectedIdx}
            onChange={(e) => setSelectedIdx(Number(e.target.value))}
            className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-sm"
          >
            {scenarios.map((s) => (
              <option key={s.index} value={s.index}>
                {s.title} ({s.affected_service} • {s.severity})
              </option>
            ))}
          </select>
        </div>

        <div className="w-40">
          <label className="block text-xs font-medium mb-1.5">Environment</label>
          <select
            value={env}
            onChange={(e) => setEnv(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-sm"
          >
            <option value="staging">Staging</option>
            <option value="production">Production (Sim)</option>
          </select>
        </div>

        <button
          onClick={handleTrigger}
          disabled={running}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-display font-semibold text-sm bg-gradient-to-r from-[#EBD9B4] via-[#D9BC83] to-[#927344] text-[#101010] cursor-pointer disabled:opacity-50"
        >
          <FlaskConical className="w-4 h-4" />
          Trigger Simulated Incident
        </button>
      </div>

      {/* Live Synthetic Log Terminal */}
      {current && (
        <div className="p-5 rounded-2xl bg-[var(--bg-card)] gold-border-glow space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-[var(--accent-gold)]">
            <Terminal className="w-4 h-4" />
            Simulated Telemetry Preview
          </div>
          <pre className="p-3 rounded-xl bg-[#101010] text-[#EBD9B4] font-mono text-xs overflow-x-auto">
            {`ERROR [${current.affected_service}] ${current.error_message}\nLOG: ${current.sample_log}`}
          </pre>
        </div>
      )}

      {/* Triggered Incident Actions */}
      {triggered && (
        <div className="p-5 rounded-2xl bg-[var(--bg-card)] gold-border-glow space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="font-mono text-xs text-[var(--accent-gold)]">{triggered.id}</div>
              <div className="font-display font-semibold text-base">{triggered.title}</div>
            </div>
            <div className="flex gap-2">
              <button
                onClick={onNavigateInvestigation}
                className="px-3.5 py-2 rounded-xl border border-[var(--border-strong)] text-xs font-semibold cursor-pointer"
              >
                Open in AI Investigation
              </button>
              <button
                onClick={handleABCompare}
                disabled={running}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--accent-gold)] text-[#101010] text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                <Play className="w-3.5 h-3.5" />
                {running ? 'Running A/B...' : 'Run Memory A/B Comparison'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* A/B Comparison Result */}
      {abResult && (
        <div className="grid md:grid-cols-2 gap-4">
          <div className="p-5 rounded-2xl bg-[var(--bg-card)] gold-border-glow space-y-2 text-xs">
            <div className="font-semibold text-[var(--text-muted)]">Mode A — Without Hindsight Memory</div>
            <div className="font-mono text-[11px]">{abResult.mode_a_without_memory.duration_ms}ms</div>
            <p className="text-[var(--text-secondary)]">{abResult.mode_a_without_memory.summary}</p>
          </div>
          <div className="p-5 rounded-2xl bg-[var(--bg-card)] gold-border-glow space-y-2 text-xs">
            <div className="font-semibold text-[var(--accent-gold)] flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" /> Mode B — With Hindsight Memory
            </div>
            <div className="font-mono text-[11px]">
              {abResult.mode_b_with_memory.duration_ms}ms • {abResult.mode_b_with_memory.recalled_memories?.length ?? 0} memories recalled
            </div>
            <p className="text-[var(--text-secondary)]">{abResult.mode_b_with_memory.summary}</p>
          </div>
        </div>
      )}
    </div>
  );
};
