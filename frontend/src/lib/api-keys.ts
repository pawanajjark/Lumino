import crypto from 'crypto';

// API Key generation utilities
export class ApiKeyManager {
  
  // Generate publishable key (pk_)
  static generatePublishableKey(): string {
    const randomBytes = crypto.randomBytes(24);
    return `pk_live_${randomBytes.toString('base64url')}`;
  }
  
  // Generate secret key (sk_)
  static generateSecretKey(): string {
    const randomBytes = crypto.randomBytes(32);
    return `sk_live_${randomBytes.toString('base64url')}`;
  }
  
  // Validate API key format
  static isValidApiKey(key: string): boolean {
    return /^(pk|sk)_live_[A-Za-z0-9_-]+$/.test(key);
  }
  
  // Check if key is publishable (safe for client-side)
  static isPublishableKey(key: string): boolean {
    return key.startsWith('pk_');
  }
  
  // Check if key is secret (server-side only)
  static isSecretKey(key: string): boolean {
    return key.startsWith('sk_');
  }
  
  // Extract merchant ID from hashed key
  static hashApiKey(key: string): string {
    return crypto.createHash('sha256').update(key).digest('hex').substring(0, 16);
  }
}

// Merchant data structure
export interface Merchant {
  id: string;
  email: string;
  businessName: string;
  stacksAddress: string;
  publicKey: string;
  secretKeyHash: string; // Only store hash of secret key
  createdAt: string;
  isActive: boolean;
}

// In-memory storage (replace with database in production)
export class MerchantStore {
  private static merchants = new Map<string, Merchant>();
  private static keyToMerchant = new Map<string, string>(); // keyHash -> merchantId
  
  static createMerchant(data: {
    email: string;
    businessName: string;
    stacksAddress: string;
  }): { merchant: Merchant; secretKey: string } {
    const merchantId = crypto.randomUUID();
    const publicKey = ApiKeyManager.generatePublishableKey();
    const secretKey = ApiKeyManager.generateSecretKey();
    const secretKeyHash = ApiKeyManager.hashApiKey(secretKey);
    
    const merchant: Merchant = {
      id: merchantId,
      email: data.email,
      businessName: data.businessName,
      stacksAddress: data.stacksAddress,
      publicKey,
      secretKeyHash,
      createdAt: new Date().toISOString(),
      isActive: true
    };
    
    this.merchants.set(merchantId, merchant);
    this.keyToMerchant.set(ApiKeyManager.hashApiKey(publicKey), merchantId);
    this.keyToMerchant.set(secretKeyHash, merchantId);
    
    return { merchant, secretKey };
  }
  
  static getMerchantByApiKey(apiKey: string): Merchant | null {
    const keyHash = ApiKeyManager.hashApiKey(apiKey);
    const merchantId = this.keyToMerchant.get(keyHash);
    
    if (!merchantId) return null;
    
    return this.merchants.get(merchantId) || null;
  }
  
  static getMerchantById(merchantId: string): Merchant | null {
    return this.merchants.get(merchantId) || null;
  }
  
  static getAllMerchants(): Merchant[] {
    return Array.from(this.merchants.values());
  }
  
  static deleteMerchant(merchantId: string): boolean {
    const merchant = this.merchants.get(merchantId);
    if (!merchant) return false;
    
    // Remove from both maps
    this.merchants.delete(merchantId);
    this.keyToMerchant.delete(ApiKeyManager.hashApiKey(merchant.publicKey));
    this.keyToMerchant.delete(merchant.secretKeyHash);
    
    return true;
  }
}
