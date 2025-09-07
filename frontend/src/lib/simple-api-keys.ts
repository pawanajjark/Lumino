import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

// Simple API key structure - one key per wallet
export interface ApiKeyData {
  walletAddress: string;
  apiKey: string;
  createdAt: string;
  isActive: boolean;
}

// JSON file storage
const API_KEYS_FILE = path.join(process.cwd(), 'data', 'api-keys.json');

export class SimpleApiKeyManager {
  
  // Generate a single API key (like lum_abc123...)
  static generateApiKey(): string {
    const randomBytes = crypto.randomBytes(16);
    return `lum_${randomBytes.toString('hex')}`;
  }
  
  // Ensure data directory exists
  static ensureDataDir(): void {
    const dataDir = path.dirname(API_KEYS_FILE);
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
  }
  
  // Load API keys from JSON file
  static loadApiKeys(): Record<string, ApiKeyData> {
    try {
      this.ensureDataDir();
      if (!fs.existsSync(API_KEYS_FILE)) {
        return {};
      }
      const data = fs.readFileSync(API_KEYS_FILE, 'utf8');
      return JSON.parse(data);
    } catch (error) {
      console.error('Error loading API keys:', error);
      return {};
    }
  }
  
  // Save API keys to JSON file
  static saveApiKeys(apiKeys: Record<string, ApiKeyData>): void {
    try {
      this.ensureDataDir();
      fs.writeFileSync(API_KEYS_FILE, JSON.stringify(apiKeys, null, 2));
    } catch (error) {
      console.error('Error saving API keys:', error);
      throw new Error('Failed to save API keys');
    }
  }
  
  // Get or create API key for wallet address
  static getOrCreateApiKey(walletAddress: string): ApiKeyData {
    const apiKeys = this.loadApiKeys();
    
    // Check if wallet already has an API key
    const existingKey = Object.values(apiKeys).find(
      keyData => keyData.walletAddress === walletAddress && keyData.isActive
    );
    
    if (existingKey) {
      console.log(`✅ Found existing API key for wallet: ${walletAddress}`);
      return existingKey;
    }
    
    // Generate new API key
    const apiKey = this.generateApiKey();
    const keyData: ApiKeyData = {
      walletAddress,
      apiKey,
      createdAt: new Date().toISOString(),
      isActive: true
    };
    
    // Save to JSON file
    apiKeys[apiKey] = keyData;
    this.saveApiKeys(apiKeys);
    
    console.log(`🔑 Generated new API key for wallet: ${walletAddress} -> ${apiKey}`);
    return keyData;
  }
  
  // Get wallet address by API key
  static getWalletByApiKey(apiKey: string): string | null {
    const apiKeys = this.loadApiKeys();
    const keyData = apiKeys[apiKey];
    
    if (!keyData || !keyData.isActive) {
      return null;
    }
    
    return keyData.walletAddress;
  }
  
  // Validate API key format
  static isValidApiKeyFormat(apiKey: string): boolean {
    return /^lum_[a-f0-9]{32}$/.test(apiKey);
  }
  
  // Get API key by wallet address
  static getApiKeyByWallet(walletAddress: string): string | null {
    const apiKeys = this.loadApiKeys();
    
    const keyData = Object.values(apiKeys).find(
      data => data.walletAddress === walletAddress && data.isActive
    );
    
    return keyData?.apiKey || null;
  }
  
  // Deactivate API key (soft delete)
  static deactivateApiKey(apiKey: string): boolean {
    const apiKeys = this.loadApiKeys();
    
    if (apiKeys[apiKey]) {
      apiKeys[apiKey].isActive = false;
      this.saveApiKeys(apiKeys);
      return true;
    }
    
    return false;
  }
  
  // Get all active API keys (for admin purposes)
  static getAllActiveKeys(): ApiKeyData[] {
    const apiKeys = this.loadApiKeys();
    return Object.values(apiKeys).filter(keyData => keyData.isActive);
  }
}
