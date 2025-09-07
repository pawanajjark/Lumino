// Default configuration values
export const DEFAULT_BASE_URL = 'https://lumino-sbtc-gateway.vercel.app';
export const TESTNET_BASE_URL = 'http://localhost:3000';

// Network constants
export const NETWORKS = {
  TESTNET: 'testnet',
  MAINNET: 'mainnet'
} as const;

// Currency constants
export const CURRENCIES = {
  SBTC: 'SBTC'
} as const;

// Payment status constants
export const PAYMENT_STATUSES = {
  CREATED: 'created',
  PROCESSING: 'processing',
  SUCCEEDED: 'succeeded',
  FAILED: 'failed',
  REFUNDED: 'refunded'
} as const;
