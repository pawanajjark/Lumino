import React, { createContext, useContext } from 'react';
import type { LuminoConfig } from '../types';

const LuminoContext = createContext<LuminoConfig | null>(null);

export const useLumino = () => {
  const context = useContext(LuminoContext);
  if (!context) {
    throw new Error('useLumino must be used within a LuminoProvider');
  }
  return context;
};

interface LuminoProviderProps {
  config: LuminoConfig;
  children: React.ReactNode;
}

export const LuminoProvider: React.FC<LuminoProviderProps> = ({ config, children }) => {
  return (
    <LuminoContext.Provider value={config}>
      {children}
    </LuminoContext.Provider>
  );
};
