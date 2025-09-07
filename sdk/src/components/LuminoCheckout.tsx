import React, { useState, useEffect } from 'react';
import { 
  callReadOnlyFunction,
  cvToValue,
  Cl
} from '@stacks/transactions';
import { showConnect, disconnect, openContractCall } from '@stacks/connect';
import { StacksTestnet } from '@stacks/network';
import type { STXPaymentProps, PaymentResult } from '../types';

// Contract configuration
const CONTRACT_ADDRESS = 'STSK20J22GK8YK9Q2RE7S574HF6Y616AJ2N9CF6Z';
const CONTRACT_NAME = 'lumino-stx';
const network = new StacksTestnet();

export const STXPayment: React.FC<STXPaymentProps> = ({
  apiKey,
  amount,
  description = 'STX Payment',
  onSuccess,
  onError,
  onConnect,
  className = '',
  children
}) => {
  const [isConnected, setIsConnected] = useState(false);
  const [userAddress, setUserAddress] = useState('');
  const [merchantAddress, setMerchantAddress] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [step, setStep] = useState<'connect' | 'processing' | 'success'>('connect');
  const [paymentIntentId, setPaymentIntentId] = useState<number | null>(null);

  // Validate API key and get merchant address
  useEffect(() => {
    if (apiKey) {
      validateApiKey();
    }
  }, [apiKey]);

  // Check wallet connection on mount
  useEffect(() => {
    checkWalletConnection();
  }, []);

  const validateApiKey = async () => {
    try {
      const response = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ apiKey }),
      });
      
      const data = await response.json();
      if (data.success && data.walletAddress) {
        setMerchantAddress(data.walletAddress);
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
      // For v6.x, we'll check if there's a stored connection
      // This is a simplified check - in production you'd want more robust state management
      const storedAddress = localStorage.getItem('stacks-wallet-address');
      if (storedAddress) {
        setIsConnected(true);
        setUserAddress(storedAddress);
        onConnect?.(storedAddress);
      }
    } catch (error) {
      console.log('No wallet connected');
    }
  };

  const connectWallet = async () => {
    try {
      setLoading(true);
      setError('');
      
      showConnect({
        appDetails: {
          name: 'Lumino STX Payment',
          icon: 'https://lumino-gateway.vercel.app/favicon.ico'
        },
        onFinish: (data: any) => {
          if (data?.userSession?.loadUserData()?.profile?.stxAddress?.testnet) {
            const address = data.userSession.loadUserData().profile.stxAddress.testnet;
            setIsConnected(true);
            setUserAddress(address);
            localStorage.setItem('stacks-wallet-address', address);
            onConnect?.(address);
          }
        },
        onCancel: () => {
          setError('Wallet connection cancelled');
        }
      });
    } catch (error) {
      console.error('Error connecting wallet:', error);
      setError('Failed to connect wallet');
      onError?.('Failed to connect wallet');
    } finally {
      setLoading(false);
    }
  };

  const createPaymentIntent = async (): Promise<number | null> => {
    if (!merchantAddress) {
      setError('Merchant address not found. Invalid API key.');
      return null;
    }

    return new Promise((resolve, reject) => {
      try {
        const contractArgs = [
          Cl.principal(merchantAddress),
          Cl.uint(amount),
          Cl.stringAscii('STX'),
          Cl.stringUtf8(description),
          Cl.stringUtf8('{}')
        ];

        openContractCall({
          contractAddress: CONTRACT_ADDRESS,
          contractName: CONTRACT_NAME,
          functionName: 'create-payment-intent',
          functionArgs: contractArgs,
          network,
          postConditions: [],
          onFinish: (data: any) => {
            if (data?.txId) {
              console.log('✅ Payment intent created:', data.txId);
              
              // Wait and get payment ID
              setTimeout(async () => {
                try {
                  const nextIdResult = await callReadOnlyFunction({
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
                    const fallbackId = Date.now() % 10000;
                    setPaymentIntentId(fallbackId);
                    resolve(fallbackId);
                  }
                } catch (error) {
                  console.error('Error getting payment ID:', error);
                  const fallbackId = Date.now() % 10000;
                  setPaymentIntentId(fallbackId);
                  resolve(fallbackId);
                }
              }, 3000);
            } else {
              reject(new Error('No transaction ID returned'));
            }
          },
          onCancel: () => {
            reject(new Error('Transaction cancelled'));
          }
        });
      } catch (error) {
        console.error('❌ Error creating payment intent:', error);
        setError('Failed to create payment intent');
        onError?.('Failed to create payment intent');
        reject(error);
      }
    });
  };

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
      
      openContractCall({
        contractAddress: CONTRACT_ADDRESS,
        contractName: CONTRACT_NAME,
        functionName: 'process-payment',
        functionArgs: contractArgs,
        network,
        postConditions: [],
        onFinish: (data: any) => {
          if (data?.txId) {
            console.log('✅ Payment successful!', data.txId);
            setStep('success');
            onSuccess?.(currentPaymentId, data.txId);
          }
        },
        onCancel: () => {
          setError('Payment cancelled by user');
          setStep('connect');
        }
      });
    } catch (error) {
      console.error('❌ Payment failed:', error);
      setError('Payment failed. Please try again.');
      setStep('connect');
      onError?.('Payment failed');
    } finally {
      setLoading(false);
    }
  };

  const formatSTX = (microSTX: number) => {
    return (microSTX / 1000000).toFixed(6);
  };

  if (children) {
    // Custom render function
    return (
      <div onClick={isConnected ? processPayment : connectWallet} className={className}>
        {children}
      </div>
    );
  }

  // Default component rendering
  return (
    <div className={`stx-payment ${className}`} style={{ maxWidth: '400px', margin: '0 auto' }}>
      {error && (
        <div style={{ 
          color: '#ef4444', 
          marginBottom: '1rem', 
          padding: '0.75rem',
          border: '1px solid #ef4444',
          borderRadius: '8px',
          backgroundColor: '#fef2f2',
          fontSize: '14px'
        }}>
          ⚠️ {error}
        </div>
      )}

      <div style={{
        border: '1px solid #e5e7eb',
        borderRadius: '12px',
        padding: '1.5rem',
        backgroundColor: 'white',
        boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)'
      }}>
        <div style={{ marginBottom: '1rem' }}>
          <h3 style={{ margin: '0 0 0.5rem 0', fontSize: '18px', fontWeight: '600' }}>
            Pay with STX
          </h3>
          <p style={{ margin: '0', color: '#6b7280', fontSize: '14px' }}>
            {description}
          </p>
        </div>

        <div style={{ 
          marginBottom: '1.5rem', 
          padding: '1rem',
          backgroundColor: '#f9fafb',
          borderRadius: '8px',
          border: '1px solid #e5e7eb'
        }}>
          <div style={{ fontSize: '24px', fontWeight: '700', color: '#111827' }}>
            {formatSTX(amount)} STX
          </div>
          <div style={{ fontSize: '12px', color: '#6b7280', marginTop: '4px' }}>
            ≈ ${(parseFloat(formatSTX(amount)) * 2.5).toFixed(2)} USD
          </div>
        </div>

        {!isConnected ? (
          <button
            onClick={connectWallet}
            disabled={loading}
            style={{
              width: '100%',
              padding: '12px 24px',
              backgroundColor: loading ? '#9ca3af' : '#3b82f6',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              fontSize: '16px',
              fontWeight: '600',
              cursor: loading ? 'not-allowed' : 'pointer',
              transition: 'all 0.2s'
            }}
          >
            {loading ? '🔄 Connecting...' : '🔗 Connect Wallet'}
          </button>
        ) : step === 'processing' ? (
          <div style={{ textAlign: 'center', padding: '2rem 0' }}>
            <div style={{ fontSize: '48px', marginBottom: '1rem' }}>⏳</div>
            <div style={{ fontSize: '16px', fontWeight: '600', marginBottom: '0.5rem' }}>
              Processing Payment...
            </div>
            <div style={{ fontSize: '14px', color: '#6b7280' }}>
              Please confirm the transaction in your wallet
            </div>
          </div>
        ) : step === 'success' ? (
          <div style={{ textAlign: 'center', padding: '2rem 0' }}>
            <div style={{ fontSize: '48px', marginBottom: '1rem' }}>✅</div>
            <div style={{ fontSize: '16px', fontWeight: '600', marginBottom: '0.5rem', color: '#059669' }}>
              Payment Successful!
            </div>
            <div style={{ fontSize: '14px', color: '#6b7280' }}>
              Transaction confirmed on Stacks blockchain
            </div>
          </div>
        ) : (
          <button
            onClick={processPayment}
            disabled={loading || !merchantAddress}
            style={{
              width: '100%',
              padding: '12px 24px',
              backgroundColor: loading || !merchantAddress ? '#9ca3af' : '#059669',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              fontSize: '16px',
              fontWeight: '600',
              cursor: loading || !merchantAddress ? 'not-allowed' : 'pointer',
              transition: 'all 0.2s'
            }}
          >
            {loading ? '🔄 Processing...' : `💰 Pay ${formatSTX(amount)} STX`}
          </button>
        )}

        {isConnected && (
          <div style={{ 
            marginTop: '1rem', 
            fontSize: '12px', 
            color: '#6b7280',
            textAlign: 'center'
          }}>
            Connected: {userAddress.slice(0, 8)}...{userAddress.slice(-4)}
          </div>
        )}
      </div>

      <div style={{ 
        textAlign: 'center', 
        marginTop: '1rem', 
        fontSize: '12px', 
        color: '#9ca3af' 
      }}>
        🔒 Secured by Stacks blockchain • Powered by Lumino
      </div>
    </div>
  );
};
