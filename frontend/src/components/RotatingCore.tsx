import React from 'react';
import { motion } from 'framer-motion';
import { BrainCircuit } from 'lucide-react';

export const RotatingCore: React.FC = () => {
  return (
    <div className="relative flex items-center justify-center w-72 h-72 sm:w-96 sm:h-96 select-none">
      {/* Pulsing energy aura behind the core */}
      <motion.div
        animate={{
          scale: [1, 1.08, 1],
          opacity: [0.22, 0.42, 0.22],
        }}
        transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute inset-4 rounded-full blur-2xl pointer-events-none"
        style={{
          background:
            'radial-gradient(circle, rgba(217,188,131,0.35) 0%, rgba(146,115,68,0.12) 55%, transparent 75%)',
        }}
      />

      {/* Outer orbital ring (clockwise, slow) */}
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ duration: 42, repeat: Infinity, ease: 'linear' }}
        className="absolute inset-0 rounded-full border border-[var(--border-subtle)]"
      >
        {/* Orbiting champagne-gold particles */}
        <span className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-[#EBD9B4] shadow-[0_0_12px_rgba(217,188,131,0.9)]" />
        <span className="absolute bottom-6 right-8 w-2 h-2 rounded-full bg-[#D9BC83] shadow-[0_0_8px_rgba(217,188,131,0.8)]" />
      </motion.div>

      {/* Second dashed ring (counter-clockwise, medium) */}
      <motion.div
        animate={{ rotate: -360 }}
        transition={{ duration: 28, repeat: Infinity, ease: 'linear' }}
        className="absolute inset-5 rounded-full border border-dashed border-[var(--accent-gold)]/40"
      >
        <span className="absolute top-1/2 -left-1 -translate-y-1/2 w-2 h-2 rounded-full bg-[#D9BC83] shadow-[0_0_10px_rgba(217,188,131,0.85)]" />
      </motion.div>

      {/* Third bronze 3D-tilted ring */}
      <motion.div
        animate={{ rotate: 360, rotateX: [58, 64, 58], rotateY: [-18, 18, -18] }}
        transition={{ duration: 18, repeat: Infinity, ease: 'linear' }}
        style={{ transformStyle: 'preserve-3d' }}
        className="absolute inset-8 rounded-full border border-[var(--accent-bronze)]/55"
      >
        <span className="absolute -bottom-1 left-1/3 w-2 h-2 rounded-full bg-[#EBD9B4] shadow-[0_0_8px_rgba(217,188,131,0.85)]" />
      </motion.div>

      {/* Inner core container */}
      <motion.div
        animate={{
          boxShadow: [
            '0 0 28px rgba(217,188,131,0.14)',
            '0 0 48px rgba(217,188,131,0.28)',
            '0 0 28px rgba(217,188,131,0.14)',
          ],
        }}
        transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
        className="relative z-10 w-44 h-44 sm:w-52 sm:h-52 rounded-full bg-[var(--bg-card)] border border-[var(--border-strong)] flex flex-col items-center justify-center text-center px-5 backdrop-blur-sm"
      >
        <motion.div
          animate={{ scale: [1, 1.06, 1] }}
          transition={{ duration: 3.5, repeat: Infinity, ease: 'easeInOut' }}
        >
          <BrainCircuit className="w-11 h-11 sm:w-12 sm:h-12 text-[var(--accent-gold)] mb-2.5" />
        </motion.div>
        <div className="font-display font-semibold text-base sm:text-lg tracking-tight">
          Hindsight Core
        </div>
        <div className="text-[11px] tracking-widest uppercase text-[var(--text-muted)] mt-1">
          Retain • Recall • Reflect
        </div>
      </motion.div>
    </div>
  );
};
