'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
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
        // Auto-redirect to dashboard if already connected
    // router.push('/dashboard');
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
        // Redirect to dashboard immediately after connection
        router.push('/dashboard');
      }
    } catch (error) {
      console.error('Failed to connect wallet:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-white">
      {/* Navigation */}
      <nav className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
              <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl flex items-center justify-center">
                <span className="text-white font-bold text-lg">L</span>
                </div>
                <div>
                <h1 className="text-2xl font-bold text-gray-900">Lumino</h1>
                <span className="text-xs text-gray-500 -mt-1 block">STX Payment Gateway</span>
              </div>
            </div>
            <div className="flex space-x-6">
              <Link 
                href="/docs"
                className="text-gray-600 hover:text-gray-900 font-medium"
              >
                Docs
              </Link>
              <Link 
                href="/playground"
                className="text-gray-600 hover:text-gray-900 font-medium"
              >
                Playground
              </Link>
              <Link 
                href="/contract-test"
                className="text-gray-600 hover:text-gray-900 font-medium"
              >
                Test
              </Link>
              {isConnected && (
                <Link 
                  href="/dashboard"
                  className="text-gray-600 hover:text-gray-900 font-medium"
                >
                  Dashboard
                </Link>
              )}
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-20">

      {/* Hero Section */}
        <div className="text-center">
          <div className="mb-8">
            <div className="w-20 h-20 bg-gradient-to-br from-blue-500 to-purple-600 rounded-2xl flex items-center justify-center mx-auto mb-6">
              <span className="text-white font-bold text-3xl">L</span>
            </div>
            <h1 className="text-5xl font-bold text-gray-900 mb-4">
              Accept STX Payments
          </h1>
            <p className="text-xl text-gray-600 mb-8 max-w-2xl mx-auto">
              The simplest way to integrate Stacks payments into your application. 
              Like Stripe, but for STX.
            </p>
          </div>

          <button
            onClick={connectWallet}
            disabled={loading}
            className="bg-gradient-to-r from-blue-500 to-purple-600 text-white px-8 py-4 rounded-xl hover:from-blue-600 hover:to-purple-700 transition-all duration-300 text-lg font-semibold shadow-lg disabled:opacity-50 mb-12"
          >
            {loading ? (
              <div className="flex items-center space-x-2">
                <div className="animate-spin w-5 h-5 border-2 border-white border-t-transparent rounded-full"></div>
                <span>Connecting...</span>
              </div>
            ) : (
              'Connect Wallet to Get Started'
            )}
          </button>
        </div>

        {/* Features Section */}
        <>
          {/* Features Grid */}
            <div className="mt-20">
              <h2 className="text-3xl font-bold text-gray-900 text-center mb-12">
                Everything you need to accept STX payments
              </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                <div className="text-center p-6">
                  <div className="w-16 h-16 bg-blue-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                    <svg className="w-8 h-8 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
                  </div>
                  <h3 className="text-xl font-semibold text-gray-900 mb-3">Lightning Fast Setup</h3>
                  <p className="text-gray-600">Integrate STX payments in under 5 minutes with our simple API. No blockchain knowledge required.</p>
                </div>
                
                <div className="text-center p-6">
                  <div className="w-16 h-16 bg-green-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                    <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
                  </div>
                  <h3 className="text-xl font-semibold text-gray-900 mb-3">Secure & Reliable</h3>
                  <p className="text-gray-600">Built on Stacks blockchain with enterprise-grade security. Your transactions are safe and verifiable.</p>
                </div>
                
                <div className="text-center p-6">
                  <div className="w-16 h-16 bg-purple-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                    <svg className="w-8 h-8 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
              </svg>
                  </div>
                  <h3 className="text-xl font-semibold text-gray-900 mb-3">Developer First</h3>
                  <p className="text-gray-600">Clean APIs, comprehensive docs, and excellent developer experience. Build exactly what you need.</p>
                </div>
              </div>
        </div>

            {/* Integration Examples */}
          <div className="mt-20">
              <h2 className="text-3xl font-bold text-gray-900 text-center mb-12">
            Simple Integration
          </h2>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="bg-gray-50 rounded-2xl p-8">
                  <h3 className="text-xl font-semibold text-gray-900 mb-4">Create Payment Intent</h3>
                  <p className="text-gray-600 mb-6">Start accepting payments with a simple API call</p>
                  <div className="bg-white rounded-lg p-4 border">
                    <pre className="text-sm text-gray-800 overflow-x-auto">
{`POST /api/payments
{
  "amount": 5000000,
  "description": "Premium Plan",
  "merchantAddress": "ST1...",
  "clientReference": "order_123"
}`}
                </pre>
              </div>
                </div>

                <div className="bg-gray-50 rounded-2xl p-8">
                  <h3 className="text-xl font-semibold text-gray-900 mb-4">Embed Payment Widget</h3>
                  <p className="text-gray-600 mb-6">Drop-in React component for instant payments</p>
                  <div className="bg-white rounded-lg p-4 border">
                    <pre className="text-sm text-gray-800 overflow-x-auto">
{`<PaymentWidget
  amount={5000000}
  description="Premium Plan"
  merchantAddress="ST1..."
  onSuccess={handleSuccess}
/>`}
                </pre>
              </div>
                </div>
          </div>
        </div>

            {/* Stats Section */}
            <div className="mt-20 bg-gradient-to-r from-blue-50 to-purple-50 rounded-3xl p-12">
              <h2 className="text-3xl font-bold text-gray-900 text-center mb-12">
                Why Choose Lumino?
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-center">
                <div>
                  <div className="text-4xl font-bold text-blue-600 mb-2">2.5%</div>
                  <div className="text-gray-600 font-medium">Transaction Fee</div>
                  <div className="text-sm text-gray-500 mt-1">Industry leading low fees</div>
                </div>
            <div>
                  <div className="text-4xl font-bold text-purple-600 mb-2">&lt;5min</div>
                  <div className="text-gray-600 font-medium">Setup Time</div>
                  <div className="text-sm text-gray-500 mt-1">From signup to first payment</div>
            </div>
            <div>
                  <div className="text-4xl font-bold text-green-600 mb-2">100%</div>
                  <div className="text-gray-600 font-medium">Uptime</div>
                  <div className="text-sm text-gray-500 mt-1">Built on Stacks blockchain</div>
                </div>
              </div>
            </div>

            {/* Additional Features */}
            <div className="mt-20">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                <div>
                  <h3 className="text-2xl font-bold text-gray-900 mb-6">Built for Developers</h3>
                  <div className="space-y-4">
                    <div className="flex items-start space-x-3">
                      <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center mt-0.5">
                        <svg className="w-3 h-3 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                        </svg>
                      </div>
                      <div>
                        <h4 className="font-semibold text-gray-900">RESTful API</h4>
                        <p className="text-gray-600 text-sm">Clean, predictable API design</p>
                      </div>
                    </div>
                    <div className="flex items-start space-x-3">
                      <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center mt-0.5">
                        <svg className="w-3 h-3 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                        </svg>
                      </div>
                      <div>
                        <h4 className="font-semibold text-gray-900">React Components</h4>
                        <p className="text-gray-600 text-sm">Pre-built UI components</p>
                      </div>
                    </div>
                    <div className="flex items-start space-x-3">
                      <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center mt-0.5">
                        <svg className="w-3 h-3 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                        </svg>
                      </div>
                      <div>
                        <h4 className="font-semibold text-gray-900">Comprehensive Docs</h4>
                        <p className="text-gray-600 text-sm">Detailed guides and examples</p>
                      </div>
                    </div>
                  </div>
                </div>

                <div>
                  <h3 className="text-2xl font-bold text-gray-900 mb-6">Trusted by Merchants</h3>
                  <div className="space-y-4">
                    <div className="flex items-start space-x-3">
                      <div className="w-6 h-6 bg-green-100 rounded-full flex items-center justify-center mt-0.5">
                        <svg className="w-3 h-3 text-green-600" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                        </svg>
                      </div>
                      <div>
                        <h4 className="font-semibold text-gray-900">Real-time Dashboard</h4>
                        <p className="text-gray-600 text-sm">Monitor payments and analytics</p>
                      </div>
                    </div>
                    <div className="flex items-start space-x-3">
                      <div className="w-6 h-6 bg-green-100 rounded-full flex items-center justify-center mt-0.5">
                        <svg className="w-3 h-3 text-green-600" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                        </svg>
                      </div>
                      <div>
                        <h4 className="font-semibold text-gray-900">Instant Settlements</h4>
                        <p className="text-gray-600 text-sm">Get paid immediately</p>
                      </div>
                    </div>
                    <div className="flex items-start space-x-3">
                      <div className="w-6 h-6 bg-green-100 rounded-full flex items-center justify-center mt-0.5">
                        <svg className="w-3 h-3 text-green-600" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                        </svg>
            </div>
            <div>
                        <h4 className="font-semibold text-gray-900">24/7 Support</h4>
                        <p className="text-gray-600 text-sm">Always here to help</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </>
      </div>
    </div>
  );
}
