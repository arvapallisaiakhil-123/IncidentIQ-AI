import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { BarChart3, Download, Cpu, BrainCircuit } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Legend } from 'recharts';

interface Benchmark {
  id: string;
  incident_id: string;
  provider: string;
  model: string;
  mode_a_duration_ms: number;
  mode_b_duration_ms: number;
  mode_a_summary: string;
  mode_b_summary: string;
  recalled_count: number;
  created_at: string;
}

export const AnalyticsView: React.FC = () => {
  const [runs, setRuns] = useState<Benchmark[]>([]);

  useEffect(() => {
    fetch('/api/simulation/benchmarks').then((r) => r.json()).then(setRuns);
  }, []);

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(runs, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'incidentiq-ab-benchmarks.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="p-4 rounded-xl border border-[var(--border-strong)] bg-[var(--accent-gold)]/10 text-xs flex items-center justify-between">
        <span>
          <strong>AI Performance & Learning Analytics:</strong> Recorded A/B benchmark runs comparing Mode A (Without Memory) vs Mode B (With Hindsight Memory).
        </span>
        <button
          onClick={exportJson}
          disabled={runs.length === 0}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--accent-gold)] text-[#101010] font-semibold cursor-pointer disabled:opacity-40"
        >
          <Download className="w-3.5 h-3.5" /> Export JSON
        </button>
      </div>

      {/* Dual Synchronized Intelligence Cores */}
      <div className="grid sm:grid-cols-2 gap-4">
        <div className="p-4 rounded-2xl bg-[var(--bg-card)] gold-border-glow flex items-center gap-4">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 28, repeat: Infinity, ease: 'linear' }}
            className="w-12 h-12 rounded-full border border-dashed border-[#927344] flex items-center justify-center shrink-0"
          >
            <Cpu className="w-5 h-5 text-[#927344]" />
          </motion.div>
          <div>
            <div className="font-display font-semibold text-sm">Mode A — Without Hindsight</div>
            <div className="text-xs text-[var(--text-muted)]">Ollama llama3.2 • Current evidence only</div>
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-[var(--bg-card)] gold-border-glow flex items-center gap-4">
          <motion.div
            animate={{ rotate: -360 }}
            transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
            className="w-12 h-12 rounded-full border border-[#D9BC83] shadow-[0_0_16px_rgba(217,188,131,0.25)] flex items-center justify-center shrink-0"
          >
            <BrainCircuit className="w-5 h-5 text-[#D9BC83]" />
          </motion.div>
          <div>
            <div className="font-display font-semibold text-sm text-[var(--accent-gold)]">Mode B — With Hindsight Memory</div>
            <div className="text-xs text-[var(--text-muted)]">Ollama llama3.2 + Hindsight Recall</div>
          </div>
        </div>
      </div>

      {runs.length === 0 ? (
        <div className="p-8 rounded-2xl bg-[var(--bg-card)] gold-border-glow text-center text-xs text-[var(--text-muted)]">
          No A/B benchmark runs recorded yet. Open <strong>Simulation Lab</strong>, trigger a simulated incident, and click <strong>Run Memory A/B Comparison</strong>.
        </div>
      ) : (
        <>
          <div className="p-6 rounded-2xl bg-[var(--bg-card)] gold-border-glow">
            <h3 className="font-display font-semibold text-base mb-4 flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-[var(--accent-gold)]" />
              Investigation Latency: Without Memory (Mode A) vs With Hindsight (Mode B)
            </h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={runs.map((r) => ({
                    ...r,
                    mode_a_sec: Number((r.mode_a_duration_ms / 1000).toFixed(1)),
                    mode_b_sec: Number((r.mode_b_duration_ms / 1000).toFixed(1)),
                  }))}
                >
                  <XAxis dataKey="incident_id" stroke="#8E8774" fontSize={11} />
                  <YAxis stroke="#8E8774" fontSize={11} unit="s" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#202020',
                      borderColor: 'rgba(217,188,131,0.35)',
                      borderRadius: '10px',
                      color: '#F5F1E7',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar dataKey="mode_a_sec" name="Mode A: Without Memory (s)" fill="#927344" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="mode_b_sec" name="Mode B: With Hindsight (s)" fill="#D9BC83" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="space-y-3">
            {runs.map((r) => {
              const isInvalidFallback = r.id === 'BENCH-3018B8D0' || r.recalled_count === 0;
              return (
                <div key={r.id} className="p-4 rounded-2xl bg-[var(--bg-card)] gold-border-glow text-xs space-y-2">
                  <div className="flex flex-wrap justify-between gap-2 font-mono text-[var(--accent-gold)]">
                    <span>{r.id} • {r.incident_id} ({r.provider}/{r.model})</span>
                    <div className="flex items-center gap-2">
                      {isInvalidFallback ? (
                        <span className="px-2 py-0.5 rounded bg-[var(--status-warning)]/20 text-[var(--status-warning)]">
                          Invalid LLM Comparison (Fallback / 0 Recalled)
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded bg-[var(--status-success)]/20 text-[var(--status-success)]">
                          Valid LLM Run • {r.recalled_count} memories recalled
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="grid md:grid-cols-2 gap-3">
                    <div className="p-3 rounded-xl bg-[var(--bg-elevated)]">
                      <strong>Mode A ({(r.mode_a_duration_ms / 1000).toFixed(1)}s):</strong> {r.mode_a_summary}
                    </div>
                    <div className="p-3 rounded-xl bg-[var(--bg-elevated)]">
                      <strong>Mode B ({(r.mode_b_duration_ms / 1000).toFixed(1)}s):</strong> {r.mode_b_summary}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
};
