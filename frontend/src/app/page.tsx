'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { connect, disconnect, getLocalStorage } from '@stacks/connect';

export default function Home() {
  const [isConnected, setIsConnected] = useState(false);
  const [userAddress, setUserAddress] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  useEffect(() => {
    checkWalletConnection();
  }, []);

  const checkWalletConnection = async () => {
    try {
      const localStorage = getLocalStorage();
      if (localStorage?.addresses?.stx?.[0]?.address) {
        const address = localStorage.addresses.stx[0].address;
        setIsConnected(true);
        setUserAddress(address);
      }
    } catch (error) {
      console.error('Error checking wallet connection:', error);
    }
  };

  const connectWallet = async () => {
    try {
      setLoading(true);
      
      const response = await connect({
        forceWalletSelect: true
      });
      
      if (response?.addresses?.stx?.[0]?.address) {
        const address = response.addresses.stx[0].address;
        setIsConnected(true);
        setUserAddress(address);
        router.push('/dashboard');
      }
    } catch (error) {
      console.error('Failed to connect wallet:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      {/* Animated Background */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl animate-pulse delay-1000"></div>
        <div className="absolute top-3/4 left-1/2 w-64 h-64 bg-pink-500/10 rounded-full blur-3xl animate-pulse delay-2000"></div>
      </div>

      {/* Navigation */}
      <nav className="relative z-10 bg-black/20 backdrop-blur-md border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center space-x-3">
              <Image 
                src="/logo.png" 
                alt="Lumino Logo" 
                width={48} 
                height={48} 
                className="rounded-xl"
              />
              <div>
                <h1 className="text-2xl font-bold bg-gradient-to-r from-white to-purple-200 bg-clip-text text-transparent">
                  Lumino
                </h1>
                <span className="text-xs text-purple-300 -mt-1 block">STX Payment Gateway</span>
              </div>
            </div>
            <div className="flex space-x-6">
              <Link 
                href="/docs"
                className="text-gray-300 hover:text-white font-medium transition-colors"
              >
                Docs
              </Link>
              <Link 
                href="/playground"
                className="text-gray-300 hover:text-white font-medium transition-colors"
              >
                Playground
              </Link>
              <Link 
                href="/contract-test"
                className="text-gray-300 hover:text-white font-medium transition-colors"
              >
                Test
              </Link>
              {isConnected && (
                <Link 
                  href="/dashboard"
                  className="bg-gradient-to-r from-purple-500 to-pink-500 text-white px-4 py-2 rounded-lg font-medium hover:from-purple-600 hover:to-pink-600 transition-all"
                >
                  Dashboard
                </Link>
              )}
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="text-center">
          <div className="mb-8">
            <div className="flex justify-center mb-8">
              <Image 
                src="/logo.png" 
                alt="Lumino Logo" 
                width={120} 
                height={120} 
                className="rounded-3xl shadow-2xl"
              />
            </div>
            <h1 className="text-6xl md:text-7xl font-bold bg-gradient-to-r from-white via-purple-200 to-pink-200 bg-clip-text text-transparent mb-6">
              Accept STX Payments
            </h1>
            <p className="text-xl md:text-2xl text-gray-300 mb-12 max-w-3xl mx-auto leading-relaxed">
              The most elegant way to integrate Stacks payments into your application. 
              <span className="text-purple-300 font-semibold">Like Stripe, but for STX.</span>
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-4 justify-center mb-16">
            <button
              onClick={connectWallet}
              disabled={loading}
              className="bg-gradient-to-r from-purple-500 to-pink-500 text-white px-8 py-4 rounded-xl hover:from-purple-600 hover:to-pink-600 transition-all duration-300 text-lg font-semibold shadow-2xl disabled:opacity-50 transform hover:scale-105"
            >
              {loading ? (
                <div className="flex items-center space-x-2">
                  <div className="animate-spin w-5 h-5 border-2 border-white border-t-transparent rounded-full"></div>
                  <span>Connecting...</span>
                </div>
              ) : (
                '🚀 Connect Wallet to Get Started'
              )}
            </button>
            <Link
              href="/contract-test"
              className="bg-white/10 backdrop-blur-md text-white px-8 py-4 rounded-xl hover:bg-white/20 transition-all duration-300 text-lg font-semibold border border-white/20"
            >
              💡 Try Live Demo
            </Link>
          </div>

          {/* Demo Widget Preview */}
          <div className="max-w-4xl mx-auto mb-20">
            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-8 border border-white/20">
              <h3 className="text-2xl font-bold text-white mb-6">Live Payment Widget Demo</h3>
              <div className="bg-black/40 rounded-xl p-6 border border-purple-500/30">
                <div className="text-left">
                  <pre className="text-sm text-purple-300 overflow-x-auto">
{`<PaymentWidget
  amount={50000000}  // 0.5 STX (500 tokens)
  description="Premium Plan Subscription"
  merchantAddress="ST1..."
  apiKey="your-api-key-here"
  onSuccess={(paymentId) => {
    console.log('Payment successful:', paymentId);
  }}
/>`}
                  </pre>
                </div>
              </div>
              <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-green-500/20 border border-green-500/30 rounded-lg p-4">
                  <div className="text-green-300 font-semibold">💰 Amount</div>
                  <div className="text-white">0.5 STX (500 tokens)</div>
                </div>
                <div className="bg-blue-500/20 border border-blue-500/30 rounded-lg p-4">
                  <div className="text-blue-300 font-semibold">📝 Description</div>
                  <div className="text-white">Auto-filled</div>
                </div>
                <div className="bg-purple-500/20 border border-purple-500/30 rounded-lg p-4">
                  <div className="text-purple-300 font-semibold">🔑 API Key</div>
                  <div className="text-white">Auto-generated</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Features Section */}
        <div className="mt-32">
          <h2 className="text-4xl md:text-5xl font-bold text-center bg-gradient-to-r from-white to-purple-200 bg-clip-text text-transparent mb-16">
            Everything you need to accept STX payments
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-8 border border-white/20 hover:bg-white/15 transition-all duration-300 transform hover:scale-105">
              <div className="w-16 h-16 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-2xl flex items-center justify-center mx-auto mb-6">
                <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
              </div>
              <h3 className="text-2xl font-bold text-white mb-4 text-center">⚡ Lightning Fast Setup</h3>
              <p className="text-gray-300 text-center leading-relaxed">Integrate STX payments in under 5 minutes with our simple widget. No blockchain knowledge required.</p>
            </div>
            
            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-8 border border-white/20 hover:bg-white/15 transition-all duration-300 transform hover:scale-105">
              <div className="w-16 h-16 bg-gradient-to-r from-green-500 to-emerald-500 rounded-2xl flex items-center justify-center mx-auto mb-6">
                <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h3 className="text-2xl font-bold text-white mb-4 text-center">🔒 Secure & Reliable</h3>
              <p className="text-gray-300 text-center leading-relaxed">Built on Stacks blockchain with enterprise-grade security. Your transactions are safe and verifiable.</p>
            </div>
            
            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-8 border border-white/20 hover:bg-white/15 transition-all duration-300 transform hover:scale-105">
              <div className="w-16 h-16 bg-gradient-to-r from-purple-500 to-pink-500 rounded-2xl flex items-center justify-center mx-auto mb-6">
                <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
                </svg>
              </div>
              <h3 className="text-2xl font-bold text-white mb-4 text-center">👨‍💻 Developer First</h3>
              <p className="text-gray-300 text-center leading-relaxed">Clean APIs, comprehensive docs, and excellent developer experience. Build exactly what you need.</p>
            </div>
          </div>
        </div>

        {/* Stats Section */}
        <div className="mt-32 bg-gradient-to-r from-purple-500/20 to-pink-500/20 backdrop-blur-md rounded-3xl p-12 border border-white/20">
          <h2 className="text-4xl font-bold text-center text-white mb-16">
            Why Choose Lumino?
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-center">
            <div className="bg-white/10 rounded-2xl p-8 border border-white/20">
              <div className="text-5xl font-bold bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent mb-4">2.5%</div>
              <div className="text-white font-semibold text-xl mb-2">Transaction Fee</div>
              <div className="text-gray-300">Industry leading low fees</div>
            </div>
            <div className="bg-white/10 rounded-2xl p-8 border border-white/20">
              <div className="text-5xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent mb-4">&lt;5min</div>
              <div className="text-white font-semibold text-xl mb-2">Setup Time</div>
              <div className="text-gray-300">From signup to first payment</div>
            </div>
            <div className="bg-white/10 rounded-2xl p-8 border border-white/20">
              <div className="text-5xl font-bold bg-gradient-to-r from-green-400 to-emerald-400 bg-clip-text text-transparent mb-4">100%</div>
              <div className="text-white font-semibold text-xl mb-2">Uptime</div>
              <div className="text-gray-300">Built on Stacks blockchain</div>
            </div>
          </div>
        </div>

        {/* Feature Comparison */}
        <div className="mt-32">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16">
            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-8 border border-white/20">
              <h3 className="text-3xl font-bold text-white mb-8">🛠️ Built for Developers</h3>
              <div className="space-y-6">
                <div className="flex items-start space-x-4">
                  <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-full flex items-center justify-center mt-1">
                    <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <div>
                    <h4 className="font-bold text-white text-lg">Simple Widget Integration</h4>
                    <p className="text-gray-300">Drop-in React component with auto-filled values</p>
                  </div>
                </div>
                <div className="flex items-start space-x-4">
                  <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-full flex items-center justify-center mt-1">
                    <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <div>
                    <h4 className="font-bold text-white text-lg">Auto-Generated API Keys</h4>
                    <p className="text-gray-300">Secure keys generated per wallet connection</p>
                  </div>
                </div>
                <div className="flex items-start space-x-4">
                  <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-full flex items-center justify-center mt-1">
                    <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <div>
                    <h4 className="font-bold text-white text-lg">Comprehensive Dashboard</h4>
                    <p className="text-gray-300">Real-time analytics and payment tracking</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-8 border border-white/20">
              <h3 className="text-3xl font-bold text-white mb-8">🏪 Trusted by Merchants</h3>
              <div className="space-y-6">
                <div className="flex items-start space-x-4">
                  <div className="w-8 h-8 bg-gradient-to-r from-green-500 to-emerald-500 rounded-full flex items-center justify-center mt-1">
                    <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <div>
                    <h4 className="font-bold text-white text-lg">Real-time Payment Tracking</h4>
                    <p className="text-gray-300">Monitor all transactions with live updates</p>
                  </div>
                </div>
                <div className="flex items-start space-x-4">
                  <div className="w-8 h-8 bg-gradient-to-r from-green-500 to-emerald-500 rounded-full flex items-center justify-center mt-1">
                    <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <div>
                    <h4 className="font-bold text-white text-lg">Instant Settlements</h4>
                    <p className="text-gray-300">Receive payments directly to your wallet</p>
                  </div>
                </div>
                <div className="flex items-start space-x-4">
                  <div className="w-8 h-8 bg-gradient-to-r from-green-500 to-emerald-500 rounded-full flex items-center justify-center mt-1">
                    <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <div>
                    <h4 className="font-bold text-white text-lg">Blockchain Transparency</h4>
                    <p className="text-gray-300">All transactions verifiable on-chain</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* CTA Section */}
        <div className="mt-32 text-center">
          <div className="bg-gradient-to-r from-purple-500/20 to-pink-500/20 backdrop-blur-md rounded-3xl p-16 border border-white/20">
            <h2 className="text-4xl md:text-5xl font-bold bg-gradient-to-r from-white to-purple-200 bg-clip-text text-transparent mb-6">
              Ready to start accepting STX payments?
            </h2>
            <p className="text-xl text-gray-300 mb-12 max-w-2xl mx-auto">
              Join the future of payments with Lumino. Get started in minutes, not hours.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <button
                onClick={connectWallet}
                disabled={loading}
                className="bg-gradient-to-r from-purple-500 to-pink-500 text-white px-10 py-5 rounded-xl hover:from-purple-600 hover:to-pink-600 transition-all duration-300 text-xl font-bold shadow-2xl disabled:opacity-50 transform hover:scale-105"
              >
                🚀 Get Started Now
              </button>
              <Link
                href="/docs"
                className="bg-white/10 backdrop-blur-md text-white px-10 py-5 rounded-xl hover:bg-white/20 transition-all duration-300 text-xl font-bold border border-white/20"
              >
                📚 View Documentation
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="relative z-10 bg-black/20 backdrop-blur-md border-t border-white/10 mt-32">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="flex flex-col md:flex-row justify-between items-center">
            <div className="flex items-center space-x-3 mb-4 md:mb-0">
              <Image 
                src="/logo.png" 
                alt="Lumino Logo" 
                width={40} 
                height={40} 
                className="rounded-lg"
              />
              <div>
                <div className="text-white font-bold text-lg">Lumino</div>
                <div className="text-gray-400 text-sm">STX Payment Gateway</div>
              </div>
            </div>
            <div className="text-gray-400 text-sm">
              © 2024 Lumino. Built on Stacks blockchain.
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}