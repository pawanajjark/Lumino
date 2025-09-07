import { NextRequest } from 'next/server';
import { ApiKeyManager, MerchantStore, type Merchant } from './api-keys';

export interface AuthenticatedRequest extends NextRequest {
  merchant?: Merchant;
}

// Authentication result
export interface AuthResult {
  success: boolean;
  merchant?: Merchant;
  error?: string;
}

export class AuthMiddleware {
  
  /**
   * Authenticate API request using API key
   */
  static authenticateApiKey(request: NextRequest): AuthResult {
    // Get API key from Authorization header or query param
    const authHeader = request.headers.get('authorization');
    const apiKey = authHeader?.replace('Bearer ', '') || 
                   request.nextUrl.searchParams.get('api_key');
    
    if (!apiKey) {
      return {
        success: false,
        error: 'Missing API key. Provide via Authorization header or api_key query parameter.'
      };
    }
    
    // Validate API key format
    if (!ApiKeyManager.isValidApiKey(apiKey)) {
      return {
        success: false,
        error: 'Invalid API key format. Must be pk_live_* or sk_live_*'
      };
    }
    
    // Find merchant by API key
    const merchant = MerchantStore.getMerchantByApiKey(apiKey);
    if (!merchant) {
      return {
        success: false,
        error: 'Invalid API key. No merchant found.'
      };
    }
    
    // Check if merchant is active
    if (!merchant.isActive) {
      return {
        success: false,
        error: 'Merchant account is inactive. Please contact support.'
      };
    }
    
    return {
      success: true,
      merchant
    };
  }
  
  /**
   * Require secret key authentication (server-side only)
   */
  static requireSecretKey(request: NextRequest): AuthResult {
    const authResult = this.authenticateApiKey(request);
    
    if (!authResult.success) {
      return authResult;
    }
    
    const authHeader = request.headers.get('authorization');
    const apiKey = authHeader?.replace('Bearer ', '') || 
                   request.nextUrl.searchParams.get('api_key');
    
    if (!apiKey || !ApiKeyManager.isSecretKey(apiKey)) {
      return {
        success: false,
        error: 'Secret key required. Use sk_live_* key for this endpoint.'
      };
    }
    
    return authResult;
  }
  
  /**
   * Allow both publishable and secret keys
   */
  static requireAnyKey(request: NextRequest): AuthResult {
    return this.authenticateApiKey(request);
  }
}

// Helper to create authenticated error responses
export function authErrorResponse(error: string, status: number = 401) {
  return Response.json({ error }, { status });
}

// Helper to create success response with merchant context
export function createAuthenticatedResponse(data: any, merchant: Merchant) {
  return Response.json({
    ...data,
    merchant_id: merchant.id,
    test_mode: true // Since we're on testnet
  });
}
