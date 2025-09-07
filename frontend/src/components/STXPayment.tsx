'use client';

import React, { useState, useEffect } from 'react';
import { 
  fetchCallReadOnlyFunction,
  cvToValue,
  Cl
} from '@stacks/transactions';
import { connect, disconnect, request, getLocalStorage } from '@stacks/connect';
import { STACKS_TESTNET } from '@stacks/network';

// Use the working contract from your test
const CONTRACT_ADDRESS = 'STSK20J22GK8YK9Q2RE7S574HF6Y616AJ2N9CF6Z';
const CONTRACT_NAME = 'lumino-stx';
const network = STACKS_TESTNET;

export interface STXPaymentProps {
  apiKey: string;
  amount: number; // in microSTX (1 STX = 1,000,000 microSTX)
  description: string;
  onSuccess?: (paymentId: number, transactionId: string) => void;
  onError?: (error: string) => void;
  onConnect?: (address: string) => void;
  className?: string;
}

export default function STXPayment({
  apiKey,
  amount,
  description,
  onSuccess,
  onError,
  onConnect,
  className = ""
}: STXPaymentProps) {
  // Wallet state
  const [userAddress, setUserAddress] = useState('');
  const [isConnected, setIsConnected] = useState(false);
  const [stxBalance, setStxBalance] = useState('0');
  
  // Payment state
  const [merchantAddress, setMerchantAddress] = useState('');
  const [paymentIntentId, setPaymentIntentId] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [step, setStep] = useState<'connect' | 'pay' | 'processing' | 'success' | 'error'>('connect');

  useEffect(() => {
    checkWalletConnection();
    if (apiKey) {
      validateApiKey();
    }
  }, [apiKey]);

  // Validate API key and get merchant address
  const validateApiKey = async () => {
    try {
      const response = await fetch(`/api/auth?apiKey=${apiKey}`);
      const data = await response.json();
      
      if (data.success) {
        setMerchantAddress(data.walletAddress);
        console.log('✅ API key valid, merchant address:', data.walletAddress);
      } else {
        setError('Invalid API key');
        onError?.('Invalid API key');
      }
    } catch (error) {
      console.error('Error validating API key:', error);
      setError('Failed to validate API key');
      onError?.('Failed to validate API key');
    }
  };

  const checkWalletConnection = async () => {
    try {
      const localStorage = getLocalStorage();
      if (localStorage?.addresses?.stx?.[0]?.address) {
        const address = localStorage.addresses.stx[0].address;
        setIsConnected(true);
        setUserAddress(address);
        setStep('pay');
        onConnect?.(address);
        await checkBalance(address);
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
        setStep('pay');
        onConnect?.(address);
        await checkBalance(address);
      }
    } catch (error) {
      console.error('Failed to connect wallet:', error);
      setError('Failed to connect wallet');
      onError?.('Failed to connect wallet');
    } finally {
      setLoading(false);
    }
  };

  const checkBalance = async (address: string) => {
    try {
      const response = await fetch(
        `https://api.testnet.hiro.so/extended/v1/address/${address}/balances`,
        {
          headers: {
            'Accept': 'application/json'
          }
        }
      );
      const balanceData = await response.json();
      setStxBalance(balanceData.stx?.balance || '0');
    } catch (error) {
      console.error('Error fetching balance:', error);
    }
  };

  // Create payment intent (using your working logic)
  const createPaymentIntent = async (): Promise<number | null> => {
    if (!merchantAddress) {
      setError('Merchant address not found. Invalid API key.');
      return null;
    }

    try {
      const clientReference = `payment_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
      
      const contractArgs = [
        Cl.principal(merchantAddress),
        Cl.uint(amount),
        Cl.stringAscii('STX'),
        Cl.stringUtf8(description),
        Cl.stringUtf8(JSON.stringify({ 
          timestamp: Date.now(),
          apiKey: apiKey.substring(0, 8) + '...' // Don't log full API key
        })),
        Cl.stringAscii(clientReference)
      ];
      
      console.log('📡 Creating payment intent...');
      
      const response = await makeWalletContractCall('create-payment-intent', contractArgs);

      if (response.txid) {
        console.log('✅ Payment intent created, transaction:', response.txid);
        
        // Wait and get payment ID
        return new Promise((resolve) => {
          setTimeout(async () => {
            try {
              const nextIdResult = await fetchCallReadOnlyFunction({
                contractAddress: CONTRACT_ADDRESS,
                contractName: CONTRACT_NAME,
                functionName: 'get-next-payment-id',
                functionArgs: [],
                network,
                senderAddress: CONTRACT_ADDRESS
              });
              
              const parsedResult = cvToValue(nextIdResult);
              let nextId = typeof parsedResult === 'number' ? parsedResult : parsedResult?.value || 1;
              
              if (nextId > 1) {
                const ourPaymentId = nextId - 1;
                setPaymentIntentId(ourPaymentId);
                console.log('🆔 Payment intent ID:', ourPaymentId);
                resolve(ourPaymentId);
              } else {
                // Fallback ID
                const fallbackId = Date.now() % 10000;
                setPaymentIntentId(fallbackId);
                resolve(fallbackId);
              }
            } catch (error) {
              console.error('Error getting payment ID:', error);
              // Continue anyway with fallback ID
              const fallbackId = Date.now() % 10000;
              setPaymentIntentId(fallbackId);
              resolve(fallbackId);
            }
          }, 3000);
        });
      }
      return null;
    } catch (error) {
      console.error('❌ Error creating payment intent:', error);
      setError('Failed to create payment intent');
      onError?.('Failed to create payment intent');
      return null;
    }
  };

  // Process payment (using your working logic)
  const processPayment = async () => {
    setLoading(true);
    setStep('processing');
    setError('');

    try {
      let currentPaymentId = paymentIntentId;

      // If we don't have a payment intent ID, create one first
      if (!currentPaymentId) {
        console.log('🔄 No payment intent found, creating one first...');
        currentPaymentId = await createPaymentIntent();
        
        if (!currentPaymentId) {
          throw new Error('Failed to create payment intent');
        }
      }

      // Now process the payment with the intent ID
      const contractArgs = [
        Cl.uint(currentPaymentId),
        Cl.principal(userAddress)
      ];
      
      console.log('💳 Processing payment with intent ID:', currentPaymentId);
      
      const response = await makeWalletContractCall('process-payment', contractArgs);

      if (response.txid) {
        console.log('✅ Payment successful!', response.txid);
        setStep('success');
        onSuccess?.(currentPaymentId, response.txid);
        
        // Refresh balance
        await checkBalance(userAddress);
      }
    } catch (error) {
      console.error('❌ Payment failed:', error);
      setError('Payment failed. Please try again.');
      setStep('error');
      onError?.('Payment failed');
    } finally {
      setLoading(false);
    }
  };

  // Helper function to make contract calls with wallet
  const makeWalletContractCall = async (functionName: string, functionArgs: any[]) => {
    try {
      const response = await request('stx_callContract', {
        contract: `${CONTRACT_ADDRESS}.${CONTRACT_NAME}`,
        functionName: functionName,
        functionArgs: functionArgs,
        network: 'testnet',
        postConditionMode: 'allow',
        anchorMode: 'any'
      });
      return response;
    } catch (error) {
      console.error('Wallet contract call error:', error);
      throw error;
    }
  };

  const formatSTX = (microSTX: string | number) => {
    return (parseInt(microSTX.toString()) / 1000000).toFixed(6);
  };

  const calculateFee = (amount: number) => {
    return Math.floor(amount * 0.025); // 2.5% platform fee
  };

  // Reset component
  const reset = () => {
    setStep(isConnected ? 'pay' : 'connect');
    setPaymentIntentId(null);
    setError('');
    setLoading(false);
  };

  return (
    <div className={`max-w-md mx-auto bg-white rounded-lg shadow-lg border ${className}`}>
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-500 to-purple-600 text-white p-6 rounded-t-lg">
        <h3 className="text-lg font-semibold">Pay with STX</h3>
        <p className="text-blue-100 text-sm mt-1">Powered by Lumino</p>
      </div>

      <div className="p-6">
        {/* Amount Display */}
        <div className="text-center mb-6">
          <div className="text-3xl font-bold text-gray-900 mb-2">
            {formatSTX(amount)} STX
          </div>
          <p className="text-gray-600">{description}</p>
        </div>

        {/* Payment Details */}
        <div className="bg-gray-50 rounded-lg p-4 mb-6 text-sm">
          <div className="flex justify-between mb-2">
            <span className="text-gray-600">Amount:</span>
            <span>{formatSTX(amount)} STX</span>
          </div>
          <div className="flex justify-between mb-2">
            <span className="text-gray-600">Platform fee (2.5%):</span>
            <span>{formatSTX(calculateFee(amount))} STX</span>
          </div>
          <div className="flex justify-between font-semibold border-t pt-2">
            <span>Total:</span>
            <span>{formatSTX(amount)} STX</span>
          </div>
        </div>

        {/* Error Display */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-3 mb-4">
            <p className="text-red-700 text-sm">{error}</p>
          </div>
        )}

        {/* Step-based UI */}
        {step === 'connect' && (
          <button
            onClick={connectWallet}
            disabled={loading}
            className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg hover:bg-blue-700 font-medium disabled:opacity-50"
          >
            {loading ? 'Connecting...' : 'Connect Stacks Wallet'}
          </button>
        )}

        {step === 'pay' && (
          <div>
            {/* Wallet Info */}
            <div className="bg-green-50 border border-green-200 rounded-lg p-3 mb-4">
              <div className="flex items-center text-sm">
                <svg className="w-4 h-4 text-green-600 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                <div>
                  <p className="text-green-800 font-medium">Wallet Connected</p>
                  <p className="text-green-600 text-xs">{userAddress.slice(0, 8)}...{userAddress.slice(-6)}</p>
                  <p className="text-green-600 text-xs">Balance: {formatSTX(stxBalance)} STX</p>
                </div>
              </div>
            </div>

            {/* Insufficient Balance Warning */}
            {parseInt(stxBalance) < amount && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-3 mb-4">
                <p className="text-red-700 text-sm">
                  Insufficient balance. You need {formatSTX(amount)} STX but only have {formatSTX(stxBalance)} STX.
                </p>
              </div>
            )}

            <button
              onClick={processPayment}
              disabled={loading || parseInt(stxBalance) < amount}
              className="w-full bg-green-600 text-white py-3 px-4 rounded-lg hover:bg-green-700 font-medium disabled:opacity-50"
            >
              {loading ? 'Processing...' : `Pay ${formatSTX(amount)} STX`}
            </button>
          </div>
        )}

        {step === 'processing' && (
          <div className="text-center py-4">
            <div className="animate-spin w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full mx-auto mb-4"></div>
            <p className="text-gray-600">Processing your payment...</p>
            <p className="text-gray-500 text-sm mt-2">Please confirm in your wallet</p>
          </div>
        )}

        {step === 'success' && (
          <div className="text-center py-4">
            <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h4 className="text-lg font-semibold text-gray-900 mb-2">Payment Successful!</h4>
            <p className="text-gray-600 text-sm mb-4">Your payment has been processed successfully.</p>
            <button
              onClick={reset}
              className="text-blue-600 hover:text-blue-700 text-sm font-medium"
            >
              Make Another Payment
            </button>
          </div>
        )}

        {step === 'error' && (
          <div className="text-center py-4">
            <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </div>
            <h4 className="text-lg font-semibold text-gray-900 mb-2">Payment Failed</h4>
            <p className="text-gray-600 text-sm mb-4">{error}</p>
            <button
              onClick={reset}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 text-sm font-medium"
            >
              Try Again
            </button>
          </div>
        )}

        {/* Footer */}
        <div className="mt-4 text-center">
          <p className="text-xs text-gray-500">
            🔒 Secured by Stacks blockchain
          </p>
        </div>
      </div>
    </div>
  );
}
