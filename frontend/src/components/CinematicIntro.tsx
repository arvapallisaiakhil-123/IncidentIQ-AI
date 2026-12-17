import React, { useEffect } from 'react';
import { motion } from 'framer-motion';
import { SkipForward } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

interface CinematicIntroProps {
  onComplete: () => void;
}

export const CinematicIntro: React.FC<CinematicIntroProps> = ({ onComplete }) => {
  const { visualMode } = useTheme();

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || visualMode === 'performance') {
      onComplete();
      return;
    }
    const timer = setTimeout(onComplete, 4800);
    return () => clearTimeout(timer);
  }, [onComplete, visualMode]);

  return (
    <motion.div
      initial={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.6 }}
      className="fixed inset-0 z-50 bg-[#101010] text-[#F5F1E7] flex flex-col items-center justify-center overflow-hidden"
    >
      <button
        onClick={onComplete}
        className="absolute top-6 right-6 inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#D9BC83]/40 text-xs text-[#EBD9B4] hover:bg-[#D9BC83]/15 transition-colors cursor-pointer"
      >
        Skip Intro <SkipForward className="w-3.5 h-3.5" />
      </button>

      <div className="relative flex items-center justify-center w-64 h-64">
        <motion.div
          initial={{ scale: 0.4, opacity: 0 }}
          animate={{ scale: 1, opacity: 1, rotate: 360 }}
          transition={{ duration: 2.4, ease: 'easeOut' }}
          className="absolute inset-0 rounded-full border-2 border-dashed border-[#D9BC83]/50"
        />
        <motion.div
          initial={{ scale: 0.6, opacity: 0 }}
          animate={{ scale: 1, opacity: 1, rotate: -360 }}
          transition={{ duration: 2.8, ease: 'easeOut' }}
          className="absolute inset-6 rounded-full border border-[#927344]/60"
        />
        <motion.div
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: [0.9, 1.05, 1], opacity: 1 }}
          transition={{ duration: 1.6, ease: 'easeOut' }}
          className="text-center space-y-2 z-10"
        >
          <div className="font-display text-3xl font-bold tracking-tight champagne-gradient-text">
            IncidentIQ AI
          </div>
          <motion.p
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.8, duration: 0.7 }}
            className="text-xs tracking-widest uppercase text-[#EBD9B4]/80"
          >
            Every Incident Becomes Intelligence
          </motion.p>
        </motion.div>
      </div>
    </motion.div>
  );
};
