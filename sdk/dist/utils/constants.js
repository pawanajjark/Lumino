"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PAYMENT_STATUSES = exports.CURRENCIES = exports.NETWORKS = exports.CONTRACT_NAME = exports.CONTRACT_ADDRESS = exports.TESTNET_BASE_URL = exports.DEFAULT_BASE_URL = void 0;
// Default configuration values
exports.DEFAULT_BASE_URL = 'https://lumino-stx-gateway.vercel.app';
exports.TESTNET_BASE_URL = 'http://localhost:3000';
// Contract constants
exports.CONTRACT_ADDRESS = 'STSK20J22GK8YK9Q2RE7S574HF6Y616AJ2N9CF6Z';
exports.CONTRACT_NAME = 'lumino-stx';
// Network constants
exports.NETWORKS = {
    TESTNET: 'testnet',
    MAINNET: 'mainnet'
};
// Currency constants
exports.CURRENCIES = {
    STX: 'STX'
};
// Payment status constants
exports.PAYMENT_STATUSES = {
    CREATED: 'created',
    PROCESSING: 'processing',
    SUCCEEDED: 'succeeded',
    FAILED: 'failed',
    REFUNDED: 'refunded'
};
