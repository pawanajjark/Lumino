import React, { createContext, useContext } from 'react';
import type { PrismConfig } from '../types';

const PrismContext = createContext<PrismConfig | null>(null);

export const usePrism = () => {
  const context = useContext(PrismContext);
  if (!context) {
    throw new Error('usePrism must be used within a PrismProvider');
  }
  return context;
};

interface PrismProviderProps {
  config: PrismConfig;
  children: React.ReactNode;
}

export const PrismProvider: React.FC<PrismProviderProps> = ({ config, children }) => {
  return (
    <PrismContext.Provider value={config}>
      {children}
    </PrismContext.Provider>
  );
};
