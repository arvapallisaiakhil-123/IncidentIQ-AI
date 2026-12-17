import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  BrainCircuit,
  Database,
  Search,
  Sparkles,
  RefreshCw,
  AlertTriangle,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  ChevronRight,
} from 'lucide-react';

interface MemoryNode {
  id: string;
  label: string;
  category: 'incident' | 'service' | 'failure';
  detail: string;
}

interface MemoryEdge {
  source: string;
  target: string;
  label: string;
}

interface OverviewData {
  health: { connected: boolean; url: string; bank_id: string; error?: string };
  graph: { verified_count: number; nodes: MemoryNode[]; edges: MemoryEdge[] };
}

const SUGGESTED_QUERIES = [
  'HikariPool connection timeout Database Server',
  '504 Gateway Time-out API Gateway',
  'OutOfMemoryError Java heap space',
];

export const HindsightMemoryView: React.FC = () => {
  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [expandedServiceId, setExpandedServiceId] = useState<string | null>(null);
  const [selectedNode, setSelectedNode] = useState<MemoryNode | null>(null);
  const [zoom, setZoom] = useState(1);
  const [query, setQuery] = useState('');
  const [recallResults, setRecallResults] = useState<{ text: string; type: string }[]>([]);
  const [recallSearched, setRecallSearched] = useState(false);
  const [recallDuration, setRecallDuration] = useState<number | null>(null);
  const [reflectMode, setReflectMode] = useState<'quick' | 'native'>('quick');
  const [reflection, setReflection] = useState<{
    label: string;
    synthesis: string;
    duration_ms?: number;
    recalled_count?: number;
    sources?: string[];
  } | null>(null);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [syncMsg, setSyncMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const abortRef = React.useRef<AbortController | null>(null);

  useEffect(() => {
    if (!loading) {
      setElapsedSec(0);
      return;
    }
    const timer = setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, [loading]);

  const handleSync = async () => {
    setLoading(true);
    setSyncMsg(null);
    try {
      const res = await fetch('/api/memory/seed-historical?limit=3', { method: 'POST' }).then((r) => r.json());
      setSyncMsg(`Retained ${res.processed ?? 0} verified incidents into Hindsight.`);
      await loadOverview();
    } finally {
      setLoading(false);
    }
  };

  const loadOverview = async () => {
    const res = await fetch('/api/memory/overview').then((r) => r.json());
    setOverview(res);
  };

  useEffect(() => {
    loadOverview();
  }, []);

  const handleRecall = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    setLoading(true);
    try {
      const res = await fetch('/api/memory/recall', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query, limit: 5 }),
      }).then((r) => r.json());
      setRecallResults(res.memories || []);
      setRecallSearched(true);
      setRecallDuration(res.duration_ms ?? null);
    } finally {
      setLoading(false);
    }
  };

  const handleReflect = async () => {
    setLoading(true);
    setReflection(null);
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      const res = await fetch('/api/memory/reflect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: query.trim() || 'Summarize recurring root causes and failed troubleshooting attempts.',
          mode: reflectMode,
        }),
        signal: controller.signal,
      }).then((r) => r.json());
      setReflection(res);
    } catch (err) {
      if ((err as Error).name === 'AbortError') {
        setReflection({ label: 'Cancelled', synthesis: 'Reflection request cancelled by user.' });
      }
    } finally {
      setLoading(false);
      abortRef.current = null;
    }
  };

  const allNodes = overview?.graph.nodes || [];
  const allEdges = overview?.graph.edges || [];
  const serviceNodes = allNodes.filter((n) => n.category === 'service');

  // Position service clusters evenly around the central Hindsight Core
  const cx = 360;
  const cy = 230;
  const svcRadius = 145;

  const positionedServices = serviceNodes.map((svc, idx) => {
    const angle = (idx / Math.max(1, serviceNodes.length)) * Math.PI * 2 - Math.PI / 2;
    return {
      ...svc,
      x: cx + Math.cos(angle) * svcRadius,
      y: cy + Math.sin(angle) * svcRadius,
      angle,
    };
  });

  // Expand incidents & failed attempts only for the currently selected service cluster
  const expandedChildren: (MemoryNode & { x: number; y: number; parentX: number; parentY: number; edgeLabel: string })[] = [];
  if (expandedServiceId) {
    const parentSvc = positionedServices.find((s) => s.id === expandedServiceId);
    if (parentSvc) {
      const linkedIncidentIds = allEdges
        .filter((e) => e.target === expandedServiceId && e.label === 'affected')
        .map((e) => e.source)
        .slice(0, 5);

      linkedIncidentIds.forEach((incId, idx) => {
        const incNode = allNodes.find((n) => n.id === incId);
        if (!incNode) return;
        const spread = (idx - (linkedIncidentIds.length - 1) / 2) * 0.32;
        const a = parentSvc.angle + spread;
        const ix = cx + Math.cos(a) * 235;
        const iy = cy + Math.sin(a) * 205;
        expandedChildren.push({
          ...incNode,
          x: ix,
          y: iy,
          parentX: parentSvc.x,
          parentY: parentSvc.y,
          edgeLabel: 'affected',
        });
      });
    }
  }

  const relatedIncidentsForSelected =
    selectedNode?.category === 'service'
      ? allEdges
          .filter((e) => e.target === selectedNode.id && e.label === 'affected')
          .map((e) => allNodes.find((n) => n.id === e.source))
          .filter(Boolean) as MemoryNode[]
      : [];

  return (
    <div className="space-y-6">
      {/* Status Header */}
      <div className="p-4 rounded-xl border border-[var(--border-strong)] bg-[var(--accent-gold)]/10 text-xs sm:text-sm flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <BrainCircuit className="w-4 h-4 text-[var(--accent-gold)]" />
          <span>
            <strong>Hindsight Persistent Memory:</strong>{' '}
            {overview?.health.connected
              ? `Connected (${overview.health.url} • Bank: ${overview.health.bank_id})`
              : `Disconnected (${overview?.health.error || 'Unavailable'})`}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleSync}
            disabled={loading}
            className="px-3 py-1.5 rounded-lg bg-[var(--accent-gold)] text-[#101010] text-xs font-semibold cursor-pointer disabled:opacity-50"
          >
            Sync to Hindsight
          </button>
          <button
            onClick={loadOverview}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] text-xs cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>
        </div>
      </div>
      {syncMsg && (
        <div className="px-4 py-2 rounded-xl bg-[var(--status-success)]/10 border border-[var(--status-success)]/40 text-xs text-[var(--status-success)]">
          {syncMsg}
        </div>
      )}

      {/* Hierarchical Memory Network + Inspector */}
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 p-5 rounded-2xl bg-[var(--bg-card)] gold-border-glow relative overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div>
              <h3 className="font-display font-semibold text-base">
                Hierarchical Memory Network ({overview?.graph.verified_count ?? 0} verified incidents)
              </h3>
              <p className="text-[11px] text-[var(--text-muted)]">
                Click a service cluster to expand/collapse its verified incidents.
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <button onClick={() => setZoom((z) => Math.min(1.35, z + 0.15))} className="p-1.5 rounded-lg border border-[var(--border-subtle)] cursor-pointer" aria-label="Zoom in">
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <button onClick={() => setZoom((z) => Math.max(0.75, z - 0.15))} className="p-1.5 rounded-lg border border-[var(--border-subtle)] cursor-pointer" aria-label="Zoom out">
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => {
                  setZoom(1);
                  setExpandedServiceId(null);
                }}
                className="p-1.5 rounded-lg border border-[var(--border-subtle)] cursor-pointer"
                aria-label="Reset graph"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="overflow-auto">
            <svg
              viewBox="0 0 720 460"
              className="w-full h-[390px] transition-transform duration-200"
              style={{ transform: `scale(${zoom})`, transformOrigin: 'center center' }}
            >
              {/* Rotating rings around central Hindsight Core */}
              <motion.circle
                cx={cx}
                cy={cy}
                r="52"
                fill="none"
                stroke="rgba(217,188,131,0.3)"
                strokeDasharray="4 6"
                animate={{ rotate: 360 }}
                transition={{ duration: 36, repeat: Infinity, ease: 'linear' }}
                style={{ transformOrigin: `${cx}px ${cy}px` }}
              />
              <motion.circle
                cx={cx}
                cy={cy}
                r="145"
                fill="none"
                stroke="rgba(217,188,131,0.14)"
                animate={{ rotate: -360 }}
                transition={{ duration: 60, repeat: Infinity, ease: 'linear' }}
                style={{ transformOrigin: `${cx}px ${cy}px` }}
              />

              {/* Curved connections from Core to Service Clusters */}
              {positionedServices.map((svc) => (
                <line
                  key={`core-${svc.id}`}
                  x1={cx}
                  y1={cy}
                  x2={svc.x}
                  y2={svc.y}
                  stroke={expandedServiceId === svc.id ? 'rgba(217,188,131,0.65)' : 'rgba(217,188,131,0.25)'}
                  strokeWidth={expandedServiceId === svc.id ? '2' : '1.2'}
                />
              ))}

              {/* Expanded Incident Edges */}
              {expandedChildren.map((ch) => (
                <line
                  key={`edge-${ch.id}`}
                  x1={ch.parentX}
                  y1={ch.parentY}
                  x2={ch.x}
                  y2={ch.y}
                  stroke="rgba(235,217,180,0.45)"
                  strokeWidth="1.2"
                  strokeDasharray="3 3"
                />
              ))}

              {/* Central Hindsight Core */}
              <g transform={`translate(${cx}, ${cy})`}>
                <circle r="34" fill="#202020" stroke="#D9BC83" strokeWidth="2.5" />
                <text y="3" textAnchor="middle" fill="#EBD9B4" fontSize="10" fontWeight="700">
                  HINDSIGHT
                </text>
              </g>

              {/* Service Cluster Nodes */}
              {positionedServices.map((svc) => {
                const isExpanded = expandedServiceId === svc.id;
                return (
                  <g
                    key={svc.id}
                    transform={`translate(${svc.x}, ${svc.y})`}
                    onClick={() => {
                      setExpandedServiceId(isExpanded ? null : svc.id);
                      setSelectedNode(svc);
                    }}
                    className="cursor-pointer"
                  >
                    <circle
                      r={isExpanded ? 20 : 16}
                      fill="#202020"
                      stroke={isExpanded ? '#EBD9B4' : '#D9BC83'}
                      strokeWidth={isExpanded ? 2.5 : 1.8}
                    />
                    <text y="30" textAnchor="middle" fill="currentColor" fontSize="10" fontWeight="600">
                      {svc.label}
                    </text>
                  </g>
                );
              })}

              {/* Expanded Incident Nodes */}
              {expandedChildren.map((ch) => (
                <g
                  key={ch.id}
                  transform={`translate(${ch.x}, ${ch.y})`}
                  onClick={() => setSelectedNode(ch)}
                  className="cursor-pointer"
                >
                  <circle r="11" fill="#101010" stroke="#EBD9B4" strokeWidth="1.8" />
                  <text y="22" textAnchor="middle" fill="currentColor" fontSize="9">
                    {ch.label}
                  </text>
                </g>
              ))}
            </svg>
          </div>
        </div>

        {/* Rich Memory Node Inspector */}
        <div className="p-5 rounded-2xl bg-[var(--bg-card)] gold-border-glow space-y-4">
          <div className="flex items-center gap-2 font-display font-semibold text-sm">
            <Database className="w-4 h-4 text-[var(--accent-gold)]" />
            Memory Node Inspector
          </div>
          {selectedNode ? (
            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[var(--accent-gold)]">{selectedNode.id}</span>
                <span className="uppercase text-[10px] px-2 py-0.5 rounded bg-[var(--bg-elevated)] text-[var(--text-muted)]">
                  {selectedNode.category}
                </span>
              </div>
              <div className="font-semibold text-sm">{selectedNode.label}</div>
              <p className="text-[var(--text-secondary)] leading-relaxed">{selectedNode.detail}</p>

              {selectedNode.category === 'service' && relatedIncidentsForSelected.length > 0 && (
                <div className="pt-2 border-t border-[var(--border-subtle)] space-y-1.5">
                  <div className="font-semibold text-[var(--text-muted)]">
                    Verified Incidents ({relatedIncidentsForSelected.length})
                  </div>
                  {relatedIncidentsForSelected.slice(0, 6).map((inc) => (
                    <button
                      key={inc.id}
                      onClick={() => setSelectedNode(inc)}
                      className="w-full flex items-center justify-between p-2 rounded-lg bg-[var(--bg-elevated)] hover:border-[var(--border-strong)] border border-transparent text-left cursor-pointer"
                    >
                      <span className="font-mono text-[var(--accent-gold)]">{inc.label}</span>
                      <ChevronRight className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <p className="text-xs text-[var(--text-muted)]">
              Click any service cluster or expanded incident node to inspect its verified root cause, resolution, and linked incidents.
            </p>
          )}
        </div>
      </div>

      {/* Recall & Reflect Explorer */}
      <div className="p-6 rounded-2xl bg-[var(--bg-card)] gold-border-glow space-y-4">
        <form onSubmit={handleRecall} className="flex flex-wrap gap-3">
          <div className="relative flex-1 min-w-[240px]">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Query Hindsight memory (e.g., HikariPool connection timeout)..."
              className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="px-4 py-2.5 rounded-xl bg-[var(--accent-gold)] text-[#101010] text-xs font-semibold cursor-pointer"
          >
            {loading ? 'Searching...' : 'Recall Memories'}
          </button>
          <select
            value={reflectMode}
            onChange={(e) => setReflectMode(e.target.value as 'quick' | 'native')}
            className="px-3 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs"
          >
            <option value="quick">Quick Synthesis (Default)</option>
            <option value="native">Native Reflect (Experimental)</option>
          </select>
          {loading ? (
            <button
              type="button"
              onClick={() => abortRef.current?.abort()}
              className="px-4 py-2.5 rounded-xl bg-[var(--status-critical)] text-white text-xs font-semibold cursor-pointer"
            >
              Cancel ({elapsedSec}s)
            </button>
          ) : (
            <button
              type="button"
              onClick={handleReflect}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[var(--border-strong)] text-xs font-semibold cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-[var(--accent-gold)]" /> Reflect Patterns
            </button>
          )}
        </form>

        <div className="flex flex-wrap gap-2">
          {SUGGESTED_QUERIES.map((sq) => (
            <button
              key={sq}
              type="button"
              onClick={() => setQuery(sq)}
              className="text-[11px] px-2.5 py-1 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] text-[var(--text-secondary)] cursor-pointer"
            >
              {sq}
            </button>
          ))}
        </div>

        {reflection && (
          <div className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-strong)] text-xs space-y-1.5">
            <div className="flex items-center justify-between font-semibold text-[var(--accent-gold)]">
              <span>{reflection.label}</span>
              {reflection.duration_ms !== undefined && (
                <span className="font-mono text-[11px] text-[var(--text-muted)]">
                  {reflection.duration_ms}ms • {reflection.recalled_count ?? 0} memories
                </span>
              )}
            </div>
            <p className="text-[var(--text-secondary)] leading-relaxed">{reflection.synthesis}</p>
            {reflection.sources && reflection.sources.length > 0 && (
              <div className="text-[11px] text-[var(--text-muted)]">
                Sources: {reflection.sources.join(', ')}
              </div>
            )}
          </div>
        )}

        {recallSearched && recallResults.length === 0 && (
          <div className="p-3 rounded-xl bg-[var(--bg-elevated)] text-xs text-[var(--text-muted)]">
            No matching memories found in Hindsight bank. Click <strong>Sync to Hindsight</strong> above to retain verified incidents first.
          </div>
        )}

        {recallResults.length > 0 && (
          <div className="space-y-2">
            {recallDuration !== null && (
              <div className="text-[11px] text-[var(--text-muted)]">
                Retrieved {recallResults.length} memories in {recallDuration}ms
              </div>
            )}
            {recallResults.map((m, i) => (
              <div key={i} className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs">
                <span className="font-mono text-[var(--accent-gold)]">[{m.type}]</span> {m.text}
              </div>
            ))}
          </div>
        )}

        {!overview?.health.connected && (
          <div className="p-3 rounded-xl border border-[var(--status-warning)]/40 bg-[var(--status-warning)]/10 text-xs flex items-center gap-2 text-[var(--status-warning)]">
            <AlertTriangle className="w-4 h-4" />
            Hindsight server is not reachable at {overview?.health.url}. Start it with hindsight-api.exe.
          </div>
        )}
      </div>
    </div>
  );
};
