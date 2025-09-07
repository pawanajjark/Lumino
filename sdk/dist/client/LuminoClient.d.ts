import type { LuminoConfig, ApiKeyValidationResponse } from '../types';
export declare class LuminoClient {
    private config;
    constructor(config: LuminoConfig);
    validateApiKey(): Promise<ApiKeyValidationResponse>;
    getPayments(): Promise<any>;
    getContractInfo(): Promise<any>;
    getStats(): Promise<any>;
    private makeRequest;
}
