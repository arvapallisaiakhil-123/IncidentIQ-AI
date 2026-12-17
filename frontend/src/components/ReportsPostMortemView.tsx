import React, { useEffect, useState } from 'react';
import { FileText, Download, Printer } from 'lucide-react';
import { api } from '../api/client';
import type { Incident } from '../types/incident';

interface PostMortemReport {
  incident_id: string;
  title: string;
  severity: string;
  status: string;
  affected_service: string;
  environment: string;
  executive_summary: string;
  verified_root_cause?: string | null;
  successful_resolution?: string | null;
  failed_attempts?: string | null;
  lessons_learned?: string | null;
  markdown: string;
  generated_at: string;
}

export const ReportsPostMortemView: React.FC = () => {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [report, setReport] = useState<PostMortemReport | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.listIncidents({ page: 1, page_size: 25 }).then((res) => {
      setIncidents(res.items);
      if (res.items.length > 0) setSelectedId(res.items[0].id);
    });
  }, []);

  const handleGenerate = async () => {
    if (!selectedId) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/intelligence/postmortem/${selectedId}`, { method: 'POST' }).then((r) =>
        r.json()
      );
      setReport(res);
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadMarkdown = () => {
    if (!report) return;
    const blob = new Blob([report.markdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${report.incident_id}-postmortem.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="p-5 rounded-2xl bg-[var(--bg-card)] gold-border-glow flex flex-wrap items-end gap-4">
        <div className="flex-1 min-w-[260px]">
          <label className="block text-xs font-medium mb-1.5">Select Incident for Post-Mortem</label>
          <select
            value={selectedId}
            onChange={(e) => setSelectedId(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-sm"
          >
            {incidents.map((inc) => (
              <option key={inc.id} value={inc.id}>
                {inc.id} — {inc.title} ({inc.status})
              </option>
            ))}
          </select>
        </div>
        <button
          onClick={handleGenerate}
          disabled={loading || !selectedId}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-display font-semibold text-sm bg-gradient-to-r from-[#EBD9B4] via-[#D9BC83] to-[#927344] text-[#101010] cursor-pointer"
        >
          <FileText className="w-4 h-4" />
          {loading ? 'Generating...' : 'Generate Post-Mortem'}
        </button>
      </div>

      {report && (
        <div className="p-6 rounded-2xl bg-[var(--bg-card)] gold-border-glow space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
            <div>
              <div className="font-mono text-xs text-[var(--accent-gold)]">{report.incident_id}</div>
              <h2 className="font-display font-bold text-lg">{report.title}</h2>
              <div className="text-xs text-[var(--text-muted)]">
                {report.affected_service} • {report.environment} • {report.severity} • {report.status}
              </div>
            </div>
            <div className="flex gap-2">
              <button
                onClick={handleDownloadMarkdown}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--border-strong)] text-xs cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> Export Markdown
              </button>
              <button
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--accent-gold)] text-[#101010] text-xs font-semibold cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" /> Print / PDF
              </button>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-4 text-xs">
            <div className="p-4 rounded-xl bg-[var(--bg-elevated)] space-y-1">
              <div className="font-semibold text-[var(--accent-gold)]">Verified Root Cause</div>
              <p className="text-[var(--text-secondary)]">
                {report.verified_root_cause || 'Pending explicit engineer verification.'}
              </p>
            </div>
            <div className="p-4 rounded-xl bg-[var(--bg-elevated)] space-y-1">
              <div className="font-semibold text-[var(--accent-gold)]">Successful Resolution</div>
              <p className="text-[var(--text-secondary)]">
                {report.successful_resolution || 'Pending resolution.'}
              </p>
            </div>
            <div className="p-4 rounded-xl bg-[var(--bg-elevated)] space-y-1">
              <div className="font-semibold text-[var(--status-critical)]">Failed Troubleshooting Attempts</div>
              <p className="text-[var(--text-secondary)]">{report.failed_attempts || 'None recorded.'}</p>
            </div>
            <div className="p-4 rounded-xl bg-[var(--bg-elevated)] space-y-1">
              <div className="font-semibold text-[var(--accent-gold)]">Lessons Learned</div>
              <p className="text-[var(--text-secondary)]">
                {report.lessons_learned || 'Pending post-incident review.'}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
