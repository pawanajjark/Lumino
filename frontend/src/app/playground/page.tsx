'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import STXPayment from '@/components/STXPayment';

export default function PlaygroundPage() {
  const [apiKey, setApiKey] = useState('lum_demo_key_for_testing');
  const [amount, setAmount] = useState(50000000); // 50 STX in microSTX (500 tokens)
  const [description, setDescription] = useState('Premium Plan Subscription');
  const [codeString, setCodeString] = useState('');

  // Generate the code string based on current props
  useEffect(() => {
    const code = `import { STXPayment } from '@lumino/react';

function MyApp() {
  const handleSuccess = (paymentId, transactionId) => {
    console.log('Payment successful!', { paymentId, transactionId });
    // Handle successful payment - redirect, update UI, etc.
  };

  const handleError = (error) => {
    console.error('Payment failed:', error);
    // Handle payment error - show retry options, etc.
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

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    // Create a nice toast notification
    const toast = document.createElement('div');
    toast.className = 'fixed top-4 right-4 bg-green-500 text-white px-4 py-2 rounded-lg shadow-lg z-50';
    toast.textContent = 'Copied to clipboard!';
    document.body.appendChild(toast);
    setTimeout(() => document.body.removeChild(toast), 2000);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      {/* Animated Background */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl animate-pulse delay-1000"></div>
        <div className="absolute top-3/4 left-1/2 w-64 h-64 bg-pink-500/10 rounded-full blur-3xl animate-pulse delay-2000"></div>
      </div>

      {/* Header */}
      <header className="relative z-10 bg-black/20 backdrop-blur-md border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Link 
                href="/"
                className="text-gray-300 hover:text-white transition-colors font-medium"
              >
                ← Back to Home
              </Link>
              <div className="flex items-center space-x-3">
                <Image 
                  src="/logo.png" 
                  alt="Lumino Logo" 
                  width={48} 
                  height={48} 
                  className="rounded-xl"
                />
                <div>
                  <h1 className="text-3xl font-bold bg-gradient-to-r from-white to-purple-200 bg-clip-text text-transparent">
                    Lumino Playground
                  </h1>
                  <p className="text-purple-300">Test the STX Payment component with live code editing</p>
                </div>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <Link
                href="/dashboard"
                className="text-gray-300 hover:text-white font-medium transition-colors"
              >
                Dashboard
              </Link>
              <Link
                href="/docs"
                className="text-gray-300 hover:text-white font-medium transition-colors"
              >
                Docs
              </Link>
              <Link
                href="/contract-test"
                className="bg-gradient-to-r from-purple-500 to-pink-500 text-white px-4 py-2 rounded-lg font-medium hover:from-purple-600 hover:to-pink-600 transition-all"
              >
                Live Demo
              </Link>
            </div>
          </div>
        </div>
      </header>

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          
          {/* Left Side - Configuration & Code */}
          <div className="space-y-6">
            
            {/* Configuration Panel */}
            <div className="bg-white/10 backdrop-blur-md rounded-xl border border-white/20 p-6">
              <h2 className="text-2xl font-bold text-white mb-6 flex items-center">
                ⚙️ Configuration
              </h2>
              
              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    API Key
                  </label>
                  <input
                    type="text"
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 font-mono text-sm text-white placeholder-gray-400"
                    placeholder="Enter your API key..."
                  />
                  <p className="text-xs text-gray-400 mt-1">
                    Get your API key from the dashboard after connecting your wallet
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Amount (in microSTX)
                  </label>
                  <div className="flex space-x-2">
                    <input
                      type="number"
                      value={amount}
                      onChange={(e) => setAmount(parseInt(e.target.value) || 0)}
                      className="flex-1 px-3 py-2 bg-white/10 border border-white/20 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 text-white placeholder-gray-400"
                      placeholder="50000000"
                    />
                    <div className="flex items-center px-3 py-2 bg-purple-500/20 border border-purple-500/30 rounded-lg text-sm text-purple-300">
                      = {formatSTX(amount)} STX
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2 mt-3">
                    <button
                      onClick={() => setAmount(10000000)}
                      className="px-3 py-1 text-xs bg-white/10 hover:bg-white/20 text-white rounded border border-white/20 transition-all"
                    >
                      10 STX
                    </button>
                    <button
                      onClick={() => setAmount(50000000)}
                      className="px-3 py-1 text-xs bg-purple-500/20 hover:bg-purple-500/30 text-purple-300 rounded border border-purple-500/30 transition-all"
                    >
                      50 STX (500 tokens)
                    </button>
                    <button
                      onClick={() => setAmount(100000000)}
                      className="px-3 py-1 text-xs bg-white/10 hover:bg-white/20 text-white rounded border border-white/20 transition-all"
                    >
                      100 STX
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Description
                  </label>
                  <input
                    type="text"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 text-white placeholder-gray-400"
                    placeholder="Payment description..."
                  />
                </div>
              </div>
            </div>

            {/* Code Display */}
            <div className="bg-white/10 backdrop-blur-md rounded-xl border border-white/20">
              <div className="flex items-center justify-between px-6 py-4 border-b border-white/20">
                <h2 className="text-2xl font-bold text-white flex items-center">
                  💻 React Code
                </h2>
                <button
                  onClick={() => copyToClipboard(codeString)}
                  className="flex items-center space-x-2 px-4 py-2 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white rounded-lg transition-all text-sm font-medium"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                  </svg>
                  <span>Copy Code</span>
                </button>
              </div>
              <div className="p-6">
                <pre className="bg-black/40 text-purple-300 p-4 rounded-lg overflow-x-auto text-sm border border-white/20">
                  <code>{codeString}</code>
                </pre>
              </div>
            </div>

            {/* Installation Instructions */}
            <div className="bg-white/10 backdrop-blur-md rounded-xl border border-white/20 p-6">
              <h2 className="text-2xl font-bold text-white mb-6 flex items-center">
                📦 Installation
              </h2>
              <div className="space-y-4">
                <div>
                  <p className="text-sm text-gray-300 mb-2">Install the package:</p>
                  <div className="flex items-center justify-between bg-black/40 p-3 rounded border border-white/20">
                    <code className="text-green-400 text-sm">npm install @lumino/react</code>
                    <button
                      onClick={() => copyToClipboard('npm install @lumino/react')}
                      className="p-1 text-gray-400 hover:text-white transition-colors"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                      </svg>
                    </button>
                  </div>
                </div>
                <div>
                  <p className="text-sm text-gray-300 mb-2">Import and use:</p>
                  <div className="flex items-center justify-between bg-black/40 p-3 rounded border border-white/20">
                    <code className="text-blue-400 text-sm">import &#123; STXPayment &#125; from '@lumino/react';</code>
                    <button
                      onClick={() => copyToClipboard("import { STXPayment } from '@lumino/react';")}
                      className="p-1 text-gray-400 hover:text-white transition-colors"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                      </svg>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Side - Live Preview */}
          <div className="space-y-6">
            
            {/* Preview Header */}
            <div className="bg-white/10 backdrop-blur-md rounded-xl border border-white/20 p-6">
              <h2 className="text-2xl font-bold text-white mb-2 flex items-center">
                🚀 Live Preview
              </h2>
              <p className="text-gray-300 text-sm">
                This is how the component will look in your application. 
                Connect a testnet wallet to test the full payment flow.
              </p>
            </div>

            {/* Component Preview */}
            <div className="bg-white/10 backdrop-blur-md rounded-xl border border-white/20 p-6">
              <div className="bg-gradient-to-r from-purple-500/10 to-pink-500/10 rounded-lg p-8 border border-purple-500/20">
                <STXPayment
                  apiKey={apiKey}
                  amount={amount}
                  description={description}
                  onSuccess={(paymentId, transactionId) => {
                    console.log('✅ Payment successful!', { paymentId, transactionId });
                    alert(`🎉 Payment successful! Payment ID: ${paymentId}`);
                  }}
                  onError={(error) => {
                    console.error('❌ Payment failed:', error);
                    alert(`❌ Payment failed: ${error}`);
                  }}
                  onConnect={(address) => {
                    console.log('🔗 Wallet connected:', address);
                  }}
                />
              </div>
            </div>

            {/* Event Log */}
            <div className="bg-white/10 backdrop-blur-md rounded-xl border border-white/20 p-6">
              <h3 className="text-xl font-bold text-white mb-4 flex items-center">
                📋 Event Callbacks
              </h3>
              <div className="space-y-3 text-sm">
                <div className="flex items-start space-x-3">
                  <span className="bg-green-500/20 text-green-300 px-3 py-1 rounded-full text-xs font-mono border border-green-500/30">onSuccess</span>
                  <span className="text-gray-300">Called when payment completes successfully</span>
                </div>
                <div className="flex items-start space-x-3">
                  <span className="bg-red-500/20 text-red-300 px-3 py-1 rounded-full text-xs font-mono border border-red-500/30">onError</span>
                  <span className="text-gray-300">Called when payment fails or encounters an error</span>
                </div>
                <div className="flex items-start space-x-3">
                  <span className="bg-blue-500/20 text-blue-300 px-3 py-1 rounded-full text-xs font-mono border border-blue-500/30">onConnect</span>
                  <span className="text-gray-300">Called when user connects their wallet</span>
                </div>
              </div>
              <div className="mt-4 p-4 bg-gradient-to-r from-yellow-500/10 to-orange-500/10 rounded-lg border border-yellow-500/20">
                <p className="text-sm text-yellow-300">
                  💡 <strong>Tip:</strong> Open your browser's developer console to see the event logs when testing the component.
                </p>
              </div>
            </div>

            {/* Props Documentation */}
            <div className="bg-white/10 backdrop-blur-md rounded-xl border border-white/20 p-6">
              <h3 className="text-xl font-bold text-white mb-4 flex items-center">
                📖 Props Documentation
              </h3>
              <div className="space-y-4 text-sm">
                <div className="border-b border-white/10 pb-3">
                  <div className="flex items-center space-x-2 mb-2">
                    <code className="bg-purple-500/20 text-purple-300 px-2 py-1 rounded text-xs border border-purple-500/30">apiKey</code>
                    <span className="text-red-400 text-xs font-medium">required</span>
                  </div>
                  <p className="text-gray-300">Your Lumino API key (get from dashboard)</p>
                </div>
                <div className="border-b border-white/10 pb-3">
                  <div className="flex items-center space-x-2 mb-2">
                    <code className="bg-purple-500/20 text-purple-300 px-2 py-1 rounded text-xs border border-purple-500/30">amount</code>
                    <span className="text-red-400 text-xs font-medium">required</span>
                  </div>
                  <p className="text-gray-300">Payment amount in microSTX (1 STX = 1,000,000 microSTX)</p>
                </div>
                <div className="border-b border-white/10 pb-3">
                  <div className="flex items-center space-x-2 mb-2">
                    <code className="bg-purple-500/20 text-purple-300 px-2 py-1 rounded text-xs border border-purple-500/30">description</code>
                    <span className="text-red-400 text-xs font-medium">required</span>
                  </div>
                  <p className="text-gray-300">Description of what the payment is for</p>
                </div>
                <div className="border-b border-white/10 pb-3">
                  <div className="flex items-center space-x-2 mb-2">
                    <code className="bg-gray-500/20 text-gray-300 px-2 py-1 rounded text-xs border border-gray-500/30">onSuccess</code>
                    <span className="text-gray-500 text-xs">optional</span>
                  </div>
                  <p className="text-gray-300">Callback function called on successful payment</p>
                </div>
                <div className="border-b border-white/10 pb-3">
                  <div className="flex items-center space-x-2 mb-2">
                    <code className="bg-gray-500/20 text-gray-300 px-2 py-1 rounded text-xs border border-gray-500/30">onError</code>
                    <span className="text-gray-500 text-xs">optional</span>
                  </div>
                  <p className="text-gray-300">Callback function called on payment error</p>
                </div>
                <div>
                  <div className="flex items-center space-x-2 mb-2">
                    <code className="bg-gray-500/20 text-gray-300 px-2 py-1 rounded text-xs border border-gray-500/30">onConnect</code>
                    <span className="text-gray-500 text-xs">optional</span>
                  </div>
                  <p className="text-gray-300">Callback function called when wallet connects</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}