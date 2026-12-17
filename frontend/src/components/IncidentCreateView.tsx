import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { UploadCloud, CheckCircle2, AlertTriangle, Send } from 'lucide-react';
import { api } from '../api/client';
import type { SeverityLevel } from '../types/incident';

const SERVICES = [
  'API Gateway',
  'Load Balancer',
  'Application Server',
  'Authentication Service',
  'Payment Service',
  'Database Server',
  'Cache Service',
  'Notification Service',
];

export const IncidentCreateView: React.FC<{ onCreated: () => void }> = ({ onCreated }) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [affectedService, setAffectedService] = useState(SERVICES[0]);
  const [environment, setEnvironment] = useState('production');
  const [severity, setSeverity] = useState<SeverityLevel>('P2');
  const [errorMessage, setErrorMessage] = useState('');
  const [logs, setLogs] = useState('');
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);

  const handleFile = async (file: File) => {
    setUploading(true);
    setFeedback(null);
    try {
      const res = await api.uploadLogFile(file);
      setLogs((prev) => (prev ? `${prev}\n${res.content}` : res.content));
      setFeedback({ type: 'ok', msg: `Uploaded & secret-redacted ${res.filename} (${res.size_bytes} bytes).` });
    } catch (e) {
      setFeedback({ type: 'err', msg: e instanceof Error ? e.message : 'File upload failed' });
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    try {
      const inc = await api.createIncident({
        title,
        description,
        affected_service: affectedService,
        environment,
        severity,
        error_message: errorMessage || undefined,
        logs: logs || undefined,
      });
      setFeedback({ type: 'ok', msg: `Incident ${inc.id} created and persisted.` });
      setTitle('');
      setDescription('');
      setErrorMessage('');
      setLogs('');
      onCreated();
    } catch (err) {
      setFeedback({ type: 'err', msg: err instanceof Error ? err.message : 'Submission failed' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <motion.form
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      onSubmit={handleSubmit}
      className="p-6 rounded-2xl bg-[var(--bg-card)] gold-border-glow space-y-5 max-w-4xl"
    >
      <div>
        <h2 className="font-display font-semibold text-lg">Report New Incident</h2>
        <p className="text-xs text-[var(--text-muted)]">
          Secrets, tokens, and credentials in error messages or uploaded logs are automatically redacted.
        </p>
      </div>

      {feedback && (
        <div
          className={`p-3.5 rounded-xl text-xs flex items-center gap-2 border ${
            feedback.type === 'ok'
              ? 'border-[var(--status-success)]/40 bg-[var(--status-success)]/10 text-[var(--status-success)]'
              : 'border-[var(--status-critical)]/40 bg-[var(--status-critical)]/10 text-[var(--status-critical)]'
          }`}
        >
          {feedback.type === 'ok' ? <CheckCircle2 className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
          {feedback.msg}
        </div>
      )}

      <div className="grid sm:grid-cols-2 gap-4">
        <div className="sm:col-span-2">
          <label className="block text-xs font-medium mb-1.5">Incident Title *</label>
          <input
            required
            minLength={3}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Database connection pool exhausted on checkout"
            className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-sm focus:outline-none focus:border-[var(--accent-gold)]"
          />
        </div>

        <div>
          <label className="block text-xs font-medium mb-1.5">Affected Service *</label>
          <select
            value={affectedService}
            onChange={(e) => setAffectedService(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-sm"
          >
            {SERVICES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium mb-1.5">Severity *</label>
            <select
              value={severity}
              onChange={(e) => setSeverity(e.target.value as SeverityLevel)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-sm"
            >
              <option value="P1">P1 — Critical</option>
              <option value="P2">P2 — High</option>
              <option value="P3">P3 — Medium</option>
              <option value="P4">P4 — Low</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1.5">Environment *</label>
            <select
              value={environment}
              onChange={(e) => setEnvironment(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-sm"
            >
              <option value="production">Production</option>
              <option value="staging">Staging</option>
              <option value="development">Development</option>
            </select>
          </div>
        </div>

        <div className="sm:col-span-2">
          <label className="block text-xs font-medium mb-1.5">Description *</label>
          <textarea
            required
            minLength={5}
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe symptoms, user impact, and recent changes..."
            className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-sm focus:outline-none focus:border-[var(--accent-gold)]"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="block text-xs font-medium mb-1.5">Error Message</label>
          <input
            value={errorMessage}
            onChange={(e) => setErrorMessage(e.target.value)}
            placeholder="Paste primary error signature..."
            className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-sm font-mono focus:outline-none focus:border-[var(--accent-gold)]"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="block text-xs font-medium mb-1.5">Upload Log File (.txt, .log, .json, .csv — max 2MB)</label>
          <label
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const f = e.dataTransfer.files?.[0];
              if (f) handleFile(f);
            }}
            className="flex flex-col items-center justify-center p-5 rounded-xl border-2 border-dashed border-[var(--border-subtle)] hover:border-[var(--accent-gold)] bg-[var(--bg-elevated)]/60 cursor-pointer transition-colors"
          >
            <UploadCloud className="w-6 h-6 text-[var(--accent-gold)] mb-1.5" />
            <span className="text-xs text-[var(--text-secondary)]">
              {uploading ? 'Uploading & redacting secrets...' : 'Drag & drop log file here, or click to browse'}
            </span>
            <input
              type="file"
              accept=".txt,.log,.json,.csv"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleFile(f);
              }}
            />
          </label>
        </div>

        <div className="sm:col-span-2">
          <label className="block text-xs font-medium mb-1.5">Associated Logs</label>
          <textarea
            rows={4}
            value={logs}
            onChange={(e) => setLogs(e.target.value)}
            placeholder="Paste or upload logs..."
            className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs font-mono focus:outline-none focus:border-[var(--accent-gold)]"
          />
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-display font-semibold text-sm bg-gradient-to-r from-[#EBD9B4] via-[#D9BC83] to-[#927344] text-[#101010] hover:opacity-95 disabled:opacity-50 cursor-pointer"
        >
          <Send className="w-4 h-4" />
          {submitting ? 'Submitting...' : 'Submit Incident'}
        </button>
      </div>
    </motion.form>
  );
};
