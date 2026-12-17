import React, { useState } from 'react';
import {
  LayoutDashboard,
  SearchCode,
  BrainCircuit,
  History,
  AlertTriangle,
  BarChart3,
  FlaskConical,
  FileText,
  Settings,
  Sun,
  Moon,
  ArrowLeft,
  Menu,
  X,
} from 'lucide-react';
import { ParticleLogo } from './ParticleLogo';
import { CommandCentreView } from './CommandCentreView';
import { TopologyView } from './TopologyView';
import { IncidentCreateView } from './IncidentCreateView';
import { IncidentHistoryView } from './IncidentHistoryView';
import { InvestigationWorkspaceView } from './InvestigationWorkspaceView';
import { HindsightMemoryView } from './HindsightMemoryView';
import { PredictiveRiskView } from './PredictiveRiskView';
import { ReportsPostMortemView } from './ReportsPostMortemView';
import { SimulationLabView } from './SimulationLabView';
import { AnalyticsView } from './AnalyticsView';
import { useTheme } from '../context/ThemeContext';

export type NavPage =
  | 'command-centre'
  | 'topology'
  | 'create-incident'
  | 'investigation'
  | 'memory'
  | 'history'
  | 'predictive'
  | 'analytics'
  | 'simulation'
  | 'reports'
  | 'settings';

interface DashboardShellProps {
  onBackToLanding: () => void;
  backendStatus: 'checking' | 'connected' | 'offline';
  backendPhase: string;
}

const NAV_ITEMS: { id: NavPage; label: string; icon: React.ElementType }[] = [
  { id: 'command-centre', label: 'Command Centre', icon: LayoutDashboard },
  { id: 'topology', label: 'Infrastructure Topology', icon: SearchCode },
  { id: 'create-incident', label: 'Report Incident', icon: AlertTriangle },
  { id: 'history', label: 'Incident History', icon: History },
  { id: 'investigation', label: 'AI Investigation', icon: SearchCode },
  { id: 'memory', label: 'Hindsight Memory', icon: BrainCircuit },
  { id: 'predictive', label: 'Predictive Risk', icon: AlertTriangle },
  { id: 'analytics', label: 'AI Performance', icon: BarChart3 },
  { id: 'simulation', label: 'Simulation Lab', icon: FlaskConical },
  { id: 'reports', label: 'Reports & Post-Mortems', icon: FileText },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export const DashboardShell: React.FC<DashboardShellProps> = ({
  onBackToLanding,
  backendStatus,
}) => {
  const { theme, toggleTheme, visualMode, setVisualMode } = useTheme();
  const [activePage, setActivePage] = useState<NavPage>('command-centre');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [diagnostics, setDiagnostics] = useState<
    {
      provider: string;
      installed: boolean;
      configured: boolean;
      connected: boolean;
      inference_ok: boolean;
      models: string[];
      error: string | null;
      action: string | null;
    }[]
  >([]);
  const [diagLoading, setDiagLoading] = useState(false);

  const runDiagnostics = async () => {
    setDiagLoading(true);
    try {
      const res = await fetch('/api/providers/diagnostics').then((r) => r.json());
      setDiagnostics(res);
    } catch {
      setDiagnostics([]);
    } finally {
      setDiagLoading(false);
    }
  };

  const currentNav = NAV_ITEMS.find((n) => n.id === activePage)!;

  return (
    <div className="min-h-screen flex bg-[var(--bg-primary)] text-[var(--text-primary)]">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-68 bg-[var(--bg-secondary)] border-r border-[var(--border-subtle)] flex flex-col justify-between transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div>
          <div className="p-5 flex items-center justify-between border-b border-[var(--border-subtle)]">
            <div className="flex items-center gap-3">
              <ParticleLogo size={34} />
              <div>
                <div className="font-display font-bold text-sm">IncidentIQ AI</div>
                <div className="text-[11px] text-[var(--text-muted)]">Command Centre</div>
              </div>
            </div>
            <button
              onClick={() => setMobileMenuOpen(false)}
              className="lg:hidden p-1.5 rounded-lg hover:bg-[var(--bg-elevated)]"
              aria-label="Close navigation"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <nav className="p-3 space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activePage === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActivePage(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[var(--accent-gold)]/15 text-[var(--accent-gold)] border border-[var(--border-strong)] font-medium'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="w-4 h-4" />
                    {item.label}
                  </span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-[var(--border-subtle)]">
          <button
            onClick={onBackToLanding}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs border border-[var(--border-subtle)] hover:border-[var(--border-strong)] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Landing Page
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 px-6 border-b border-[var(--border-subtle)] flex items-center justify-between bg-[var(--bg-secondary)]/60">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-[var(--border-subtle)]"
              aria-label="Open navigation"
            >
              <Menu className="w-4 h-4" />
            </button>
            <h1 className="font-display font-semibold text-lg">{currentNav.label}</h1>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs px-2.5 py-1 rounded-full border border-[var(--border-subtle)] text-[var(--accent-gold)]">
              {backendStatus === 'connected' ? 'System Operational' : backendStatus === 'checking' ? 'Connecting...' : 'Service Unavailable'}
            </span>
            <button
              onClick={toggleTheme}
              className="p-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] hover:border-[var(--border-strong)] transition-colors cursor-pointer"
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4 text-[var(--accent-gold)]" /> : <Moon className="w-4 h-4 text-[var(--accent-gold)]" />}
            </button>
          </div>
        </header>

        <main className="flex-1 p-6 max-w-7xl w-full mx-auto space-y-6">
          {activePage === 'command-centre' ? (
            <CommandCentreView />
          ) : activePage === 'topology' ? (
            <TopologyView />
          ) : activePage === 'create-incident' ? (
            <IncidentCreateView onCreated={() => setActivePage('history')} />
          ) : activePage === 'history' ? (
            <IncidentHistoryView />
          ) : activePage === 'investigation' ? (
            <InvestigationWorkspaceView />
          ) : activePage === 'memory' ? (
            <HindsightMemoryView />
          ) : activePage === 'predictive' ? (
            <PredictiveRiskView />
          ) : activePage === 'analytics' ? (
            <AnalyticsView />
          ) : activePage === 'simulation' ? (
            <SimulationLabView onNavigateInvestigation={() => setActivePage('investigation')} />
          ) : activePage === 'reports' ? (
            <ReportsPostMortemView />
          ) : activePage === 'settings' ? (
            <div className="p-6 rounded-2xl bg-[var(--bg-card)] gold-border-glow space-y-4">
              <h2 className="font-display font-semibold text-base">Appearance & System Status</h2>
              <div className="flex items-center justify-between py-3 border-b border-[var(--border-subtle)]">
                <div>
                  <div className="text-sm font-medium">Theme</div>
                  <div className="text-xs text-[var(--text-muted)]">
                    Current: {theme === 'dark' ? 'Obsidian Champagne (Dark)' : 'Cream Champagne (Light)'}
                  </div>
                </div>
                <button
                  onClick={toggleTheme}
                  className="px-4 py-2 rounded-lg text-xs font-medium bg-[var(--accent-gold)] text-[#101010] cursor-pointer"
                >
                  Switch Theme
                </button>
              </div>
              <div className="flex items-center justify-between py-3 border-b border-[var(--border-subtle)]">
                <div>
                  <div className="text-sm font-medium">Visual Experience Mode</div>
                  <div className="text-xs text-[var(--text-muted)]">
                    Performance (minimal), Balanced (default), or Cinematic
                  </div>
                </div>
                <select
                  value={visualMode}
                  onChange={(e) => setVisualMode(e.target.value as 'performance' | 'balanced' | 'cinematic')}
                  className="px-3 py-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs"
                >
                  <option value="performance">Performance</option>
                  <option value="balanced">Balanced (Default)</option>
                  <option value="cinematic">Cinematic</option>
                </select>
              </div>
              <div className="flex items-center justify-between py-2">
                <div>
                  <div className="text-sm font-medium">System Health — Backend API</div>
                  <div className="text-xs text-[var(--text-muted)]">
                    {backendStatus === 'connected' ? 'FastAPI & SQLite Operational' : 'Backend unreachable'}
                  </div>
                </div>
                <span className="text-xs font-mono px-2.5 py-1 rounded bg-[var(--bg-elevated)]">
                  {backendStatus}
                </span>
              </div>

              <div className="pt-4 border-t border-[var(--border-subtle)] space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-display font-semibold text-sm">LLM Provider Diagnostics</h3>
                  <button
                    onClick={runDiagnostics}
                    disabled={diagLoading}
                    className="px-3 py-1.5 rounded-lg bg-[var(--accent-gold)] text-[#101010] text-xs font-medium cursor-pointer disabled:opacity-50"
                  >
                    {diagLoading ? 'Running...' : 'Run Full Diagnostics'}
                  </button>
                </div>
                <p className="text-xs text-[var(--text-muted)]">
                  Configure <code>GEMINI_API_KEY</code> or <code>GROQ_API_KEY</code> in <code>IncidentIQ_AI/backend/.env</code>, or install Ollama locally (no cloud key required).
                </p>
                {diagnostics.map((d) => (
                  <div key={d.provider} className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold uppercase text-[var(--accent-gold)]">{d.provider}</span>
                      <span className={`font-mono ${d.inference_ok ? 'text-[var(--status-success)]' : 'text-[var(--status-warning)]'}`}>
                        {d.inference_ok ? 'AI Ready' : d.connected ? 'Connected (No Model)' : 'Disconnected'}
                      </span>
                    </div>
                    <div className="text-[var(--text-muted)]">
                      Installed: {d.installed ? 'Yes' : 'No'} • Configured: {d.configured ? 'Yes' : 'No'} • Models: {d.models.length ? d.models.join(', ') : 'None'}
                    </div>
                    {d.error && <div className="text-[var(--status-critical)]">{d.error}</div>}
                    {d.action && <div className="text-[var(--text-secondary)]">Action: {d.action}</div>}
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="p-8 rounded-2xl bg-[var(--bg-card)] gold-border-glow text-center space-y-2">
              <div className="font-display text-lg font-semibold">{currentNav.label}</div>
              <p className="text-sm text-[var(--text-secondary)] max-w-md mx-auto">
                Module ready.
              </p>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};
