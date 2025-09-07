'use client';

import { useState } from 'react';
import Link from 'next/link';

export default function ApiDemoPage() {
  const [merchantData, setMerchantData] = useState({
    email: '',
    businessName: '',
    stacksAddress: ''
  });
  
  const [apiKeys, setApiKeys] = useState<{
    publishable_key: string;
    secret_key: string;
  } | null>(null);
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [checkoutUrl, setCheckoutUrl] = useState('');

  const handleMerchantSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const response = await fetch('/api/merchants/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(merchantData)
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Signup failed');
      }

      setApiKeys(data.api_keys);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Signup failed');
    } finally {
      setLoading(false);
    }
  };

  const createCheckoutSession = async () => {
    if (!apiKeys) return;

    try {
      setLoading(true);
      const response = await fetch('/api/checkout/sessions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKeys.secret_key}`
        },
        body: JSON.stringify({
          amount: 1000000, // 0.01 sBTC
          description: 'Test Payment - SDK Demo',
          client_reference_id: `demo_${Date.now()}`,
          success_url: window.location.origin + '/success',
          cancel_url: window.location.origin + '/cancel'
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to create checkout session');
      }

      setCheckoutUrl(data.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create checkout session');
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    alert('Copied to clipboard!');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900">
      {/* Background Effects */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-yellow-500/5 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-blue-400/5 rounded-full blur-3xl animate-pulse delay-1000"></div>
      </div>

      {/* Header */}
      <header className="relative z-10 bg-black/90 backdrop-blur-md border-b border-yellow-500/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <Link href="/" className="text-gray-300 hover:text-yellow-400 transition-colors">
              ← Back to Home
            </Link>
            <h1 className="text-2xl font-bold text-white bg-gradient-to-r from-yellow-400 to-yellow-600 bg-clip-text text-transparent">
              API Demo - Your Stripe for sBTC
            </h1>
            <Link 
              href="/docs" 
              className="text-gray-300 hover:text-yellow-400 transition-colors"
            >
              View Docs →
            </Link>
          </div>
        </div>
      </header>

      <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-white mb-4">
            Experience the Complete Developer Flow
          </h2>
          <p className="text-gray-400 text-lg">
            From merchant signup to live payments - just like Stripe, but for sBTC
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Step 1: Merchant Signup */}
          <div className="bg-gray-800/50 p-6 rounded-lg border border-blue-500/20 backdrop-blur-sm">
            <h3 className="text-xl font-semibold text-white mb-4">
              1️⃣ Create Merchant Account
            </h3>
            
            {!apiKeys ? (
              <form onSubmit={handleMerchantSignup} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Business Email
                  </label>
                  <input
                    type="email"
                    required
                    className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-md text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    value={merchantData.email}
                    onChange={(e) => setMerchantData({ ...merchantData, email: e.target.value })}
                    placeholder="merchant@example.com"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Business Name
                  </label>
                  <input
                    type="text"
                    required
                    className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-md text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    value={merchantData.businessName}
                    onChange={(e) => setMerchantData({ ...merchantData, businessName: e.target.value })}
                    placeholder="My Awesome Business"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Stacks Address (where you'll receive payments)
                  </label>
                  <input
                    type="text"
                    required
                    className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-md text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    value={merchantData.stacksAddress}
                    onChange={(e) => setMerchantData({ ...merchantData, stacksAddress: e.target.value })}
                    placeholder="ST2T5QMZ2AS5N2P6V0S51EVYVKV32QD44DR9T3FRR"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 disabled:opacity-50 font-medium"
                >
                  {loading ? 'Creating Account...' : '🚀 Create Merchant Account'}
                </button>
              </form>
            ) : (
              <div className="space-y-4">
                <div className="bg-green-900/20 border border-green-500/30 rounded-md p-4">
                  <p className="text-green-400 font-medium mb-2">✅ Account Created!</p>
                  <p className="text-sm text-gray-300">Your API keys are ready to use.</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Publishable Key (for client-side)
                  </label>
                  <div className="flex items-center space-x-2">
                    <code className="flex-1 px-3 py-2 bg-gray-900 border border-gray-600 rounded-md text-yellow-400 text-xs break-all">
                      {apiKeys.publishable_key}
                    </code>
                    <button
                      onClick={() => copyToClipboard(apiKeys.publishable_key)}
                      className="px-3 py-2 bg-gray-700 text-gray-300 rounded-md hover:bg-gray-600 text-xs"
                    >
                      Copy
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Secret Key (for server-side)
                  </label>
                  <div className="flex items-center space-x-2">
                    <code className="flex-1 px-3 py-2 bg-gray-900 border border-gray-600 rounded-md text-red-400 text-xs break-all">
                      {apiKeys.secret_key}
                    </code>
                    <button
                      onClick={() => copyToClipboard(apiKeys.secret_key)}
                      className="px-3 py-2 bg-gray-700 text-gray-300 rounded-md hover:bg-gray-600 text-xs"
                    >
                      Copy
                    </button>
                  </div>
                  <p className="text-xs text-yellow-400 mt-1">
                    ⚠️ Keep this secret! Only use on your server.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Step 2: Create Payment */}
          <div className="bg-gray-800/50 p-6 rounded-lg border border-purple-500/20 backdrop-blur-sm">
            <h3 className="text-xl font-semibold text-white mb-4">
              2️⃣ Create Hosted Checkout
            </h3>

            {!apiKeys ? (
              <div className="text-gray-400 text-center py-8">
                Complete step 1 first to get your API keys
              </div>
            ) : !checkoutUrl ? (
              <div className="space-y-4">
                <p className="text-gray-300 text-sm mb-4">
                  Create a hosted checkout session (like Stripe Checkout)
                </p>
                
                <div className="bg-gray-900/50 p-4 rounded-md border border-gray-600">
                  <p className="text-xs text-gray-400 mb-2">API Call Preview:</p>
                  <pre className="text-xs text-green-400 overflow-x-auto">
{`curl -X POST /api/checkout/sessions \\
  -H "Authorization: Bearer ${apiKeys.secret_key.substring(0, 20)}..." \\
  -d '{
    "amount": 1000000,
    "description": "Test Payment - SDK Demo"
  }'`}
                  </pre>
                </div>

                <button
                  onClick={createCheckoutSession}
                  disabled={loading}
                  className="w-full bg-purple-600 text-white py-2 px-4 rounded-md hover:bg-purple-700 disabled:opacity-50 font-medium"
                >
                  {loading ? 'Creating Session...' : '💳 Create Checkout Session'}
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="bg-purple-900/20 border border-purple-500/30 rounded-md p-4">
                  <p className="text-purple-400 font-medium mb-2">✅ Checkout Session Created!</p>
                  <p className="text-sm text-gray-300">Your hosted checkout page is ready.</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Hosted Checkout URL
                  </label>
                  <div className="flex items-center space-x-2">
                    <code className="flex-1 px-3 py-2 bg-gray-900 border border-gray-600 rounded-md text-purple-400 text-xs break-all">
                      {checkoutUrl}
                    </code>
                    <button
                      onClick={() => copyToClipboard(checkoutUrl)}
                      className="px-3 py-2 bg-gray-700 text-gray-300 rounded-md hover:bg-gray-600 text-xs"
                    >
                      Copy
                    </button>
                  </div>
                </div>

                <a
                  href={checkoutUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block w-full bg-green-600 text-white py-2 px-4 rounded-md hover:bg-green-700 font-medium text-center"
                >
                  🚀 Open Checkout Page
                </a>
              </div>
            )}
          </div>
        </div>

        {/* Step 3: SDK Integration */}
        <div className="mt-8 bg-gray-800/50 p-6 rounded-lg border border-yellow-500/20 backdrop-blur-sm">
          <h3 className="text-xl font-semibold text-white mb-4">
            3️⃣ SDK Integration Examples
          </h3>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div>
              <h4 className="font-medium text-white mb-3">React Component (coming soon)</h4>
              <pre className="bg-gray-900/50 p-4 rounded-md text-sm text-blue-400 overflow-x-auto">
{`npm install @prism/sbtc-sdk

import { PrismCheckout } from '@prism/sbtc-sdk';

<PrismCheckout
  apiKey="${apiKeys?.publishable_key || 'pk_live_your_key'}"
  amount={1000000}
  description="Premium Plan"
  onSuccess={(result) => {
    console.log('Payment:', result.paymentId);
  }}
/>`}
              </pre>
            </div>

            <div>
              <h4 className="font-medium text-white mb-3">Direct API Integration</h4>
              <pre className="bg-gray-900/50 p-4 rounded-md text-sm text-green-400 overflow-x-auto">
{`// Create payment intent
const response = await fetch('/api/payments', {
  method: 'POST',
  headers: {
    'Authorization': 'Bearer ${apiKeys?.publishable_key || 'pk_live_your_key'}',
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    amount: 1000000,
    description: 'Test payment'
  })
});`}
              </pre>
            </div>
          </div>

          <div className="mt-6 bg-yellow-900/20 border border-yellow-500/30 rounded-md p-4">
            <p className="text-yellow-400 text-sm">
              <strong>🎯 Perfect Stripe-like Experience:</strong> Familiar API patterns, comprehensive documentation, 
              and the same developer experience you love - but for Bitcoin via sBTC!
            </p>
          </div>
        </div>

        {error && (
          <div className="mt-6 bg-red-900/20 border border-red-500/30 rounded-md p-4">
            <p className="text-red-400">{error}</p>
          </div>
        )}

        {/* Next Steps */}
        <div className="mt-8 text-center">
          <h3 className="text-lg font-semibold text-white mb-4">Ready to integrate?</h3>
          <div className="flex justify-center space-x-4">
            <Link
              href="/docs"
              className="bg-blue-600 text-white px-6 py-3 rounded-md hover:bg-blue-700 font-medium"
            >
              📚 View Documentation
            </Link>
            <Link
              href="/dashboard"
              className="bg-gray-700 text-white px-6 py-3 rounded-md hover:bg-gray-600 font-medium"
            >
              📊 Merchant Dashboard
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
