import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { AlertCircle, CheckCircle2, Clock, Database, Layers, RefreshCw } from 'lucide-react';
import { api } from '../api/client';
import type { DashboardStats } from '../types/incident';

const SEVERITY_COLORS: Record<string, string> = {
  P1: '#E5484D',
  P2: '#F5A524',
  P3: '#D9BC83',
  P4: '#927344',
};

const AnimatedCounter: React.FC<{ value: number; suffix?: string }> = ({ value, suffix = '' }) => {
  const [display, setDisplay] = useState(0);
  useEffect(() => {
    let start = 0;
    const duration = 500;
    const stepTime = 20;
    const steps = Math.max(1, duration / stepTime);
    const inc = value / steps;
    const timer = setInterval(() => {
      start += inc;
      if (start >= value) {
        setDisplay(value);
        clearInterval(timer);
      } else {
        setDisplay(Number(start.toFixed(1)));
      }
    }, stepTime);
    return () => clearInterval(timer);
  }, [value]);

  return (
    <span>
      {Number.isInteger(value) ? Math.round(display) : display.toFixed(1)}
      {suffix}
    </span>
  );
};

export const CommandCentreView: React.FC = () => {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [hoveredSeverity, setHoveredSeverity] = useState<string | null>(null);

  const loadStats = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.getDashboardStats();
      setStats(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load dashboard stats');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStats();
  }, []);

  if (loading) {
    return (
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-28 rounded-2xl bg-[var(--bg-card)] animate-pulse border border-[var(--border-subtle)]" />
        ))}
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="p-6 rounded-2xl bg-[var(--bg-card)] border border-[var(--status-critical)]/40 text-sm flex items-center justify-between">
        <span>{error || 'Unable to load statistics.'}</span>
        <button onClick={loadStats} className="px-3 py-1.5 rounded-lg bg-[var(--accent-gold)] text-[#101010] text-xs font-medium cursor-pointer">
          Retry
        </button>
      </div>
    );
  }

  const kpis = [
    { label: 'Total Incidents', value: stats.total_incidents, sub: `${stats.synthetic_count} synthetic`, icon: Layers },
    { label: 'Active Incidents', value: stats.active_incidents, sub: `${stats.critical_incidents} P1 Critical`, icon: AlertCircle },
    { label: 'Resolution Rate', value: stats.resolution_rate, suffix: '%', sub: `${stats.resolved_incidents} resolved`, icon: CheckCircle2 },
    { label: 'Avg Resolution Time', value: stats.avg_resolution_minutes, suffix: 'm', sub: `${stats.recurring_incidents} recurring`, icon: Clock },
  ];

  return (
    <div className="space-y-6">
      {/* Status Banner */}
      <div className="p-4 rounded-xl border border-[var(--border-strong)] bg-[var(--accent-gold)]/10 text-xs sm:text-sm flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Database className="w-4 h-4 text-[var(--accent-gold)]" />
          <span>
            <strong>Live SQLite Persistence:</strong> Metrics calculated from database records ({stats.synthetic_count} labelled synthetic).
          </span>
        </div>
        <button
          onClick={loadStats}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] hover:border-[var(--border-strong)] text-xs cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Refresh
        </button>
      </div>

      {/* KPI Cards with subtle rotating micro-ring behind icon */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((k, idx) => {
          const Icon = k.icon;
          return (
            <motion.div
              key={k.label}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: idx * 0.06, ease: [0.22, 1, 0.36, 1] }}
              whileHover={{ y: -3 }}
              className="p-5 rounded-2xl bg-[var(--bg-card)] gold-border-glow transition-shadow"
            >
              <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
                <span>{k.label}</span>
                <div className="relative flex items-center justify-center w-7 h-7">
                  <motion.span
                    animate={{ rotate: 360 }}
                    transition={{ duration: 18, repeat: Infinity, ease: 'linear' }}
                    className="absolute inset-0 rounded-full border border-dashed border-[var(--accent-gold)]/35"
                  />
                  <Icon className="w-3.5 h-3.5 text-[var(--accent-gold)]" />
                </div>
              </div>
              <div className="font-display text-3xl font-bold mt-2 text-[var(--accent-gold)]">
                <AnimatedCounter value={k.value} suffix={k.suffix} />
              </div>
              <div className="text-xs text-[var(--text-secondary)] mt-1">{k.sub}</div>
            </motion.div>
          );
        })}
      </div>

      {/* Charts Row */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Incident Trends Line Chart (stable, no rotation, smooth line draw) */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
          whileHover={{ y: -2 }}
          className="lg:col-span-2 p-6 rounded-2xl bg-[var(--bg-card)] gold-border-glow transition-shadow"
        >
          <h3 className="font-display font-semibold text-base mb-4">Incident Trends (Last 14 Days)</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={stats.incident_trends}>
                <XAxis dataKey="date" stroke="#8E8774" fontSize={11} />
                <YAxis stroke="#8E8774" fontSize={11} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#202020',
                    borderColor: 'rgba(217,188,131,0.35)',
                    borderRadius: '10px',
                    color: '#F5F1E7',
                    fontSize: '12px',
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="count"
                  stroke="#D9BC83"
                  strokeWidth={2.5}
                  isAnimationActive={true}
                  animationDuration={1200}
                  dot={{ r: 3.5, fill: '#EBD9B4', stroke: '#927344', strokeWidth: 1 }}
                  activeDot={{ r: 6, fill: '#EBD9B4', stroke: '#D9BC83', strokeWidth: 2 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        {/* Severity Distribution Donut Chart (tasteful rotate-in + orbiting particle) */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.22, ease: [0.22, 1, 0.36, 1] }}
          whileHover={{ y: -2 }}
          className="p-6 rounded-2xl bg-[var(--bg-card)] gold-border-glow transition-shadow relative overflow-hidden"
        >
          <h3 className="font-display font-semibold text-base mb-4">Severity Distribution</h3>

          <div className="relative h-52 flex items-center justify-center">
            {/* Subtle decorative rotating ring & orbiting particle behind donut */}
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 36, repeat: Infinity, ease: 'linear' }}
              className="pointer-events-none absolute w-44 h-44 rounded-full border border-dashed border-[var(--accent-gold)]/20"
            >
              <span className="absolute -top-1 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-[#EBD9B4]/70" />
            </motion.div>

            {/* Rotate-in entrance for the donut */}
            <motion.div
              initial={{ rotate: -25, opacity: 0, scale: 0.94 }}
              animate={{ rotate: 0, opacity: 1, scale: 1 }}
              transition={{ duration: 0.8, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="w-full h-full"
            >
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={stats.severity_distribution}
                    dataKey="count"
                    nameKey="severity"
                    innerRadius={48}
                    outerRadius={76}
                    paddingAngle={3}
                    isAnimationActive={true}
                    animationDuration={900}
                    onMouseEnter={(_, idx) => {
                      const item = stats.severity_distribution[idx];
                      if (item) setHoveredSeverity(item.severity);
                    }}
                    onMouseLeave={() => setHoveredSeverity(null)}
                  >
                    {stats.severity_distribution.map((entry) => (
                      <Cell
                        key={entry.severity}
                        fill={SEVERITY_COLORS[entry.severity] || '#D9BC83'}
                        opacity={hoveredSeverity && hoveredSeverity !== entry.severity ? 0.45 : 1}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#202020',
                      borderColor: 'rgba(217,188,131,0.35)',
                      borderRadius: '10px',
                      color: '#F5F1E7',
                      fontSize: '12px',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </motion.div>
          </div>

          {/* Staggered Legend with hover highlight */}
          <div className="grid grid-cols-2 gap-2 mt-2 text-xs">
            {stats.severity_distribution.map((s, idx) => {
              const isHighlighted = hoveredSeverity === s.severity;
              return (
                <motion.div
                  key={s.severity}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: 0.3 + idx * 0.05 }}
                  onMouseEnter={() => setHoveredSeverity(s.severity)}
                  onMouseLeave={() => setHoveredSeverity(null)}
                  className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg border transition-colors cursor-default ${
                    isHighlighted
                      ? 'bg-[var(--accent-gold)]/15 border-[var(--border-strong)]'
                      : 'bg-[var(--bg-elevated)] border-transparent'
                  }`}
                >
                  <span className="flex items-center gap-1.5">
                    <span
                      className={`w-2 h-2 rounded-full transition-transform ${isHighlighted ? 'scale-125' : ''}`}
                      style={{ backgroundColor: SEVERITY_COLORS[s.severity] }}
                    />
                    {s.severity}
                  </span>
                  <span className="font-mono">{s.count}</span>
                </motion.div>
              );
            })}
          </div>
        </motion.div>
      </div>

      {/* Frequently Affected Services */}
      <div className="p-6 rounded-2xl bg-[var(--bg-card)] gold-border-glow">
        <h3 className="font-display font-semibold text-base mb-4">Frequently Affected Services</h3>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {stats.frequently_affected_services.map((item) => (
            <div
              key={item.service}
              className="flex items-center justify-between px-4 py-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)]"
            >
              <span className="text-sm font-medium">{item.service}</span>
              <span className="text-xs font-mono px-2 py-0.5 rounded bg-[var(--accent-gold)]/15 text-[var(--accent-gold)]">
                {item.count} incidents
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
