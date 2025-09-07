'use client';
import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { 
  uintCV, 
  stringAsciiCV, 
  stringUtf8CV, 
  principalCV,
  fetchCallReadOnlyFunction,
  cvToValue,
  makeContractCall,
  broadcastTransaction,
  PostConditionMode,
  AnchorMode,
  Cl
} from '@stacks/transactions';
import { STACKS_TESTNET } from '@stacks/network';
import { connect, disconnect, request, getLocalStorage } from '@stacks/connect';

const CONTRACT_ADDRESS = 'STSK20J22GK8YK9Q2RE7S574HF6Y616AJ2N9CF6Z';
const CONTRACT_NAME = 'lumino-stx';
const network = STACKS_TESTNET;

// Mock merchant configuration
const MERCHANT_CONFIG = {
  name: "Lumino Digital Store",
  logo: "🛍️",
  description: "Premium digital products and services",
  supportEmail: "support@lumino.store"
};

export default function ContractTestPage() {
  // Wallet state
  const [userAddress, setUserAddress] = useState('');
  const [isConnected, setIsConnected] = useState(false);
  const [stxBalance, setStxBalance] = useState('0');
  
  // Checkout state
  const [step, setStep] = useState('product'); // product, checkout, processing, success, error
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [paymentIntentId, setPaymentIntentId] = useState(null);
  const [transactionId, setTransactionId] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Payment intents tracking
  const [allPaymentIntents, setAllPaymentIntents] = useState([]);
  const [loadingIntents, setLoadingIntents] = useState(false);

  // Merchant configuration
  const [merchantAddress, setMerchantAddress] = useState('ST3T5EYGK18FP88DQJ5KDWWPKMMBX6Q8WWKR5CBXP');

  // Sample products (like a real e-commerce store)
  const products = [
    {
      id: 1,
      name: "Premium Digital Course",
      description: "Complete blockchain development masterclass with STX payments",
      price: 50000000, // 50 STX (500 tokens)
      image: "📚",
      features: ["Lifetime access", "Certificate included", "Community access"]
    },
    {
      id: 2,
      name: "NFT Collection Access",
      description: "Exclusive access to premium NFT drops and early minting",
      price: 20000000, // 20 STX (200 tokens)
      image: "🎨",
      features: ["Early access", "Exclusive drops", "Community perks"]
    },
    {
      id: 3,
      name: "Premium Software License",
      description: "Professional development tools suite for blockchain developers",
      price: 100000000, // 100 STX (1000 tokens)
      image: "💻",
      features: ["Full feature access", "Priority support", "Regular updates"]
    }
  ];

  useEffect(() => {
    checkWalletConnection();
    loadAllPaymentIntents();
  }, []);

  const checkWalletConnection = async () => {
    try {
      const localStorage = getLocalStorage();
      if (localStorage?.addresses?.stx?.[0]?.address) {
        const address = localStorage.addresses.stx[0].address;
        setIsConnected(true);
        setUserAddress(address);
        await checkBalance(address);
      }
    } catch (error) {
      console.error('Error checking wallet connection:', error);
    }
  };

  const connectWallet = async () => {
    try {
      const response = await connect({
        forceWalletSelect: true
      });
      
      if (response?.addresses?.stx?.[0]?.address) {
        const address = response.addresses.stx[0].address;
        setIsConnected(true);
        setUserAddress(address);
        await checkBalance(address);
      }
    } catch (error) {
      console.error('Failed to connect wallet:', error);
      setError('Failed to connect wallet');
    }
  };

  const checkBalance = async (address) => {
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

  const formatSTX = (microSTX) => {
    return (parseInt(microSTX) / 1000000).toFixed(6);
  };

  const formatTokens = (microSTX) => {
    return (parseInt(microSTX) / 100000).toFixed(0);
  };

  const loadAllPaymentIntents = async () => {
    try {
    setLoadingIntents(true);
      console.log('🔍 Loading payment intents from contract...');
      
      const intents = [];
      const maxIntents = 10; // Load last 10 payment intents
      
      for (let i = 1; i <= maxIntents; i++) {
        try {
          const result = await fetchCallReadOnlyFunction({
            contractAddress: CONTRACT_ADDRESS,
            contractName: CONTRACT_NAME,
            functionName: 'get-payment-intent',
            functionArgs: [uintCV(i)],
            network,
            senderAddress: CONTRACT_ADDRESS
          });

          const paymentData = cvToValue(result);
          
          if (paymentData && paymentData.type === 'some') {
            const payment = paymentData.value;
            const formattedIntent = {
              id: i,
              merchant: payment.merchant?.value || 'Unknown',
              customer: payment.customer?.value || 'Unknown',
              amount: payment.amount?.value || '0',
              currency: payment.currency?.data || payment.currency?.value || 'STX',
              status: payment.status?.data || payment.status?.value || 'unknown',
              createdAt: payment['created-at']?.value ? 
                new Date(parseInt(payment['created-at'].value) * 1000).toLocaleString() : 'Unknown',
              processedAt: payment['processed-at']?.type === 'some' && payment['processed-at']?.value ? 
                new Date(parseInt(payment['processed-at'].value.value) * 1000).toLocaleString() : null,
              description: payment.description?.data || payment.description?.value || 'No description',
              metadata: payment.metadata?.data || payment.metadata?.value || '{}'
            };
            
            intents.push(formattedIntent);
          }
        } catch (error) {
          console.log(`No payment intent found for ID ${i}`);
          break; // Stop when we hit the first missing intent
        }
      }

      console.log(`🎉 Successfully loaded ${intents.length} payment intents:`, intents);
      setAllPaymentIntents(intents.reverse()); // Show newest first
      
    } catch (error) {
      console.error('❌ Error loading payment intents:', error);
    } finally {
      setLoadingIntents(false);
    }
  };

  const createPaymentIntent = async (product) => {
    if (!isConnected) {
      await connectWallet();
      return;
    }

    try {
    setLoading(true);
    setError('');
      console.log('🚀 Creating payment intent for:', product);

      // Get the next payment intent ID
            const nextIdResult = await fetchCallReadOnlyFunction({
              contractAddress: CONTRACT_ADDRESS,
              contractName: CONTRACT_NAME,
              functionName: 'get-next-payment-id',
              functionArgs: [],
              network,
        senderAddress: userAddress
      });

      const nextId = cvToValue(nextIdResult);
      console.log('📝 Next payment ID:', nextId);
      setPaymentIntentId(nextId);

      // Create the payment intent
      const txOptions = {
        contractAddress: CONTRACT_ADDRESS,
        contractName: CONTRACT_NAME,
        functionName: 'create-payment-intent',
        functionArgs: [
          uintCV(product.price),
          stringUtf8CV(product.description),
          principalCV(merchantAddress),
          stringUtf8CV(`product_${product.id}`),
          stringUtf8CV(JSON.stringify({ productId: product.id, productName: product.name }))
        ],
        senderKey: userAddress,
        validateWithAbi: true,
        network,
        anchorMode: AnchorMode.Any,
        postConditionMode: PostConditionMode.Allow,
        onFinish: (data) => {
          console.log('✅ Payment intent created successfully:', data);
          setTransactionId(data.txId);
          setStep('processing');
          // Reload payment intents to show the new one
          setTimeout(() => {
            loadAllPaymentIntents();
          }, 2000);
        },
        onCancel: () => {
          console.log('❌ Transaction cancelled by user');
              setLoading(false);
          setError('Transaction cancelled');
        }
      };

      await request('stx_transferTokens', txOptions);

    } catch (error) {
      console.error('❌ Error creating payment intent:', error);
      setError(error.message || 'Failed to create payment intent');
      setLoading(false);
    }
  };

  const processPayment = async () => {
    if (!paymentIntentId || !selectedProduct) return;

    try {
    setLoading(true);
    setError('');
      console.log('💳 Processing payment for intent:', paymentIntentId);

      const txOptions = {
        contractAddress: CONTRACT_ADDRESS,
        contractName: CONTRACT_NAME,
        functionName: 'process-payment',
        functionArgs: [uintCV(paymentIntentId)],
        senderKey: userAddress,
        validateWithAbi: true,
        network,
        anchorMode: AnchorMode.Any,
        postConditionMode: PostConditionMode.Allow,
        onFinish: (data) => {
          console.log('🎉 Payment processed successfully:', data);
          setTransactionId(data.txId);
        setStep('success');
          // Reload payment intents to show the updated status
          setTimeout(() => {
            loadAllPaymentIntents();
          }, 2000);
        },
        onCancel: () => {
          console.log('❌ Payment cancelled by user');
      setLoading(false);
          setError('Payment cancelled');
        }
      };

      await request('stx_transferTokens', txOptions);

    } catch (error) {
      console.error('❌ Error processing payment:', error);
      setError(error.message || 'Failed to process payment');
      setLoading(false);
      setStep('error');
    }
  };

  const resetCheckout = () => {
    setStep('product');
    setSelectedProduct(null);
    setPaymentIntentId(null);
    setTransactionId('');
    setLoading(false);
    setError('');
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'succeeded':
        return 'bg-green-500/20 text-green-300 border-green-500/30';
      case 'created':
        return 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30';
      case 'refunded':
        return 'bg-red-500/20 text-red-300 border-red-500/30';
      default:
        return 'bg-gray-500/20 text-gray-300 border-gray-500/30';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'succeeded':
        return '✅';
      case 'created':
        return '⏳';
      case 'refunded':
        return '🔄';
      default:
        return '❓';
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
                    Live Demo Store
                  </h1>
                  <p className="text-purple-300">Experience real STX payments with smart contracts</p>
            </div>
          </div>
            </div>
            <div className="flex items-center space-x-4">
              <Link
                href="/playground"
                className="text-gray-300 hover:text-white font-medium transition-colors"
              >
                Playground
              </Link>
              <Link
                href="/dashboard"
                className="text-gray-300 hover:text-white font-medium transition-colors"
              >
                Dashboard
              </Link>
              {isConnected ? (
                <div className="flex items-center space-x-3">
                  <div className="bg-white/10 backdrop-blur-md rounded-lg px-4 py-2 border border-white/20">
                    <p className="text-sm font-medium text-white">{userAddress.slice(0, 8)}...{userAddress.slice(-6)}</p>
                    <p className="text-xs text-green-300">{formatSTX(stxBalance)} STX</p>
              </div>
              <button
                onClick={() => {
                  disconnect();
                  setIsConnected(false);
                  setUserAddress('');
                      setStxBalance('0');
                }}
                    className="text-sm text-gray-300 hover:text-white transition-colors"
              >
                Disconnect
              </button>
            </div>
          ) : (
            <button
              onClick={connectWallet}
                  className="bg-gradient-to-r from-purple-500 to-pink-500 text-white px-4 py-2 rounded-lg hover:from-purple-600 hover:to-pink-600 font-medium transition-all"
            >
              Connect Wallet
            </button>
          )}
            </div>
          </div>
        </div>
      </header>

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {step === 'product' && (
          <div className="space-y-8">
            {/* Store Header */}
            <div className="text-center">
              <div className="text-6xl mb-4">{MERCHANT_CONFIG.logo}</div>
              <h2 className="text-4xl font-bold text-white mb-4">{MERCHANT_CONFIG.name}</h2>
              <p className="text-xl text-gray-300 max-w-2xl mx-auto">{MERCHANT_CONFIG.description}</p>
            </div>

            {/* Products Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {products.map((product) => (
                <div key={product.id} className="bg-white/10 backdrop-blur-md rounded-xl border border-white/20 p-6 hover:bg-white/15 transition-all duration-300 transform hover:scale-105">
                  <div className="text-center mb-6">
                    <div className="text-4xl mb-4">{product.image}</div>
                    <h3 className="text-xl font-bold text-white mb-2">{product.name}</h3>
                    <p className="text-gray-300 text-sm mb-4">{product.description}</p>
                </div>
                
                  <div className="space-y-3 mb-6">
                    {product.features.map((feature, index) => (
                      <div key={index} className="flex items-center space-x-2 text-sm">
                        <svg className="w-4 h-4 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                        <span className="text-gray-300">{feature}</span>
                    </div>
                    ))}
            </div>
            
                  <div className="border-t border-white/20 pt-4">
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <div className="text-2xl font-bold text-white">{formatSTX(product.price)} STX</div>
                        <div className="text-sm text-purple-300">{formatTokens(product.price)} tokens</div>
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        setSelectedProduct(product);
                        setStep('checkout');
                      }}
                      className="w-full bg-gradient-to-r from-purple-500 to-pink-500 text-white py-3 px-4 rounded-lg hover:from-purple-600 hover:to-pink-600 font-medium transition-all transform hover:scale-105"
                    >
                      Buy Now
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {step === 'checkout' && selectedProduct && (
          <div className="max-w-2xl mx-auto">
            <div className="bg-white/10 backdrop-blur-md rounded-xl border border-white/20 p-8">
              <div className="text-center mb-8">
                <h2 className="text-3xl font-bold text-white mb-2">Checkout</h2>
                <p className="text-gray-300">Review your order and complete payment</p>
              </div>

              <div className="bg-white/5 rounded-lg p-6 mb-6">
                <div className="flex items-center space-x-4">
                  <div className="text-3xl">{selectedProduct.image}</div>
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-white">{selectedProduct.name}</h3>
                    <p className="text-gray-300 text-sm">{selectedProduct.description}</p>
                  </div>
                  <div className="text-right">
                    <div className="text-xl font-bold text-white">{formatSTX(selectedProduct.price)} STX</div>
                    <div className="text-sm text-purple-300">{formatTokens(selectedProduct.price)} tokens</div>
                  </div>
                  </div>
                </div>
                
              <div className="space-y-4 mb-6">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-300">Subtotal:</span>
                  <span className="text-white">{formatSTX(selectedProduct.price)} STX</span>
                  </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-300">Platform Fee (2.5%):</span>
                  <span className="text-white">{formatSTX(selectedProduct.price * 0.025)} STX</span>
                  </div>
                <div className="border-t border-white/20 pt-2 flex justify-between font-semibold">
                  <span className="text-white">Total:</span>
                  <span className="text-white">{formatSTX(selectedProduct.price * 1.025)} STX</span>
                </div>
              </div>

              {error && (
                <div className="bg-red-500/20 border border-red-500/30 rounded-lg p-4 mb-6">
                  <p className="text-red-300 text-sm">{error}</p>
                  </div>
                )}

              <div className="flex space-x-4">
                <button
                  onClick={() => setStep('product')}
                  className="flex-1 bg-white/10 text-white py-3 px-4 rounded-lg hover:bg-white/20 font-medium transition-all border border-white/20"
                >
                  Back to Products
                </button>
                <button
                  onClick={() => createPaymentIntent(selectedProduct)}
                  disabled={loading || !isConnected}
                  className="flex-1 bg-gradient-to-r from-purple-500 to-pink-500 text-white py-3 px-4 rounded-lg hover:from-purple-600 hover:to-pink-600 font-medium transition-all disabled:opacity-50"
                >
                  {loading ? 'Creating...' : isConnected ? 'Create Payment Intent' : 'Connect Wallet First'}
                </button>
                    </div>
                          </div>
                          </div>
        )}

        {step === 'processing' && (
          <div className="max-w-2xl mx-auto">
            <div className="bg-white/10 backdrop-blur-md rounded-xl border border-white/20 p-8 text-center">
              <div className="text-6xl mb-6">⏳</div>
              <h2 className="text-3xl font-bold text-white mb-4">Payment Intent Created</h2>
              <p className="text-gray-300 mb-6">Your payment intent has been created. Now process the payment to complete your purchase.</p>
              
              {paymentIntentId && (
                <div className="bg-white/5 rounded-lg p-4 mb-6">
                  <p className="text-sm text-gray-300 mb-2">Payment Intent ID:</p>
                  <p className="font-mono text-purple-300">#{paymentIntentId}</p>
                    </div>
              )}

              {transactionId && (
                <div className="bg-white/5 rounded-lg p-4 mb-6">
                  <p className="text-sm text-gray-300 mb-2">Transaction ID:</p>
                  <a 
                    href={`https://explorer.stacks.co/txid/${transactionId}?chain=testnet`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-mono text-blue-400 hover:text-blue-300 text-sm break-all"
                  >
                    {transactionId}
                  </a>
                  </div>
                )}

              <div className="flex space-x-4">
                  <button
                  onClick={resetCheckout}
                  className="flex-1 bg-white/10 text-white py-3 px-4 rounded-lg hover:bg-white/20 font-medium transition-all border border-white/20"
                >
                  Start Over
                  </button>
                  <button
                  onClick={processPayment}
                  disabled={loading}
                  className="flex-1 bg-gradient-to-r from-green-500 to-emerald-500 text-white py-3 px-4 rounded-lg hover:from-green-600 hover:to-emerald-600 font-medium transition-all disabled:opacity-50"
                  >
                  {loading ? 'Processing...' : 'Process Payment'}
                  </button>
              </div>
            </div>
          </div>
        )}

        {step === 'success' && (
          <div className="max-w-2xl mx-auto">
            <div className="bg-white/10 backdrop-blur-md rounded-xl border border-white/20 p-8 text-center">
              <div className="text-6xl mb-6">🎉</div>
              <h2 className="text-3xl font-bold text-white mb-4">Payment Successful!</h2>
              <p className="text-gray-300 mb-6">Your payment has been processed successfully. Thank you for your purchase!</p>
              
              {selectedProduct && (
                <div className="bg-green-500/20 border border-green-500/30 rounded-lg p-4 mb-6">
                  <p className="text-green-300 font-semibold">{selectedProduct.name}</p>
                  <p className="text-green-200 text-sm">Access will be granted within 24 hours</p>
          </div>
        )}

              {transactionId && (
                <div className="bg-white/5 rounded-lg p-4 mb-6">
                  <p className="text-sm text-gray-300 mb-2">Transaction ID:</p>
                  <a 
                    href={`https://explorer.stacks.co/txid/${transactionId}?chain=testnet`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-mono text-blue-400 hover:text-blue-300 text-sm break-all"
                  >
                    {transactionId}
                  </a>
              </div>
              )}

              <button
                onClick={resetCheckout}
                className="bg-gradient-to-r from-purple-500 to-pink-500 text-white py-3 px-6 rounded-lg hover:from-purple-600 hover:to-pink-600 font-medium transition-all"
              >
                Continue Shopping
              </button>
            </div>
          </div>
        )}

        {step === 'error' && (
          <div className="max-w-2xl mx-auto">
            <div className="bg-white/10 backdrop-blur-md rounded-xl border border-white/20 p-8 text-center">
              <div className="text-6xl mb-6">❌</div>
              <h2 className="text-3xl font-bold text-white mb-4">Payment Failed</h2>
              <p className="text-gray-300 mb-6">There was an error processing your payment. Please try again.</p>
              
              {error && (
                <div className="bg-red-500/20 border border-red-500/30 rounded-lg p-4 mb-6">
                  <p className="text-red-300 text-sm">{error}</p>
              </div>
              )}
              
              <div className="flex space-x-4">
                <button
                  onClick={resetCheckout}
                  className="flex-1 bg-white/10 text-white py-3 px-4 rounded-lg hover:bg-white/20 font-medium transition-all border border-white/20"
                >
                  Start Over
                </button>
                <button
                  onClick={() => setStep('checkout')}
                  className="flex-1 bg-gradient-to-r from-purple-500 to-pink-500 text-white py-3 px-4 rounded-lg hover:from-purple-600 hover:to-pink-600 font-medium transition-all"
                >
                  Try Again
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Payment Intents History */}
        <div className="mt-16">
          <div className="bg-white/10 backdrop-blur-md rounded-xl border border-white/20 p-8">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-2xl font-bold text-white">💳 Recent Payment Intents</h3>
                <button
                  onClick={loadAllPaymentIntents}
                  disabled={loadingIntents}
                className="bg-gradient-to-r from-purple-500 to-pink-500 text-white px-4 py-2 rounded-lg hover:from-purple-600 hover:to-pink-600 font-medium transition-all disabled:opacity-50"
                >
                  {loadingIntents ? '🔄 Loading...' : '🔄 Refresh'}
                </button>
          </div>

            {loadingIntents ? (
              <div className="text-center py-12">
                <div className="animate-spin w-8 h-8 border-2 border-purple-500 border-t-transparent rounded-full mx-auto mb-4"></div>
                <p className="text-gray-300">Loading payment intents...</p>
              </div>
            ) : allPaymentIntents.length === 0 ? (
              <div className="text-center py-12">
                <div className="text-6xl mb-4">💳</div>
                <p className="text-white text-lg font-semibold">No payment intents found</p>
                <p className="text-gray-400 text-sm mt-2">Create your first payment to see it here</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-white/20">
                  <thead className="bg-white/5">
                    <tr>
                      <th className="px-6 py-4 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">ID</th>
                      <th className="px-6 py-4 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">Description</th>
                      <th className="px-6 py-4 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">Amount</th>
                      <th className="px-6 py-4 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">Status</th>
                      <th className="px-6 py-4 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">Created</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white/5 divide-y divide-white/10">
                    {allPaymentIntents.map((payment) => (
                      <tr key={payment.id} className="hover:bg-white/10 transition-colors">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className="bg-purple-500/20 text-purple-300 px-2 py-1 rounded text-xs font-mono font-semibold border border-purple-500/30">
                            #{payment.id}
                            </span>
                        </td>
                        <td className="px-6 py-4">
                          <div className="text-sm font-medium text-white truncate max-w-xs" title={payment.description}>
                            {payment.description}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm font-semibold text-white">
                            {formatSTX(payment.amount)} STX
                          </div>
                          <div className="text-xs text-gray-400">
                            {formatTokens(payment.amount)} tokens
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${getStatusColor(payment.status)}`}>
                            {getStatusIcon(payment.status)} {payment.status}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
                          {payment.createdAt}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
                  </div>
                    </div>
      </div>
    </div>
  );
}