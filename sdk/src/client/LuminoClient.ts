import type { LuminoConfig, ApiKeyValidationResponse } from '../types';
import { DEFAULT_BASE_URL } from '../utils/constants';

export class LuminoClient {
  private config: LuminoConfig;

  constructor(config: LuminoConfig) {
    this.config = {
      baseUrl: DEFAULT_BASE_URL,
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

  async validateApiKey(): Promise<ApiKeyValidationResponse> {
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

  private async makeRequest(endpoint: string, options: RequestInit = {}) {
    const url = `${this.config.baseUrl}${endpoint}`;
    
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...((options.headers as Record<string, string>) || {})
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
