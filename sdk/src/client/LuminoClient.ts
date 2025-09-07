import type { LuminoConfig, CheckoutSession, CreateCheckoutSessionRequest } from '../types';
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

    if (!this.config.apiKey.startsWith('pk_') && !this.config.apiKey.startsWith('sk_')) {
      throw new Error('Invalid API key format. Must start with pk_ or sk_');
    }
  }

  async createCheckoutSession(request: CreateCheckoutSessionRequest): Promise<CheckoutSession> {
    const response = await this.makeRequest('/api/checkout/sessions', {
      method: 'POST',
      body: JSON.stringify(request)
    });

    if (!response.success) {
      throw new Error(response.error || 'Failed to create checkout session');
    }

    return response;
  }

  async getCheckoutSession(sessionId: string): Promise<CheckoutSession> {
    const response = await this.makeRequest(`/api/checkout/sessions/${sessionId}`, {
      method: 'GET'
    });

    if (!response.success) {
      throw new Error(response.error || 'Failed to retrieve checkout session');
    }

    return response;
  }

  async createPayment(request: {
    amount: number;
    description: string;
    clientReference: string;
    metadata?: string;
  }) {
    const response = await this.makeRequest('/api/payments', {
      method: 'POST',
      body: JSON.stringify(request)
    });

    if (!response.success) {
      throw new Error(response.error || 'Failed to create payment');
    }

    return response;
  }

  async getPayment(reference: string) {
    const response = await this.makeRequest(`/api/payments?reference=${encodeURIComponent(reference)}`, {
      method: 'GET'
    });

    if (!response.success) {
      throw new Error(response.error || 'Failed to retrieve payment');
    }

    return response;
  }

  private async makeRequest(endpoint: string, options: RequestInit = {}) {
    const url = `${this.config.baseUrl}${endpoint}`;
    
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${this.config.apiKey}`,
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
