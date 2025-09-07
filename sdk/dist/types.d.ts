export interface LuminoConfig {
    apiKey: string;
    baseUrl?: string;
    testMode?: boolean;
}
export interface STXPaymentProps {
    apiKey: string;
    amount: number;
    description?: string;
    onSuccess?: (paymentId: number, transactionId: string) => void;
    onError?: (error: string) => void;
    onConnect?: (address: string) => void;
    className?: string;
    children?: React.ReactNode;
}
export interface PaymentResult {
    paymentId: number;
    transactionId: string;
    amount: number;
    currency: 'STX';
    status: 'succeeded' | 'processing';
}
export interface PaymentIntent {
    id: number;
    merchant: string;
    amount: number;
    currency: string;
    description: string;
    status: string;
    createdAt: string;
    processedAt?: string;
    metadata: string;
}
export interface ApiKeyValidationResponse {
    success: boolean;
    walletAddress?: string;
    error?: string;
}
