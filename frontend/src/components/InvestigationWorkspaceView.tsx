import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  BrainCircuit,
  Play,
  RotateCcw,
  Square,
  CheckCircle2,
  XCircle,
  MessageSquare,
  Send,
  ShieldAlert,
  Sparkles,
  Wifi,
  FileCode2,
  Layers,
  AlertTriangle,
} from 'lucide-react';
import { api } from '../api/client';
import { IntelligenceCore, type CoreState } from './IntelligenceCore';
import type { Incident } from '../types/incident';

interface InvestigationResult {
  investigation_id: string;
  incident_id: string;
  provider: string;
  model: string;
  status: string;
  is_llm_backed: boolean;
  summary: string;
  severity_recommendation: string;
  severity_justification: string;
  extracted_evidence: { line_number?: number; category: string; excerpt: string; severity_signal: string }[];
  affected_services: string[];
  downstream_impact: string[];
  hypotheses: {
    title: string;
    explanation: string;
    supporting_evidence: string[];
    conflicting_evidence: string[];
    missing_information: string[];
    confidence: string;
    verification_procedure: string;
  }[];
  diagnostic_recommendations: {
    action: string;
    purpose: string;
    risk_level: string;
    verification_criteria: string;
  }[];
  resolution_recommendations: {
    action: string;
    purpose: string;
    risk_level: string;
    verification_criteria: string;
    rollback_considerations: string;
  }[];
  missing_information: string[];
  stage_events: { stage: string; status: string; timestamp: string }[];
  duration_ms: number;
  hindsight_status: string;
  created_at: string;
}

const WORKFLOW_STAGES = [
  '1. Intake & Secret Redaction',
  '2. Deterministic Log Parsing',
  '3. Service Dependency Mapping',
  '4. Root Cause Hypothesis Ranking',
  '5. Advisory Recommendations',
  '6. Engineer Verification',
];

export const InvestigationWorkspaceView: React.FC = () => {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [selectedId, setSelectedId] = useState<string>('');
  const [provider, setProvider] = useState<'gemini' | 'groq' | 'ollama'>('ollama');
  const [useMemory, setUseMemory] = useState(true);
  const [running, setRunning] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<InvestigationResult | null>(null);
  const [history, setHistory] = useState<InvestigationResult[]>([]);
  const [providerStatus, setProviderStatus] = useState<{ connected: boolean; message: string } | null>(null);
  const [testingProvider, setTestingProvider] = useState(false);
  const [question, setQuestion] = useState('');
  const [followUpAnswer, setFollowUpAnswer] = useState<string | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    api.listIncidents({ page: 1, page_size: 25 }).then((res) => {
      setIncidents(res.items);
      if (res.items.length > 0) {
        setSelectedId(res.items[0].id);
      }
    });
  }, []);

  useEffect(() => {
    if (!selectedId) return;
    setResult(null);
    setErrorMsg(null);
    setFollowUpAnswer(null);
    setFeedbackMsg(null);
    fetch(`/api/investigations/incident/${selectedId}`)
      .then((r) => (r.ok ? r.json() : []))
      .then((rows: InvestigationResult[]) => setHistory(rows))
      .catch(() => setHistory([]));
  }, [selectedId]);

  const selectedIncident = incidents.find((i) => i.id === selectedId) || null;

  const coreState: CoreState = running
    ? 'investigating'
    : errorMsg
      ? 'error'
      : result
        ? 'completed'
        : 'standby';

  const handleTestProvider = async () => {
    setTestingProvider(true);
    setProviderStatus(null);
    try {
      const res = await fetch('/api/providers/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider }),
      }).then((r) => r.json());
      setProviderStatus({ connected: Boolean(res.connected), message: res.message });
    } catch {
      setProviderStatus({ connected: false, message: 'Failed to reach backend provider test endpoint.' });
    } finally {
      setTestingProvider(false);
    }
  };

  const handleStart = async () => {
    if (!selectedId) return;
    setRunning(true);
    setErrorMsg(null);
    setFeedbackMsg(null);
    setFollowUpAnswer(null);
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await fetch('/api/investigations/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ incident_id: selectedId, provider, use_memory: useMemory }),
        signal: controller.signal,
      });
      if (!res.ok) {
        if (res.status === 404) {
          throw new Error('API endpoint unavailable (404). Restart the backend with .\\stop.ps1 then .\\start.ps1.');
        }
        if (res.status === 429) {
          throw new Error('Rate limit exceeded. Please wait or switch LLM providers.');
        }
        const err = await res.json().catch(() => ({ detail: res.statusText }));
        throw new Error(err.detail || `Investigation failed (${res.status})`);
      }
      const data: InvestigationResult = await res.json();
      setResult(data);
      setHistory((prev) => [data, ...prev]);
    } catch (err) {
      if ((err as Error).name === 'AbortError') {
        setErrorMsg('Investigation cancelled by engineer.');
      } else {
        setErrorMsg(err instanceof Error ? err.message : 'Investigation failed');
      }
    } finally {
      setRunning(false);
      abortRef.current = null;
    }
  };

  const handleCancel = () => {
    abortRef.current?.abort();
  };

  const handleFeedback = async (hypothesisTitle: string, decision: 'accepted' | 'rejected') => {
    if (!result) return;
    await fetch(`/api/investigations/${result.investigation_id}/feedback`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ hypothesis_title: hypothesisTitle, decision }),
    });
    setFeedbackMsg(`Feedback recorded: '${hypothesisTitle}' marked ${decision}.`);
  };

  const handleFollowUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!result || !question.trim()) return;
    const res = await fetch(`/api/investigations/${result.investigation_id}/followup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question }),
    }).then((r) => r.json());
    setFollowUpAnswer(res.answer);
    setQuestion('');
  };

  return (
    <div className="space-y-6">
      {/* Control Bar */}
      <div className="p-5 rounded-2xl bg-[var(--bg-card)] gold-border-glow flex flex-wrap items-end gap-4">
        <div className="flex-1 min-w-[300px]">
          <label className="block text-xs font-medium mb-1.5">Select Incident to Investigate</label>
          <select
            value={selectedId}
            onChange={(e) => setSelectedId(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-sm"
          >
            {incidents.map((inc) => (
              <option key={inc.id} value={inc.id}>
                {inc.id} — {inc.title} ({inc.severity})
              </option>
            ))}
          </select>
        </div>

        <div className="w-44">
          <label className="block text-xs font-medium mb-1.5">LLM Provider</label>
          <select
            value={provider}
            onChange={(e) => setProvider(e.target.value as 'gemini' | 'groq' | 'ollama')}
            className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-sm"
          >
            <option value="ollama">Ollama (Local)</option>
            <option value="gemini">Google Gemini</option>
            <option value="groq">Groq</option>
          </select>
        </div>

        <label className="flex items-center gap-2 px-3 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-xs cursor-pointer">
          <input
            type="checkbox"
            checked={useMemory}
            onChange={(e) => setUseMemory(e.target.checked)}
          />
          Hindsight Memory
        </label>

        <button
          onClick={handleTestProvider}
          disabled={testingProvider}
          className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] hover:border-[var(--border-strong)] text-xs cursor-pointer disabled:opacity-50"
        >
          <Wifi className="w-3.5 h-3.5 text-[var(--accent-gold)]" />
          {testingProvider ? 'Testing...' : 'Test Provider'}
        </button>

        {running ? (
          <button
            onClick={handleCancel}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-display font-semibold text-sm bg-[var(--status-critical)] text-white cursor-pointer"
          >
            <Square className="w-4 h-4" /> Cancel
          </button>
        ) : (
          <button
            onClick={handleStart}
            disabled={!selectedId}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-display font-semibold text-sm bg-gradient-to-r from-[#EBD9B4] via-[#D9BC83] to-[#927344] text-[#101010] disabled:opacity-50 cursor-pointer"
          >
            {result ? <RotateCcw className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            {result ? 'Reanalyse Incident' : 'Start AI Investigation'}
          </button>
        )}
      </div>

      {/* Provider Connectivity Feedback */}
      {providerStatus && (
        <div
          className={`px-4 py-3 rounded-xl border text-xs flex flex-wrap items-center justify-between gap-2 ${
            providerStatus.connected
              ? 'border-[var(--status-success)]/40 bg-[var(--status-success)]/10 text-[var(--status-success)]'
              : 'border-[var(--status-warning)]/40 bg-[var(--status-warning)]/10 text-[var(--status-warning)]'
          }`}
        >
          <span>
            <strong>{provider.toUpperCase()}:</strong> {providerStatus.message}
          </span>
          {!providerStatus.connected && (
            <span className="text-[11px] text-[var(--text-secondary)]">
              Add <code>{provider.toUpperCase()}_API_KEY</code> to <code>IncidentIQ_AI/backend/.env</code> and restart backend.
            </span>
          )}
        </div>
      )}

      {/* Error Banner */}
      {errorMsg && (
        <div className="p-4 rounded-xl border border-[var(--status-critical)]/40 bg-[var(--status-critical)]/10 text-xs flex items-center justify-between">
          <span className="flex items-center gap-2 text-[var(--status-critical)]">
            <AlertTriangle className="w-4 h-4" /> {errorMsg}
          </span>
          <button onClick={handleStart} className="px-3 py-1.5 rounded-lg bg-[var(--accent-gold)] text-[#101010] font-medium cursor-pointer">
            Retry
          </button>
        </div>
      )}

      {/* Standby / Active Core + Selected Incident Preview (Never Blank!) */}
      {!result && (
        <div className="grid lg:grid-cols-5 gap-6">
          {/* Left: Animated Intelligence Core & Workflow */}
          <div className="lg:col-span-3 p-6 rounded-2xl bg-[var(--bg-card)] gold-border-glow flex flex-col items-center justify-center text-center space-y-5">
            <IntelligenceCore state={coreState} />
            <div className="max-w-md space-y-1.5">
              <h2 className="font-display font-semibold text-lg">
                {running ? 'Running Hybrid AI Investigation...' : 'Ready to Investigate'}
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Select an incident and click <strong>Start AI Investigation</strong> to run secret redaction, deterministic log parsing, dependency mapping, and structured root cause analysis.
              </p>
            </div>
            <div className="grid sm:grid-cols-2 gap-2 w-full max-w-lg text-left pt-2">
              {WORKFLOW_STAGES.map((stage) => (
                <div key={stage} className="px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs text-[var(--text-secondary)]">
                  {stage}
                </div>
              ))}
            </div>
          </div>

          {/* Right: Selected Incident Preview & History */}
          <div className="lg:col-span-2 space-y-4">
            <div className="p-5 rounded-2xl bg-[var(--bg-card)] gold-border-glow space-y-3">
              <div className="flex items-center gap-2 font-display font-semibold text-sm">
                <FileCode2 className="w-4 h-4 text-[var(--accent-gold)]" />
                Selected Incident Preview
              </div>
              {selectedIncident ? (
                <div className="space-y-2.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[var(--accent-gold)]">{selectedIncident.id}</span>
                    <span className="px-2 py-0.5 rounded bg-[var(--bg-elevated)] font-mono">
                      {selectedIncident.severity} • {selectedIncident.status}
                    </span>
                  </div>
                  <div className="font-semibold text-sm">{selectedIncident.title}</div>
                  <div className="text-[var(--text-muted)]">
                    {selectedIncident.affected_service} • {selectedIncident.environment}
                  </div>
                  <p className="text-[var(--text-secondary)] leading-relaxed">{selectedIncident.description}</p>
                  {selectedIncident.logs && (
                    <pre className="p-2.5 rounded-xl bg-[var(--bg-elevated)] font-mono text-[11px] overflow-x-auto max-h-32 text-[var(--text-secondary)]">
                      {selectedIncident.logs}
                    </pre>
                  )}
                </div>
              ) : (
                <p className="text-xs text-[var(--text-muted)]">Select an incident to preview its details.</p>
              )}
            </div>

            {history.length > 0 && (
              <div className="p-5 rounded-2xl bg-[var(--bg-card)] gold-border-glow space-y-2.5">
                <div className="flex items-center gap-2 font-display font-semibold text-sm">
                  <Layers className="w-4 h-4 text-[var(--accent-gold)]" />
                  Previous Investigations ({history.length})
                </div>
                <div className="space-y-2 max-h-40 overflow-y-auto">
                  {history.map((h) => (
                    <button
                      key={h.investigation_id}
                      onClick={() => setResult(h)}
                      className="w-full text-left p-2.5 rounded-xl bg-[var(--bg-elevated)] hover:border-[var(--border-strong)] border border-[var(--border-subtle)] text-xs cursor-pointer"
                    >
                      <div className="flex justify-between font-mono text-[var(--accent-gold)]">
                        <span>{h.investigation_id}</span>
                        <span>{h.duration_ms}ms</span>
                      </div>
                      <div className="text-[var(--text-secondary)] truncate mt-0.5">{h.summary}</div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Results View */}
      {result && (
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
          <div className="grid lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 p-6 rounded-2xl bg-[var(--bg-card)] gold-border-glow space-y-3">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-xs font-medium text-[var(--accent-gold)]">
                  <Sparkles className="w-4 h-4" />
                  {result.investigation_id} • {result.is_llm_backed ? `Live LLM (${result.provider})` : 'Deterministic Fallback (No API Key)'}
                </span>
                <span className="text-xs font-mono text-[var(--text-muted)]">{result.duration_ms}ms</span>
              </div>
              <p className="text-sm leading-relaxed">{result.summary}</p>
              <div className="p-3 rounded-xl bg-[var(--bg-elevated)] text-xs flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-[var(--accent-gold)] shrink-0" />
                <span>
                  <strong>Severity {result.severity_recommendation}:</strong> {result.severity_justification}
                </span>
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-[var(--bg-card)] gold-border-glow space-y-2.5">
              <div className="flex items-center gap-2 font-display font-semibold text-sm">
                <BrainCircuit className="w-4 h-4 text-[var(--accent-gold)]" />
                Investigation Stages
              </div>
              <div className="space-y-1.5">
                {result.stage_events.map((s, idx) => (
                  <div key={idx} className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                    <span className="w-2 h-2 rounded-full bg-[var(--accent-gold)] shrink-0" />
                    <span>{s.stage}</span>
                  </div>
                ))}
              </div>
              <div className="pt-2 border-t border-[var(--border-subtle)] text-[11px] text-[var(--text-muted)]">
                Hindsight Memory: {result.hindsight_status}
              </div>
            </div>
          </div>

          {feedbackMsg && (
            <div className="p-3 rounded-xl border border-[var(--status-success)]/40 bg-[var(--status-success)]/10 text-xs text-[var(--status-success)]">
              {feedbackMsg}
            </div>
          )}

          {/* Hypotheses */}
          <div className="space-y-3">
            <h3 className="font-display font-semibold text-base">Root Cause Hypotheses</h3>
            <div className="grid md:grid-cols-2 gap-4">
              {result.hypotheses.map((h) => (
                <div key={h.title} className="p-5 rounded-2xl bg-[var(--bg-card)] gold-border-glow space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="font-display font-semibold text-sm text-[var(--accent-gold)]">{h.title}</h4>
                    <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-[var(--bg-elevated)]">
                      {h.confidence} Confidence
                    </span>
                  </div>
                  <p className="text-xs text-[var(--text-secondary)]">{h.explanation}</p>
                  <div className="text-xs">
                    <strong className="text-[var(--text-muted)]">Verification:</strong> {h.verification_procedure}
                  </div>
                  <div className="flex gap-2 pt-1">
                    <button
                      onClick={() => handleFeedback(h.title, 'accepted')}
                      className="inline-flex items-center gap-1 px-3 py-1 rounded-lg text-xs bg-[var(--status-success)]/15 text-[var(--status-success)] cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Accept
                    </button>
                    <button
                      onClick={() => handleFeedback(h.title, 'rejected')}
                      className="inline-flex items-center gap-1 px-3 py-1 rounded-lg text-xs bg-[var(--status-critical)]/15 text-[var(--status-critical)] cursor-pointer"
                    >
                      <XCircle className="w-3.5 h-3.5" /> Reject
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Evidence & Follow-Up */}
          <div className="grid lg:grid-cols-2 gap-6">
            <div className="p-5 rounded-2xl bg-[var(--bg-card)] gold-border-glow space-y-3">
              <h3 className="font-display font-semibold text-sm">Extracted Log Evidence ({result.extracted_evidence.length})</h3>
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {result.extracted_evidence.map((ev, i) => (
                  <div key={i} className="p-2.5 rounded-xl bg-[var(--bg-elevated)] text-xs font-mono">
                    <span className="text-[var(--accent-gold)]">[{ev.category}]</span> {ev.excerpt}
                  </div>
                ))}
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-[var(--bg-card)] gold-border-glow space-y-3">
              <div className="flex items-center gap-2 font-display font-semibold text-sm">
                <MessageSquare className="w-4 h-4 text-[var(--accent-gold)]" />
                Incident Follow-Up Assistant
              </div>
              <form onSubmit={handleFollowUp} className="flex gap-2">
                <input
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder="Ask: Why did you recommend this root cause?"
                  className="flex-1 px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs"
                />
                <button type="submit" className="p-2 rounded-xl bg-[var(--accent-gold)] text-[#101010] cursor-pointer">
                  <Send className="w-4 h-4" />
                </button>
              </form>
              {followUpAnswer && (
                <div className="p-3 rounded-xl bg-[var(--bg-elevated)] text-xs text-[var(--text-secondary)]">
                  {followUpAnswer}
                </div>
              )}
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
};
