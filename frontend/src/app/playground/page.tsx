'use client';

import React, { useState, useEffect } from 'react';
import STXPayment from '@/components/STXPayment';

export default function PlaygroundPage() {
  const [apiKey, setApiKey] = useState('lum_demo_key_for_testing');
  const [amount, setAmount] = useState(5000000); // 5 STX in microSTX
  const [description, setDescription] = useState('Premium Plan Subscription');
  const [codeString, setCodeString] = useState('');

  // Generate the code string based on current props
  useEffect(() => {
    const code = `import { STXPayment } from '@lumino/react';

function MyApp() {
  const handleSuccess = (paymentId, transactionId) => {
    console.log('Payment successful!', { paymentId, transactionId });
    // Handle successful payment
  };

  const handleError = (error) => {
    console.error('Payment failed:', error);
    // Handle payment error
  };

  const handleConnect = (address) => {
    console.log('Wallet connected:', address);
    // Handle wallet connection
  };

  return (
    <STXPayment
      apiKey="${apiKey}"
      amount={${amount}}
      description="${description}"
      onSuccess={handleSuccess}
      onError={handleError}
      onConnect={handleConnect}
    />
  );
}`;
    setCodeString(code);
  }, [apiKey, amount, description]);

  const formatSTX = (microSTX: number) => {
    return (microSTX / 1000000).toFixed(6);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Lumino Playground</h1>
              <p className="text-gray-600 mt-1">Test the STX Payment component with live code editing</p>
            </div>
            <div className="flex items-center space-x-4">
              <a
                href="/dashboard"
                className="text-gray-600 hover:text-gray-900 font-medium"
              >
                Dashboard
              </a>
              <a
                href="/docs"
                className="text-gray-600 hover:text-gray-900 font-medium"
              >
                Docs
              </a>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          
          {/* Left Side - Configuration & Code */}
          <div className="space-y-6">
            
            {/* Configuration Panel */}
            <div className="bg-white rounded-lg shadow border p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">Configuration</h2>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    API Key
                  </label>
                  <input
                    type="text"
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 font-mono text-sm"
                    placeholder="Enter your API key..."
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Get your API key from the dashboard after connecting your wallet
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Amount (in microSTX)
                  </label>
                  <div className="flex space-x-2">
                    <input
                      type="number"
                      value={amount}
                      onChange={(e) => setAmount(parseInt(e.target.value) || 0)}
                      className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      placeholder="5000000"
                    />
                    <div className="flex items-center px-3 py-2 bg-gray-100 border border-gray-300 rounded-lg text-sm text-gray-600">
                      = {formatSTX(amount)} STX
                    </div>
                  </div>
                  <div className="flex space-x-2 mt-2">
                    <button
                      onClick={() => setAmount(1000000)}
                      className="px-3 py-1 text-xs bg-gray-100 hover:bg-gray-200 rounded border"
                    >
                      1 STX
                    </button>
                    <button
                      onClick={() => setAmount(5000000)}
                      className="px-3 py-1 text-xs bg-gray-100 hover:bg-gray-200 rounded border"
                    >
                      5 STX
                    </button>
                    <button
                      onClick={() => setAmount(10000000)}
                      className="px-3 py-1 text-xs bg-gray-100 hover:bg-gray-200 rounded border"
                    >
                      10 STX
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Description
                  </label>
                  <input
                    type="text"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="Payment description..."
                  />
                </div>
              </div>
            </div>

            {/* Code Display */}
            <div className="bg-white rounded-lg shadow border">
              <div className="flex items-center justify-between px-6 py-4 border-b">
                <h2 className="text-xl font-semibold text-gray-900">React Code</h2>
                <button
                  onClick={() => navigator.clipboard.writeText(codeString)}
                  className="flex items-center space-x-2 px-3 py-1 text-sm bg-gray-100 hover:bg-gray-200 rounded border"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                  </svg>
                  <span>Copy</span>
                </button>
              </div>
              <div className="p-6">
                <pre className="bg-gray-900 text-gray-100 p-4 rounded-lg overflow-x-auto text-sm">
                  <code>{codeString}</code>
                </pre>
              </div>
            </div>

            {/* Installation Instructions */}
            <div className="bg-white rounded-lg shadow border p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">Installation</h2>
              <div className="space-y-3">
                <div>
                  <p className="text-sm text-gray-600 mb-2">Install the package:</p>
                  <pre className="bg-gray-900 text-gray-100 p-3 rounded text-sm">
                    <code>npm install @lumino/react</code>
                  </pre>
                </div>
                <div>
                  <p className="text-sm text-gray-600 mb-2">Import and use:</p>
                  <pre className="bg-gray-900 text-gray-100 p-3 rounded text-sm">
                    <code>import &#123; STXPayment &#125; from '@lumino/react';</code>
                  </pre>
                </div>
              </div>
            </div>
          </div>

          {/* Right Side - Live Preview */}
          <div className="space-y-6">
            
            {/* Preview Header */}
            <div className="bg-white rounded-lg shadow border p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-2">Live Preview</h2>
              <p className="text-gray-600 text-sm">
                This is how the component will look in your application. 
                Connect a testnet wallet to test the full payment flow.
              </p>
            </div>

            {/* Component Preview */}
            <div className="bg-white rounded-lg shadow border p-6">
              <div className="bg-gray-50 rounded-lg p-8">
                <STXPayment
                  apiKey={apiKey}
                  amount={amount}
                  description={description}
                  onSuccess={(paymentId, transactionId) => {
                    console.log('✅ Payment successful!', { paymentId, transactionId });
                    alert(`Payment successful! Payment ID: ${paymentId}`);
                  }}
                  onError={(error) => {
                    console.error('❌ Payment failed:', error);
                    alert(`Payment failed: ${error}`);
                  }}
                  onConnect={(address) => {
                    console.log('🔗 Wallet connected:', address);
                  }}
                />
              </div>
            </div>

            {/* Event Log */}
            <div className="bg-white rounded-lg shadow border p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Event Callbacks</h3>
              <div className="space-y-2 text-sm">
                <div className="flex items-start space-x-2">
                  <span className="bg-green-100 text-green-800 px-2 py-1 rounded text-xs font-mono">onSuccess</span>
                  <span className="text-gray-600">Called when payment completes successfully</span>
                </div>
                <div className="flex items-start space-x-2">
                  <span className="bg-red-100 text-red-800 px-2 py-1 rounded text-xs font-mono">onError</span>
                  <span className="text-gray-600">Called when payment fails or encounters an error</span>
                </div>
                <div className="flex items-start space-x-2">
                  <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded text-xs font-mono">onConnect</span>
                  <span className="text-gray-600">Called when user connects their wallet</span>
                </div>
              </div>
              <div className="mt-4 p-3 bg-gray-50 rounded border">
                <p className="text-xs text-gray-600">
                  💡 <strong>Tip:</strong> Open your browser's developer console to see the event logs when testing the component.
                </p>
              </div>
            </div>

            {/* Props Documentation */}
            <div className="bg-white rounded-lg shadow border p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Props</h3>
              <div className="space-y-3 text-sm">
                <div className="border-b pb-2">
                  <div className="flex items-center space-x-2 mb-1">
                    <code className="bg-gray-100 px-2 py-1 rounded text-xs">apiKey</code>
                    <span className="text-red-600 text-xs">required</span>
                  </div>
                  <p className="text-gray-600">Your Lumino API key (get from dashboard)</p>
                </div>
                <div className="border-b pb-2">
                  <div className="flex items-center space-x-2 mb-1">
                    <code className="bg-gray-100 px-2 py-1 rounded text-xs">amount</code>
                    <span className="text-red-600 text-xs">required</span>
                  </div>
                  <p className="text-gray-600">Payment amount in microSTX (1 STX = 1,000,000 microSTX)</p>
                </div>
                <div className="border-b pb-2">
                  <div className="flex items-center space-x-2 mb-1">
                    <code className="bg-gray-100 px-2 py-1 rounded text-xs">description</code>
                    <span className="text-red-600 text-xs">required</span>
                  </div>
                  <p className="text-gray-600">Description of what the payment is for</p>
                </div>
                <div className="border-b pb-2">
                  <div className="flex items-center space-x-2 mb-1">
                    <code className="bg-gray-100 px-2 py-1 rounded text-xs">onSuccess</code>
                    <span className="text-gray-500 text-xs">optional</span>
                  </div>
                  <p className="text-gray-600">Callback function called on successful payment</p>
                </div>
                <div className="border-b pb-2">
                  <div className="flex items-center space-x-2 mb-1">
                    <code className="bg-gray-100 px-2 py-1 rounded text-xs">onError</code>
                    <span className="text-gray-500 text-xs">optional</span>
                  </div>
                  <p className="text-gray-600">Callback function called on payment error</p>
                </div>
                <div>
                  <div className="flex items-center space-x-2 mb-1">
                    <code className="bg-gray-100 px-2 py-1 rounded text-xs">onConnect</code>
                    <span className="text-gray-500 text-xs">optional</span>
                  </div>
                  <p className="text-gray-600">Callback function called when wallet connects</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
