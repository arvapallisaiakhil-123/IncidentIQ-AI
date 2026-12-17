import React from 'react';
import { motion } from 'framer-motion';
import { BrainCircuit, ShieldCheck, Activity, Sparkles, Sun, Moon } from 'lucide-react';
import { ParticleLogo } from './ParticleLogo';
import { HeroParticles } from './HeroParticles';
import { RotatingCore } from './RotatingCore';
import { AnimatedHeadline } from './AnimatedHeadline';
import { GlowButton } from './GlowButton';
import { StatusBadge } from './StatusBadge';
import { useTheme } from '../context/ThemeContext';

interface LandingPageProps {
  onLaunch: () => void;
  backendStatus: 'checking' | 'connected' | 'offline';
}

const FEATURES = [
  {
    icon: BrainCircuit,
    title: 'Persistent Incident Memory',
    desc: 'Retains verified root causes, resolution steps, and failed attempts across restarts using Hindsight.',
  },
  {
    icon: ShieldCheck,
    title: 'Failure Memory & Guardrails',
    desc: 'Avoids repeating unsuccessful fixes and protects uploaded logs with secret redaction.',
  },
  {
    icon: Activity,
    title: 'Evidence-Ranked Triage',
    desc: 'Combines live log analysis with historical incident patterns and human-in-the-loop verification.',
  },
];

export const LandingPage: React.FC<LandingPageProps> = ({ onLaunch, backendStatus }) => {
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="min-h-screen flex flex-col justify-between relative overflow-hidden">
      {/* Subtle drifting champagne-gold particles */}
      <HeroParticles />

      {/* Breathing ambient radial glow */}
      <motion.div
        animate={{ opacity: [0.22, 0.36, 0.22], scale: [1, 1.04, 1] }}
        transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          background:
            'radial-gradient(circle at 55% 20%, rgba(217, 188, 131, 0.16), transparent 55%)',
        }}
      />

      {/* Top Bar */}
      <header className="relative z-10 max-w-7xl w-full mx-auto px-6 py-5 flex items-center justify-between">
        <motion.div
          initial={{ opacity: 0, x: -12 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.45 }}
          className="flex items-center gap-3"
        >
          <ParticleLogo size={40} />
          <div>
            <span className="font-display font-bold text-lg tracking-tight">IncidentIQ AI</span>
            <p className="text-xs text-[var(--text-muted)]">Every Incident Becomes Intelligence.</p>
          </div>
        </motion.div>

        <div className="flex items-center gap-3">
          <StatusBadge status={backendStatus} />

          <motion.button
            whileHover={{ scale: 1.06 }}
            whileTap={{ scale: 0.94 }}
            onClick={toggleTheme}
            className="p-2.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] hover:border-[var(--border-strong)] transition-colors cursor-pointer"
            aria-label="Toggle theme"
            title={theme === 'dark' ? 'Switch to Cream Champagne (Light)' : 'Switch to Obsidian Champagne (Dark)'}
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4 text-[var(--accent-gold)]" />
            ) : (
              <Moon className="w-4 h-4 text-[var(--accent-gold)]" />
            )}
          </motion.button>

          <motion.button
            whileHover={{ y: -1, scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={onLaunch}
            className="px-4 py-2 rounded-lg text-sm font-medium bg-[var(--accent-gold)] text-[#101010] hover:shadow-[0_0_20px_rgba(217,188,131,0.35)] transition-shadow cursor-pointer"
          >
            Command Centre
          </motion.button>
        </div>
      </header>

      {/* Hero Section */}
      <main className="relative z-10 max-w-7xl w-full mx-auto px-6 py-14 md:py-22 grid lg:grid-cols-2 gap-12 items-center">
        <div className="space-y-6">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-card)] text-xs font-medium text-[var(--accent-gold)] shadow-[0_0_20px_rgba(217,188,131,0.1)]"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Powered by Hindsight Persistent Memory
          </motion.div>

          <AnimatedHeadline />

          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.3 }}
            className="text-base sm:text-lg text-[var(--text-secondary)] max-w-xl leading-relaxed"
          >
            Organizations repeatedly investigate the same infrastructure failures because incident knowledge
            is scattered across logs and people. IncidentIQ AI recalls verified root causes, remembers
            failed attempts, and turns every resolved outage into institutional intelligence.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.42 }}
            className="flex flex-wrap items-center gap-4 pt-2"
          >
            <GlowButton onClick={onLaunch}>Launch Command Centre</GlowButton>
            <span className="text-xs text-[var(--text-muted)]">
              Local AI &amp; Hindsight Persistent Memory
            </span>
          </motion.div>
        </div>

        {/* Animated AI Intelligence Core */}
        <motion.div
          initial={{ opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.75, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
          className="flex items-center justify-center"
        >
          <RotatingCore />
        </motion.div>
      </main>

      {/* Feature Pillars */}
      <section className="relative z-10 max-w-7xl w-full mx-auto px-6 pb-16 grid md:grid-cols-3 gap-6">
        {FEATURES.map((item, idx) => (
          <motion.div
            key={item.title}
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.5, delay: 0.1 * idx, ease: [0.22, 1, 0.36, 1] }}
            whileHover={{ y: -3 }}
            className="p-6 rounded-2xl bg-[var(--bg-card)] gold-border-glow transition-all backdrop-blur-sm"
          >
            <item.icon className="w-6 h-6 text-[var(--accent-gold)] mb-3" />
            <h3 className="font-display font-semibold text-base mb-1.5">{item.title}</h3>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">{item.desc}</p>
          </motion.div>
        ))}
      </section>
    </div>
  );
};
