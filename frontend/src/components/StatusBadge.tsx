import React from 'react';
import { motion } from 'framer-motion';

interface StatusBadgeProps {
  status: 'checking' | 'connected' | 'offline';
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status }) => {
  const dotColor =
    status === 'connected'
      ? 'bg-[var(--status-success)]'
      : status === 'checking'
        ? 'bg-[var(--status-warning)]'
        : 'bg-[var(--status-critical)]';

  const label =
    status === 'connected'
      ? 'Backend: Online'
      : status === 'checking'
        ? 'Backend: Checking'
        : 'Backend: Offline';

  return (
    <motion.span
      initial={{ opacity: 0, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="hidden sm:inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-medium border border-[var(--border-subtle)] bg-[var(--bg-card)] backdrop-blur-sm"
    >
      <span className="relative flex h-2 w-2">
        <span
          className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${dotColor}`}
        />
        <span className={`relative inline-flex rounded-full h-2 w-2 ${dotColor}`} />
      </span>
      <span className="transition-colors duration-200">{label}</span>
    </motion.span>
  );
};
