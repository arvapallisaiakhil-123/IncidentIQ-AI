import React from 'react';
import { motion } from 'framer-motion';

export const AnimatedHeadline: React.FC = () => {
  const words = ['Intelligence', 'That'];

  return (
    <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-[1.08]">
      {words.map((word, idx) => (
        <motion.span
          key={word}
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.08 * idx, ease: [0.22, 1, 0.36, 1] }}
          className="inline-block mr-3"
        >
          {word}
        </motion.span>
      ))}
      <motion.span
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.65, delay: 0.22, ease: [0.22, 1, 0.36, 1] }}
        className="inline-block champagne-gradient-text drop-shadow-[0_0_24px_rgba(217,188,131,0.28)]"
      >
        Evolves.
      </motion.span>
    </h1>
  );
};
