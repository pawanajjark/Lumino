import React from 'react';
import type { LuminoConfig } from '../types';
export declare const useLumino: () => LuminoConfig;
interface LuminoProviderProps {
    config: LuminoConfig;
    children: React.ReactNode;
}
export declare const LuminoProvider: React.FC<LuminoProviderProps>;
export {};
