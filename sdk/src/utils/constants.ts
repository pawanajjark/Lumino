// Default configuration values
export const DEFAULT_BASE_URL = 'https://lumino-stx-gateway.vercel.app';
export const TESTNET_BASE_URL = 'http://localhost:3000';

// Contract constants
export const CONTRACT_ADDRESS = 'STSK20J22GK8YK9Q2RE7S574HF6Y616AJ2N9CF6Z';
export const CONTRACT_NAME = 'lumino-stx';

// Network constants
export const NETWORKS = {
  TESTNET: 'testnet',
  MAINNET: 'mainnet'
} as const;

// Currency constants
export const CURRENCIES = {
  STX: 'STX'
} as const;

// Payment status constants
export const PAYMENT_STATUSES = {
  CREATED: 'created',
  PROCESSING: 'processing',
  SUCCEEDED: 'succeeded',
  FAILED: 'failed',
  REFUNDED: 'refunded'
} as const;
