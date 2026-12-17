import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight, X, BrainCircuit, ShieldCheck, Activity, BarChart3 } from 'lucide-react';

interface PresentationModeProps {
  onClose: () => void;
  onJumpToPage: (page: string) => void;
}

const SLIDES = [
  {
    title: '1. The Problem & IncidentIQ AI',
    subtitle: 'Every Incident Becomes Intelligence',
    body: 'Engineering teams repeatedly investigate the same outages because knowledge is scattered. IncidentIQ AI combines deterministic log intelligence, local Ollama (llama3.2), and Hindsight persistent memory.',
    target: 'command-centre',
    icon: BrainCircuit,
  },
  {
    title: '2. Hindsight Persistent Memory',
    subtitle: 'Retain • Recall • Quick Synthesis',
    body: 'Verified root causes, successful resolutions, and failed troubleshooting attempts are retained in Hindsight (pg0-embedded PostgreSQL) and recalled in ~380–840ms.',
    target: 'memory',
    icon: ShieldCheck,
  },
  {
    title: '3. Simulation Lab & A/B Proof',
    subtitle: 'Recorded Benchmark: BENCH-83EF5064',
    body: 'In a recorded live run on Database connection pool exhaustion, Mode A (Without Memory) took 85.0s while Mode B (With Hindsight, 3 memories recalled) completed in 66.6s.',
    target: 'analytics',
    icon: BarChart3,
  },
  {
    title: '4. Predictive Risk & Post-Mortems',
    subtitle: 'Evidence-Based Operational Intelligence',
    body: 'Normalized 0–98 operational risk scoring, service-specific preventive recommendations, and 1-click Markdown / Print-PDF post-mortems.',
    target: 'predictive',
    icon: Activity,
  },
];

export const PresentationMode: React.FC<PresentationModeProps> = ({ onClose, onJumpToPage }) => {
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') setIdx((i) => Math.min(SLIDES.length - 1, i + 1));
      if (e.key === 'ArrowLeft') setIdx((i) => Math.max(0, i - 1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const slide = SLIDES[idx];
  const Icon = slide.icon;

  return (
    <div className="fixed inset-0 z-50 bg-[#101010]/95 backdrop-blur-md text-[#F5F1E7] flex flex-col justify-between p-8">
      <div className="flex items-center justify-between">
        <span className="text-xs font-mono uppercase tracking-widest text-[#D9BC83]">
          HackwithHyderabad 4.0 • Judge Presentation Mode
        </span>
        <button onClick={onClose} className="p-2 rounded-full border border-[#D9BC83]/30 hover:bg-[#D9BC83]/15 cursor-pointer">
          <X className="w-4 h-4" />
        </button>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={idx}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -16 }}
          transition={{ duration: 0.3 }}
          className="max-w-3xl mx-auto text-center space-y-5"
        >
          <Icon className="w-12 h-12 mx-auto text-[#D9BC83]" />
          <div className="text-xs font-mono text-[#EBD9B4] uppercase">{slide.subtitle}</div>
          <h2 className="font-display text-3xl sm:text-4xl font-bold">{slide.title}</h2>
          <p className="text-base text-[#C6BFA8] leading-relaxed">{slide.body}</p>
          <button
            onClick={() => {
              onJumpToPage(slide.target);
              onClose();
            }}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#EBD9B4] via-[#D9BC83] to-[#927344] text-[#101010] text-xs font-semibold cursor-pointer"
          >
            Open Live View
          </button>
        </motion.div>
      </AnimatePresence>

      <div className="flex items-center justify-between max-w-3xl w-full mx-auto text-xs">
        <button
          disabled={idx === 0}
          onClick={() => setIdx((i) => i - 1)}
          className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-[#D9BC83]/30 disabled:opacity-30 cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" /> Previous
        </button>
        <span className="font-mono text-[#8E8774]">
          Slide {idx + 1} / {SLIDES.length}
        </span>
        <button
          disabled={idx === SLIDES.length - 1}
          onClick={() => setIdx((i) => i + 1)}
          className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-[#D9BC83]/30 disabled:opacity-30 cursor-pointer"
        >
          Next <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
