import React from 'react';
import { motion } from 'framer-motion';
import { BrainCircuit, CheckCircle2, AlertTriangle } from 'lucide-react';

export type CoreState = 'standby' | 'investigating' | 'completed' | 'error';

interface IntelligenceCoreProps {
  state: CoreState;
  label?: string;
}

export const IntelligenceCore: React.FC<IntelligenceCoreProps> = ({ state, label }) => {
  const isInvestigating = state === 'investigating';
  const isError = state === 'error';
  const isCompleted = state === 'completed';

  const outerDuration = isInvestigating ? 10 : 36;
  const midDuration = isInvestigating ? 7 : 24;
  const innerDuration = isInvestigating ? 5 : 16;

  const ringColor = isError
    ? 'border-[var(--status-critical)]/45'
    : isCompleted
      ? 'border-[var(--status-success)]/45'
      : 'border-[var(--accent-gold)]/35';

  return (
    <div className="relative flex items-center justify-center w-64 h-64 sm:w-72 sm:h-72 mx-auto select-none">
      {/* Pulsing energy aura */}
      <motion.div
        animate={{
          scale: isInvestigating ? [1, 1.14, 1] : [1, 1.06, 1],
          opacity: isInvestigating ? [0.3, 0.55, 0.3] : [0.18, 0.34, 0.18],
        }}
        transition={{ duration: isInvestigating ? 1.8 : 4.5, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute inset-3 rounded-full blur-2xl pointer-events-none"
        style={{
          background: isError
            ? 'radial-gradient(circle, rgba(229,72,77,0.28) 0%, transparent 70%)'
            : 'radial-gradient(circle, rgba(217,188,131,0.35) 0%, rgba(146,115,68,0.12) 55%, transparent 75%)',
        }}
      />

      {/* Outer orbital ring */}
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ duration: outerDuration, repeat: Infinity, ease: 'linear' }}
        className={`absolute inset-0 rounded-full border ${ringColor}`}
      >
        <span className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full bg-[#EBD9B4] shadow-[0_0_10px_rgba(217,188,131,0.9)]" />
        <span className="absolute bottom-5 right-6 w-2 h-2 rounded-full bg-[#D9BC83]" />
      </motion.div>

      {/* Counter-rotating dashed ring */}
      <motion.div
        animate={{ rotate: -360 }}
        transition={{ duration: midDuration, repeat: Infinity, ease: 'linear' }}
        className={`absolute inset-5 rounded-full border border-dashed ${ringColor}`}
      >
        <span className="absolute top-1/2 -left-1 -translate-y-1/2 w-2 h-2 rounded-full bg-[#D9BC83]" />
      </motion.div>

      {/* Inner ring */}
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ duration: innerDuration, repeat: Infinity, ease: 'linear' }}
        className="absolute inset-10 rounded-full border border-[var(--accent-bronze)]/45"
      />

      {/* Central Core */}
      <div className="relative z-10 w-36 h-36 sm:w-40 sm:h-40 rounded-full bg-[var(--bg-card)] border border-[var(--border-strong)] flex flex-col items-center justify-center text-center px-4 backdrop-blur-sm shadow-[0_0_32px_rgba(217,188,131,0.15)]">
        <motion.div
          animate={isInvestigating ? { scale: [1, 1.1, 1] } : { scale: [1, 1.04, 1] }}
          transition={{ duration: isInvestigating ? 1.2 : 3.5, repeat: Infinity, ease: 'easeInOut' }}
        >
          {isError ? (
            <AlertTriangle className="w-9 h-9 text-[var(--status-critical)] mb-1.5" />
          ) : isCompleted ? (
            <CheckCircle2 className="w-9 h-9 text-[var(--status-success)] mb-1.5" />
          ) : (
            <BrainCircuit className="w-9 h-9 text-[var(--accent-gold)] mb-1.5" />
          )}
        </motion.div>
        <div className="font-display font-semibold text-sm">
          {label ||
            (state === 'investigating'
              ? 'Investigating...'
              : state === 'completed'
                ? 'Analysis Ready'
                : state === 'error'
                  ? 'Engine Error'
                  : 'Ready to Investigate')}
        </div>
        <div className="text-[10px] tracking-widest uppercase text-[var(--text-muted)] mt-0.5">
          {state}
        </div>
      </div>
    </div>
  );
};
