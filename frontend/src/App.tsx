import { useEffect, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { LandingPage } from './components/LandingPage';
import { DashboardShell } from './components/DashboardShell';
import { CinematicIntro } from './components/CinematicIntro';

export function App() {
  const [showIntro, setShowIntro] = useState(true);
  const [view, setView] = useState<'landing' | 'dashboard'>('landing');
  const [backendStatus, setBackendStatus] = useState<'checking' | 'connected' | 'offline'>('checking');
  const [backendPhase, setBackendPhase] = useState<string>('Checking /api/health...');

  useEffect(() => {
    let active = true;
    fetch('/api/health')
      .then((res) => {
        if (!res.ok) throw new Error('Health check failed');
        return res.json();
      })
      .then((data) => {
        if (!active) return;
        setBackendStatus('connected');
        setBackendPhase(data.phase || 'Phase 1');
      })
      .catch(() => {
        if (!active) return;
        setBackendStatus('offline');
        setBackendPhase('Backend unreachable');
      });
    return () => {
      active = false;
    };
  }, []);

  if (view === 'landing') {
    return (
      <>
        <AnimatePresence>
          {showIntro && <CinematicIntro onComplete={() => setShowIntro(false)} />}
        </AnimatePresence>
        <LandingPage
          onLaunch={() => setView('dashboard')}
          backendStatus={backendStatus}
        />
      </>
    );
  }

  return (
    <DashboardShell
      onBackToLanding={() => setView('landing')}
      backendStatus={backendStatus}
      backendPhase={backendPhase}
    />
  );
}

export default App;
