"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.LuminoClient = void 0;
const constants_1 = require("../utils/constants");
class LuminoClient {
    constructor(config) {
        this.config = {
            baseUrl: constants_1.DEFAULT_BASE_URL,
            testMode: true,
            ...config
        };
        if (!this.config.apiKey) {
            throw new Error('API key is required');
        }
        if (!this.config.apiKey.startsWith('lum_')) {
            throw new Error('Invalid API key format. Must start with lum_');
        }
    }
    async validateApiKey() {
        const response = await this.makeRequest('/api/auth', {
            method: 'POST',
            body: JSON.stringify({ apiKey: this.config.apiKey })
        });
        return response;
    }
    async getPayments() {
        const response = await this.makeRequest('/api/payments', {
            method: 'GET'
        });
        if (!response.success) {
            throw new Error(response.error || 'Failed to retrieve payments');
        }
        return response;
    }
    async getContractInfo() {
        const response = await this.makeRequest('/api/contract', {
            method: 'GET'
        });
        if (!response.success) {
            throw new Error(response.error || 'Failed to retrieve contract info');
        }
        return response;
    }
    async getStats() {
        const response = await this.makeRequest('/api/stats', {
            method: 'GET'
        });
        if (!response.success) {
            throw new Error(response.error || 'Failed to retrieve stats');
        }
        return response;
    }
    async makeRequest(endpoint, options = {}) {
        const url = `${this.config.baseUrl}${endpoint}`;
        const headers = {
            'Content-Type': 'application/json',
            ...(options.headers || {})
        };
        const response = await fetch(url, {
            ...options,
            headers
        });
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({ error: 'Request failed' }));
            throw new Error(errorData.error || `HTTP ${response.status}`);
        }
        return response.json();
    }
}
exports.LuminoClient = LuminoClient;
