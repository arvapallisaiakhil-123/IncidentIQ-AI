import React, { createContext, useContext, useEffect, useState } from 'react';

export type ThemeMode = 'dark' | 'light';
export type VisualMode = 'performance' | 'balanced' | 'cinematic';

interface ThemeContextValue {
  theme: ThemeMode;
  toggleTheme: () => void;
  setTheme: (mode: ThemeMode) => void;
  visualMode: VisualMode;
  setVisualMode: (mode: VisualMode) => void;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setThemeState] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem('incidentiq-theme');
    return saved === 'light' || saved === 'dark' ? saved : 'dark';
  });
  const [visualMode, setVisualModeState] = useState<VisualMode>(() => {
    const saved = localStorage.getItem('incidentiq-visual-mode');
    return saved === 'performance' || saved === 'balanced' || saved === 'cinematic' ? saved : 'balanced';
  });

  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('light', 'dark');
    root.classList.add(theme);
    localStorage.setItem('incidentiq-theme', theme);
  }, [theme]);

  const setVisualMode = (mode: VisualMode) => {
    setVisualModeState(mode);
    localStorage.setItem('incidentiq-visual-mode', mode);
  };

  const toggleTheme = () => setThemeState((prev) => (prev === 'dark' ? 'light' : 'dark'));
  const setTheme = (mode: ThemeMode) => setThemeState(mode);

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, setTheme, visualMode, setVisualMode }}>
      {children}
    </ThemeContext.Provider>
  );
};

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return ctx;
}
