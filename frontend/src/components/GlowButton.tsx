import React from 'react';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';

interface GlowButtonProps {
  onClick: () => void;
  children: React.ReactNode;
}

export const GlowButton: React.FC<GlowButtonProps> = ({ onClick, children }) => {
  return (
    <motion.button
      onClick={onClick}
      whileHover={{ y: -2, scale: 1.015 }}
      whileTap={{ scale: 0.985 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
      className="group relative inline-flex items-center gap-2.5 px-7 py-3.5 rounded-xl font-display font-semibold text-sm bg-gradient-to-r from-[#EBD9B4] via-[#D9BC83] to-[#927344] text-[#101010] shadow-[0_0_28px_rgba(217,188,131,0.28)] hover:shadow-[0_0_42px_rgba(217,188,131,0.48)] transition-shadow overflow-hidden cursor-pointer"
    >
      {/* Subtle champagne light sweep on hover */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-700 ease-out bg-gradient-to-r from-transparent via-white/30 to-transparent"
      />
      <span className="relative z-10">{children}</span>
      <ArrowRight className="relative z-10 w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
    </motion.button>
  );
};
