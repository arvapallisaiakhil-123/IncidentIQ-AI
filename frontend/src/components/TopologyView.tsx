import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ZoomIn, ZoomOut, RotateCcw, Server } from 'lucide-react';
import { api } from '../api/client';
import type { ServiceNode } from '../types/incident';

const NODE_POSITIONS: Record<string, { x: number; y: number }> = {
  'svc-lb': { x: 110, y: 190 },
  'svc-gw': { x: 280, y: 190 },
  'svc-auth': { x: 460, y: 95 },
  'svc-app': { x: 460, y: 265 },
  'svc-pay': { x: 650, y: 175 },
  'svc-cache': { x: 650, y: 65 },
  'svc-db': { x: 820, y: 265 },
  'svc-notif': { x: 820, y: 110 },
};

export const TopologyView: React.FC = () => {
  const [services, setServices] = useState<ServiceNode[]>([]);
  const [selected, setSelected] = useState<ServiceNode | null>(null);
  const [zoom, setZoom] = useState(1);

  useEffect(() => {
    api.getServices().then(setServices).catch(() => {});
  }, []);

  const edges: { from: string; to: string }[] = [];
  services.forEach((svc) => {
    if (!svc.depends_on) return;
    svc.depends_on.split(',').forEach((dep) => {
      const d = dep.trim();
      if (d && NODE_POSITIONS[d] && NODE_POSITIONS[svc.id]) {
        edges.push({ from: d, to: svc.id });
      }
    });
  });

  const statusColor = (status: string) =>
    status === 'critical' ? '#E5484D' : status === 'warning' ? '#F5A524' : '#D9BC83';

  return (
    <div className="space-y-4">
      <div className="p-4 rounded-xl border border-[var(--border-strong)] bg-[var(--accent-gold)]/10 text-xs sm:text-sm flex flex-wrap items-center justify-between gap-2">
        <span>
          <strong>Simulated Infrastructure Topology:</strong> Service relationships and data flows are simulated for demonstration. Status highlights reflect active incidents in SQLite.
        </span>
        <div className="flex items-center gap-1.5">
          <button onClick={() => setZoom((z) => Math.min(1.4, z + 0.15))} className="p-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] cursor-pointer" aria-label="Zoom in">
            <ZoomIn className="w-4 h-4" />
          </button>
          <button onClick={() => setZoom((z) => Math.max(0.7, z - 0.15))} className="p-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] cursor-pointer" aria-label="Zoom out">
            <ZoomOut className="w-4 h-4" />
          </button>
          <button onClick={() => setZoom(1)} className="p-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] cursor-pointer" aria-label="Reset zoom">
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="grid lg:grid-cols-4 gap-6">
        <div className="lg:col-span-3 rounded-2xl bg-[var(--bg-card)] gold-border-glow overflow-hidden p-4">
          <div className="overflow-auto">
            <svg
              viewBox="0 0 940 360"
              className="w-full h-[380px] transition-transform duration-200"
              style={{ transform: `scale(${zoom})`, transformOrigin: 'center center' }}
            >
              {/* Connection lines + moving data-flow particles */}
              {edges.map((e, i) => {
                const p1 = NODE_POSITIONS[e.from];
                const p2 = NODE_POSITIONS[e.to];
                const pathId = `edge-${i}`;
                const d = `M ${p1.x} ${p1.y} L ${p2.x} ${p2.y}`;
                return (
                  <g key={pathId}>
                    <path id={pathId} d={d} stroke="rgba(217,188,131,0.35)" strokeWidth="1.8" fill="none" />
                    <circle r="3" fill="#EBD9B4">
                      <animateMotion dur={`${2.4 + (i % 3) * 0.6}s`} repeatCount="indefinite" path={d} />
                    </circle>
                  </g>
                );
              })}

              {/* Service Nodes */}
              {services.map((svc) => {
                const pos = NODE_POSITIONS[svc.id] || { x: 100, y: 100 };
                const color = statusColor(svc.status);
                const isSelected = selected?.id === svc.id;
                return (
                  <g
                    key={svc.id}
                    transform={`translate(${pos.x}, ${pos.y})`}
                    onClick={() => setSelected(svc)}
                    className="cursor-pointer"
                  >
                    {svc.status !== 'healthy' && (
                      <circle r="30" fill="none" stroke={color} strokeWidth="1.5" opacity="0.55">
                        <animate attributeName="r" values="24;34;24" dur="2s" repeatCount="indefinite" />
                        <animate attributeName="opacity" values="0.7;0.1;0.7" dur="2s" repeatCount="indefinite" />
                      </circle>
                    )}
                    <circle
                      r="22"
                      fill="#202020"
                      stroke={color}
                      strokeWidth={isSelected ? 3 : 1.8}
                    />
                    <text y="4" textAnchor="middle" fill="#F5F1E7" fontSize="10" fontWeight="600">
                      {svc.active_incident_count > 0 ? `${svc.active_incident_count} ACT` : 'OK'}
                    </text>
                    <text y="38" textAnchor="middle" fill="currentColor" fontSize="11" fontWeight="500">
                      {svc.name}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Service Detail Panel */}
        <motion.div
          initial={{ opacity: 0, x: 10 }}
          animate={{ opacity: 1, x: 0 }}
          className="p-5 rounded-2xl bg-[var(--bg-card)] gold-border-glow space-y-3"
        >
          <div className="flex items-center gap-2 font-display font-semibold text-base">
            <Server className="w-4 h-4 text-[var(--accent-gold)]" />
            Service Inspector
          </div>
          {selected ? (
            <div className="space-y-2.5 text-sm">
              <div className="font-semibold text-[var(--accent-gold)]">{selected.name}</div>
              <div className="text-xs text-[var(--text-muted)]">Tier: {selected.tier} • Simulated</div>
              <p className="text-xs text-[var(--text-secondary)]">{selected.description}</p>
              <div className="pt-2 border-t border-[var(--border-subtle)] text-xs space-y-1">
                <div>Status: <span className="font-mono uppercase">{selected.status}</span></div>
                <div>Active Incidents: <span className="font-mono">{selected.active_incident_count}</span></div>
              </div>
            </div>
          ) : (
            <p className="text-xs text-[var(--text-muted)]">
              Click any service node in the topology to inspect its status and active incident count.
            </p>
          )}
        </motion.div>
      </div>
    </div>
  );
};
