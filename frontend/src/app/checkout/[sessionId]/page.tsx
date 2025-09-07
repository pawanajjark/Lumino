'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import PaymentWidget from '@/app/components/PaymentWidget';
import Link from 'next/link';

interface CheckoutSession {
  id: string;
  amount: number;
  currency: string;
  description: string;
  status: 'open' | 'complete' | 'expired';
  expires_at: string;
  merchant_id: string;
  success_url?: string;
  cancel_url?: string;
  test_mode: boolean;
}

export default function CheckoutPage() {
  const params = useParams();
  const router = useRouter();
  const sessionId = params.sessionId as string;

  const [session, setSession] = useState<CheckoutSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>('');
  const [paymentComplete, setPaymentComplete] = useState(false);

  useEffect(() => {
    fetchSession();
  }, [sessionId]);

  const fetchSession = async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/checkout/sessions/${sessionId}`);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to load checkout session');
      }

      if (data.status === 'expired') {
        setError('This checkout session has expired. Please request a new payment link.');
        return;
      }

      if (data.status === 'complete') {
        setPaymentComplete(true);
        return;
      }

      setSession(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load checkout session');
    } finally {
      setLoading(false);
    }
  };

  const handlePaymentSuccess = (paymentId: string) => {
    console.log('Payment successful:', paymentId);
    setPaymentComplete(true);
    
    // Redirect to success URL if provided
    if (session?.success_url) {
      setTimeout(() => {
        window.location.href = session.success_url!;
      }, 3000);
    }
  };

  const handlePaymentError = (errorMessage: string) => {
    console.error('Payment error:', errorMessage);
    setError(`Payment failed: ${errorMessage}`);
  };

  const handleCancel = () => {
    if (session?.cancel_url) {
      window.location.href = session.cancel_url;
    } else {
      router.push('/');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-yellow-400 mx-auto"></div>
          <p className="mt-4 text-gray-300">Loading checkout session...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900 flex items-center justify-center">
        <div className="max-w-md mx-auto text-center bg-gray-800/50 p-8 rounded-lg border border-red-500/20 backdrop-blur-sm">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-white mb-4">Checkout Error</h1>
          <p className="text-gray-300 mb-6">{error}</p>
          <button
            onClick={() => router.push('/')}
            className="bg-blue-600 text-white px-6 py-3 rounded-md hover:bg-blue-700 font-medium"
          >
            Return Home
          </button>
        </div>
      </div>
    );
  }

  if (paymentComplete) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900 flex items-center justify-center">
        {/* Animated Background */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-green-500/10 rounded-full blur-3xl animate-pulse"></div>
          <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-yellow-400/5 rounded-full blur-3xl animate-pulse delay-1000"></div>
        </div>

        <div className="relative z-10 max-w-md mx-auto text-center bg-gray-800/50 p-8 rounded-lg border border-green-500/20 backdrop-blur-sm">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-white mb-4">Payment Successful!</h1>
          <p className="text-gray-300 mb-6">
            Your sBTC payment has been processed successfully. You will be redirected shortly.
          </p>
          {session?.test_mode && (
            <div className="bg-yellow-900/20 border border-yellow-500/30 rounded-md p-3 mb-4">
              <p className="text-yellow-400 text-sm">
                🧪 Test Mode - This was a test payment on Stacks Testnet
              </p>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-300">Session not found</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900">
      {/* Animated Background */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-yellow-500/5 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-yellow-400/5 rounded-full blur-3xl animate-pulse delay-1000"></div>
      </div>

      {/* Header */}
      <header className="relative z-10 bg-black/90 backdrop-blur-md border-b border-yellow-500/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <Link href="/" className="text-gray-300 hover:text-yellow-400 transition-colors">
              ← Back to Home
            </Link>
            <div className="text-center">
              <h1 className="text-xl font-bold text-white bg-gradient-to-r from-yellow-400 to-yellow-600 bg-clip-text text-transparent">
                Secure Checkout
              </h1>
              <p className="text-gray-400 text-sm">Powered by Lumino sBTC Gateway</p>
            </div>
            <button
              onClick={handleCancel}
              className="text-gray-400 hover:text-gray-300 transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      </header>

      <div className="relative z-10 max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Order Summary */}
          <div className="bg-gray-800/50 p-6 rounded-lg border border-gray-700/50 backdrop-blur-sm h-fit">
            <h2 className="text-lg font-semibold text-white mb-4">Order Summary</h2>
            
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-gray-400">Description:</span>
                <span className="text-white">{session.description}</span>
              </div>
              
              <div className="flex justify-between items-center">
                <span className="text-gray-400">Amount:</span>
                <span className="text-white font-semibold">
                  {(session.amount / 100000000).toFixed(8)} {session.currency}
                </span>
              </div>
              
              <div className="flex justify-between items-center">
                <span className="text-gray-400">Platform Fee:</span>
                <span className="text-white">
                  {(session.amount * 0.025 / 100000000).toFixed(8)} {session.currency}
                </span>
              </div>
              
              <div className="border-t border-gray-700 pt-3">
                <div className="flex justify-between items-center">
                  <span className="text-white font-semibold">Total:</span>
                  <span className="text-yellow-400 font-bold text-lg">
                    {((session.amount * 1.025) / 100000000).toFixed(8)} {session.currency}
                  </span>
                </div>
              </div>
            </div>

            {session.test_mode && (
              <div className="mt-4 bg-yellow-900/20 border border-yellow-500/30 rounded-md p-3">
                <p className="text-yellow-400 text-sm">
                  🧪 <strong>Test Mode:</strong> This is a test payment on Stacks Testnet. No real money will be charged.
                </p>
              </div>
            )}

            <div className="mt-4 text-xs text-gray-500">
              <p>Session ID: {session.id}</p>
              <p>Expires: {new Date(session.expires_at).toLocaleString()}</p>
            </div>
          </div>

          {/* Payment Widget */}
          <div className="space-y-6">
            <PaymentWidget
              amount={session.amount}
              description={session.description}
              merchantAddress={session.merchant_id} // This will be handled by the widget
              onSuccess={handlePaymentSuccess}
              onError={handlePaymentError}
            />

            <div className="text-center text-xs text-gray-500">
              <p>🔒 Payments secured by Stacks blockchain</p>
              <p>Your transaction is protected by Bitcoin&apos;s security</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
