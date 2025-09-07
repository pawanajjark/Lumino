export interface LuminoConfig {
  apiKey: string;
  baseUrl?: string;
  testMode?: boolean;
}

export interface LuminoCheckoutProps {
  apiKey: string;
  amount: number;
  description: string;
  metadata?: Record<string, any>;
  clientReferenceId?: string;
  successUrl?: string;
  cancelUrl?: string;
  onSuccess?: (result: PaymentResult) => void;
  onError?: (error: string) => void;
  onCancel?: () => void;
  className?: string;
  children?: React.ReactNode;
}

export interface PaymentResult {
  paymentId: string;
  transactionId?: string;
  amount: number;
  currency: string;
  status: 'succeeded' | 'processing';
}

export interface CheckoutSession {
  id: string;
  url: string;
  amount: number;
  currency: string;
  description: string;
  status: 'open' | 'complete' | 'expired';
  expires_at: string;
  created: string;
  test_mode: boolean;
}

export interface CreateCheckoutSessionRequest {
  amount: number;
  description: string;
  currency?: string;
  metadata?: string;
  client_reference_id?: string;
  success_url?: string;
  cancel_url?: string;
}
