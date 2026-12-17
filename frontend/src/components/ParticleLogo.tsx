import React from 'react';
import { motion } from 'framer-motion';

export const ParticleLogo: React.FC<{ size?: number }> = ({ size = 44 }) => {
  return (
    <div
      className="relative flex items-center justify-center"
      style={{ width: size, height: size }}
      aria-label="IncidentIQ AI Logo"
    >
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ duration: 24, repeat: Infinity, ease: 'linear' }}
        className="absolute inset-0 rounded-full border border-[var(--accent-gold)]/40 border-dashed"
      />
      <motion.div
        animate={{ scale: [1, 1.08, 1], opacity: [0.7, 1, 0.7] }}
        transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
        className="w-3/5 h-3/5 rounded-full bg-gradient-to-br from-[#EBD9B4] via-[#D9BC83] to-[#927344] shadow-[0_0_20px_rgba(217,188,131,0.45)] flex items-center justify-center"
      >
        <div className="w-2 h-2 rounded-full bg-[#101010]" />
      </motion.div>
    </div>
  );
};
