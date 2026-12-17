import React, { useCallback, useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, ChevronLeft, ChevronRight, X, CheckCircle2, RotateCcw, Archive, Plus } from 'lucide-react';
import { api } from '../api/client';
import type { Incident } from '../types/incident';

export const IncidentHistoryView: React.FC = () => {
  const [items, setItems] = useState<Incident[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState('');
  const [severity, setSeverity] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Incident | null>(null);

  // Timeline & resolution inputs
  const [noteText, setNoteText] = useState('');
  const [isFailedAttempt, setIsFailedAttempt] = useState(false);
  const [rootCause, setRootCause] = useState('');
  const [resolutionSteps, setResolutionSteps] = useState('');

  const fetchList = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.listIncidents({
        search: search || undefined,
        severity: severity || undefined,
        status: statusFilter || undefined,
        page,
        page_size: 10,
      });
      setItems(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } finally {
      setLoading(false);
    }
  }, [search, severity, statusFilter, page]);

  useEffect(() => {
    fetchList();
  }, [fetchList]);

  const refreshSelected = async (id: string) => {
    const fresh = await api.getIncident(id);
    setSelected(fresh);
    fetchList();
  };

  const handleAddTimeline = async () => {
    if (!selected || !noteText.trim()) return;
    await api.addTimelineEvent(selected.id, {
      event_type: isFailedAttempt ? 'Resolution Attempted (Failed)' : 'Investigation Note',
      description: noteText.trim(),
      actor: 'Engineer',
      is_failed_attempt: isFailedAttempt,
    });
    setNoteText('');
    setIsFailedAttempt(false);
    await refreshSelected(selected.id);
  };

  const handleResolve = async () => {
    if (!selected || !rootCause.trim() || !resolutionSteps.trim()) return;
    await api.resolveIncident(selected.id, {
      verified_root_cause: rootCause.trim(),
      resolution_steps: resolutionSteps.trim(),
    });
    setRootCause('');
    setResolutionSteps('');
    await refreshSelected(selected.id);
  };

  const handleReopen = async () => {
    if (!selected) return;
    await api.reopenIncident(selected.id);
    await refreshSelected(selected.id);
  };

  const handleArchive = async () => {
    if (!selected) return;
    await api.archiveIncident(selected.id);
    setSelected(null);
    fetchList();
  };

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="p-4 rounded-2xl bg-[var(--bg-card)] gold-border-glow flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="Search ID, title, service, error..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-sm focus:outline-none focus:border-[var(--accent-gold)]"
          />
        </div>
        <select
          value={severity}
          onChange={(e) => {
            setPage(1);
            setSeverity(e.target.value);
          }}
          className="px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-sm"
        >
          <option value="">All Severities</option>
          <option value="P1">P1 — Critical</option>
          <option value="P2">P2 — High</option>
          <option value="P3">P3 — Medium</option>
          <option value="P4">P4 — Low</option>
        </select>
        <select
          value={statusFilter}
          onChange={(e) => {
            setPage(1);
            setStatusFilter(e.target.value);
          }}
          className="px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-sm"
        >
          <option value="">All Statuses</option>
          <option value="Detected">Detected</option>
          <option value="Investigating">Investigating</option>
          <option value="Awaiting Verification">Awaiting Verification</option>
          <option value="Resolved">Resolved</option>
          <option value="Closed">Closed</option>
        </select>
        <span className="text-xs text-[var(--text-muted)] ml-auto">{total} incidents</span>
      </div>

      {/* Table */}
      <div className="rounded-2xl bg-[var(--bg-card)] gold-border-glow overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[var(--border-subtle)] text-xs text-[var(--text-muted)]">
            <tr>
              <th className="p-4">ID</th>
              <th className="p-4">Title</th>
              <th className="p-4">Service</th>
              <th className="p-4">Severity</th>
              <th className="p-4">Status</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={5} className="p-8 text-center text-xs text-[var(--text-muted)]">
                  Loading incidents...
                </td>
              </tr>
            ) : items.length === 0 ? (
              <tr>
                <td colSpan={5} className="p-8 text-center text-xs text-[var(--text-muted)]">
                  No incidents match the current filters.
                </td>
              </tr>
            ) : (
              items.map((inc) => (
                <tr
                  key={inc.id}
                  onClick={() => refreshSelected(inc.id)}
                  className="border-b border-[var(--border-subtle)]/60 hover:bg-[var(--bg-elevated)]/70 cursor-pointer transition-colors"
                >
                  <td className="p-4 font-mono text-xs text-[var(--accent-gold)]">{inc.id}</td>
                  <td className="p-4 font-medium">{inc.title}</td>
                  <td className="p-4 text-xs text-[var(--text-secondary)]">{inc.affected_service}</td>
                  <td className="p-4">
                    <span
                      className={`text-xs font-mono px-2 py-0.5 rounded ${
                        inc.severity === 'P1'
                          ? 'bg-[var(--status-critical)]/20 text-[var(--status-critical)]'
                          : inc.severity === 'P2'
                            ? 'bg-[var(--status-warning)]/20 text-[var(--status-warning)]'
                            : 'bg-[var(--accent-gold)]/15 text-[var(--accent-gold)]'
                      }`}
                    >
                      {inc.severity}
                    </span>
                  </td>
                  <td className="p-4 text-xs">{inc.status}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between text-xs">
        <span className="text-[var(--text-muted)]">
          Page {page} of {totalPages}
        </span>
        <div className="flex gap-2">
          <button
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
            className="p-2 rounded-lg border border-[var(--border-subtle)] disabled:opacity-40 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="p-2 rounded-lg border border-[var(--border-subtle)] disabled:opacity-40 cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Detail Drawer */}
      <AnimatePresence>
        {selected && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/60 flex justify-end"
            onClick={() => setSelected(null)}
          >
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 260 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-xl bg-[var(--bg-secondary)] border-l border-[var(--border-strong)] h-full overflow-y-auto p-6 space-y-5"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="font-mono text-xs text-[var(--accent-gold)]">{selected.id}</div>
                  <h3 className="font-display font-bold text-lg">{selected.title}</h3>
                  <div className="text-xs text-[var(--text-muted)] mt-1">
                    {selected.affected_service} • {selected.environment} • {selected.severity} • {selected.status}
                  </div>
                </div>
                <button onClick={() => setSelected(null)} className="p-1.5 rounded-lg hover:bg-[var(--bg-elevated)] cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <p className="text-sm text-[var(--text-secondary)]">{selected.description}</p>

              {selected.error_message && (
                <div className="p-3 rounded-xl bg-[var(--bg-elevated)] font-mono text-xs text-[var(--status-critical)]">
                  {selected.error_message}
                </div>
              )}

              {/* Actions */}
              <div className="flex flex-wrap gap-2">
                {selected.status === 'Resolved' || selected.status === 'Closed' ? (
                  <button onClick={handleReopen} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs border border-[var(--border-strong)] cursor-pointer">
                    <RotateCcw className="w-3.5 h-3.5" /> Reopen
                  </button>
                ) : null}
                <button onClick={handleArchive} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs border border-[var(--status-critical)]/40 text-[var(--status-critical)] cursor-pointer">
                  <Archive className="w-3.5 h-3.5" /> Archive
                </button>
              </div>

              {/* Timeline */}
              <div className="space-y-3 pt-2 border-t border-[var(--border-subtle)]">
                <h4 className="font-display font-semibold text-sm">Investigation Timeline</h4>
                <div className="space-y-2.5">
                  {selected.timeline_events.map((ev) => (
                    <div
                      key={ev.id}
                      className={`p-3 rounded-xl border text-xs ${
                        ev.is_failed_attempt
                          ? 'border-[var(--status-critical)]/40 bg-[var(--status-critical)]/10'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]'
                      }`}
                    >
                      <div className="flex justify-between font-medium">
                        <span>{ev.event_type}</span>
                        <span className="text-[var(--text-muted)] font-mono">
                          {new Date(ev.timestamp).toLocaleString()}
                        </span>
                      </div>
                      <p className="text-[var(--text-secondary)] mt-1">{ev.description}</p>
                    </div>
                  ))}
                </div>

                {/* Add Timeline Note */}
                <div className="space-y-2 pt-2">
                  <input
                    value={noteText}
                    onChange={(e) => setNoteText(e.target.value)}
                    placeholder="Record troubleshooting step or note..."
                    className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs"
                  />
                  <div className="flex items-center justify-between">
                    <label className="flex items-center gap-2 text-xs cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isFailedAttempt}
                        onChange={(e) => setIsFailedAttempt(e.target.checked)}
                      />
                      Mark as failed troubleshooting attempt
                    </label>
                    <button
                      onClick={handleAddTimeline}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[var(--accent-gold)] text-[#101010] text-xs font-medium cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Step
                    </button>
                  </div>
                </div>
              </div>

              {/* Resolve Form */}
              {selected.status !== 'Resolved' && selected.status !== 'Closed' && (
                <div className="space-y-2.5 pt-3 border-t border-[var(--border-subtle)]">
                  <h4 className="font-display font-semibold text-sm">Resolve Incident</h4>
                  <input
                    value={rootCause}
                    onChange={(e) => setRootCause(e.target.value)}
                    placeholder="Verified root cause..."
                    className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs"
                  />
                  <input
                    value={resolutionSteps}
                    onChange={(e) => setResolutionSteps(e.target.value)}
                    placeholder="Successful resolution steps..."
                    className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs"
                  />
                  <button
                    onClick={handleResolve}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--status-success)] text-white text-xs font-medium cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Mark Resolved
                  </button>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
