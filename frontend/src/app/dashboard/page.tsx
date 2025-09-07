'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  uintCV, 
  fetchCallReadOnlyFunction,
  cvToValue
} from '@stacks/transactions';
import { STACKS_TESTNET } from '@stacks/network';
import { connect, disconnect, request, getLocalStorage } from '@stacks/connect';

// Use the working contract from your test
const CONTRACT_ADDRESS = 'STSK20J22GK8YK9Q2RE7S574HF6Y616AJ2N9CF6Z';
const CONTRACT_NAME = 'lumino-stx';
const network = STACKS_TESTNET;

interface Payment {
  id: number;
  merchant: string;
  customer: string;
  amount: string;
  currency: string;
  status: string;
  createdAt: string;
  processedAt: string | null;
  description: string;
  metadata: string;
}

export default function MerchantDashboard() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingPayments, setLoadingPayments] = useState(false);
  const [userAddress, setUserAddress] = useState('');
  const [isConnected, setIsConnected] = useState(false);
  const [merchantAddress, setMerchantAddress] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [stats, setStats] = useState({
    totalVolume: 0,
    successfulPayments: 0,
    pendingPayments: 0,
    failedPayments: 0
  });
  const [walletBalance, setWalletBalance] = useState(0);

  // Function to fetch wallet balance
  const fetchWalletBalance = async (address: string) => {
    try {
      const functionArgs = [];
      const result = await fetchCallReadOnlyFunction({
        contractAddress: CONTRACT_ADDRESS,
        contractName: CONTRACT_NAME,
        functionName: 'get-balance',
        functionArgs,
        network,
        senderAddress: address
      });
      const balance = cvToValue(result);
      setWalletBalance(typeof balance === 'bigint' ? Number(balance) : 0);
    } catch (error) {
      console.error('Error fetching wallet balance:', error);
      setWalletBalance(0);
    }
  };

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
        setMerchantAddress(address); // Set merchant address to connected wallet
        // Get or create API key for this wallet
        await getOrCreateApiKey(address);
        // Fetch wallet balance
        await fetchWalletBalance(address);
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
        setMerchantAddress(address); // Set merchant address to connected wallet
        // Get or create API key for this wallet
        await getOrCreateApiKey(address);
        // Fetch wallet balance
        await fetchWalletBalance(address);
        // Reload payments for the new merchant
        loadAllPaymentIntents();
      }
    } catch (error) {
      console.error('Failed to connect wallet:', error);
    }
  };

  // Get or create API key for wallet
  const getOrCreateApiKey = async (walletAddress: string) => {
    try {
      console.log('🔑 Getting API key for wallet:', walletAddress);
      
      const response = await fetch('/api/auth', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ walletAddress }),
      });

      const data = await response.json();
      
      if (data.success) {
        setApiKey(data.apiKey);
        console.log('✅ API key obtained:', data.apiKey);
        if (data.isNewKey) {
          console.log('🆕 New API key created!');
        } else {
          console.log('♻️ Existing API key retrieved');
        }
      } else {
        console.error('❌ Failed to get API key:', data.error);
      }
    } catch (error) {
      console.error('❌ Error getting API key:', error);
    }
  };

  // Load all payment intents from the contract (using your working logic)
  const loadAllPaymentIntents = async () => {
    console.log('🔍 Loading payment intents for merchant:', userAddress || merchantAddress);
    setLoadingPayments(true);
    
    try {
      // Get next payment ID to know how many payments exist
      const nextIdResult = await fetchCallReadOnlyFunction({
        contractAddress: CONTRACT_ADDRESS,
        contractName: CONTRACT_NAME,
        functionName: 'get-next-payment-id',
        functionArgs: [],
        network,
        senderAddress: CONTRACT_ADDRESS
      });

      const parsedResult = cvToValue(nextIdResult);
      
      let nextPaymentId;
      if (typeof parsedResult === 'number') {
        nextPaymentId = parsedResult;
      } else if (parsedResult && typeof parsedResult.value === 'number') {
        nextPaymentId = parsedResult.value;
      } else if (parsedResult && typeof parsedResult === 'bigint') {
        nextPaymentId = Number(parsedResult);
      } else {
        console.error('❌ Unexpected nextPaymentId result structure:', parsedResult);
        nextPaymentId = 1; // Fallback
      }
      
      console.log('📊 Next payment ID from contract:', nextPaymentId);
      
      const intents = [];

      if (nextPaymentId <= 1) {
        console.log('ℹ️ No payment intents found yet');
        setPayments([]);
        setLoadingPayments(false);
        setLoading(false);
        return;
      }

      // Load payments and filter by merchant (prioritize connected wallet)
      const currentMerchant = userAddress || merchantAddress;
      const startId = Math.max(1, nextPaymentId - 20); // Load more to find merchant-specific payments
      
      for (let i = startId; i < nextPaymentId; i++) {
        try {
          console.log(`🔍 Loading payment intent #${i}...`);
          
          const paymentResult = await fetchCallReadOnlyFunction({
            contractAddress: CONTRACT_ADDRESS,
            contractName: CONTRACT_NAME,
            functionName: 'get-payment',
            functionArgs: [uintCV(i)],
            network,
            senderAddress: CONTRACT_ADDRESS
          });

          const paymentData = cvToValue(paymentResult);
          
          // Check if payment exists - it should be a tuple, not an optional
          if (paymentData && paymentData.type && paymentData.type.includes('tuple') && paymentData.value) {
            const payment = paymentData.value;
            const paymentMerchant = payment.merchant?.value || 'Unknown';
            
            // Only include payments for this merchant
            if (paymentMerchant === currentMerchant) {
              const formattedIntent = {
                id: i,
                merchant: paymentMerchant,
                customer: payment.customer?.value || 'Unknown',
                amount: payment.amount?.value || '0',
                currency: payment.currency?.value || 'STX',
                status: payment.status?.value || 'unknown',
                createdAt: payment['created-at']?.value ? 
                  new Date(parseInt(payment['created-at'].value) * 1000).toLocaleString() : 'Unknown',
                processedAt: payment['processed-at']?.type === 'some' && payment['processed-at']?.value ? 
                  new Date(parseInt(payment['processed-at'].value.value) * 1000).toLocaleString() : null,
                description: payment.description?.value || 'No description',
                metadata: payment.metadata?.value || '{}'
              };
              
              intents.push(formattedIntent);
            }
          } else if (paymentData && paymentData.type === 'some') {
            // Handle optional type (old format)
            const payment = paymentData.value;
            const paymentMerchant = payment.merchant?.value || 'Unknown';
            
            // Only include payments for this merchant
            if (paymentMerchant === currentMerchant) {
              const formattedIntent = {
                id: i,
                merchant: paymentMerchant,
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
          }
        } catch (error) {
          console.error(`❌ Error loading payment ${i}:`, error);
        }
      }

      console.log(`🎉 Successfully loaded ${intents.length} payment intents for merchant ${currentMerchant}:`, intents);
      setPayments(intents);

      // Calculate stats from real data
      const stats = intents.reduce((acc, payment) => {
        const amount = parseInt(payment.amount);
        if (payment.status === 'succeeded') {
          acc.totalVolume += amount;
          acc.successfulPayments += 1;
        } else if (payment.status === 'created') {
          acc.pendingPayments += 1;
        } else {
          acc.failedPayments += 1;
        }
        return acc;
      }, {
        totalVolume: 0,
        successfulPayments: 0,
        pendingPayments: 0,
        failedPayments: 0
      });

      setStats(stats);
      
    } catch (error) {
      console.error('❌ Error loading all payment intents:', error);
    } finally {
      setLoadingPayments(false);
      setLoading(false);
    }
  };

  const handleCopyContract = () => {
    navigator.clipboard.writeText(`${CONTRACT_ADDRESS}.${CONTRACT_NAME}`);
    alert('Contract address copied to clipboard!');
  };

  const formatSTX = (microSTX) => {
    return (parseInt(microSTX) / 1000000).toFixed(6);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'succeeded':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'created':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'refunded':
        return 'bg-red-100 text-red-800 border-red-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getStatusIcon = (status: string) => {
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

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading dashboard...</p>
        </div>
      </div>
    );
  }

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
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div className="flex items-center space-x-4">
              <Link 
                href="/"
                className="text-gray-300 hover:text-white transition-colors font-medium"
              >
                ← Back to Home
              </Link>
              <div className="flex items-center space-x-3">
                <img 
                  src="/logo.png" 
                  alt="Lumino Logo" 
                  className="w-12 h-12 rounded-xl"
                />
                <div>
                  <h1 className="text-3xl font-bold bg-gradient-to-r from-white to-purple-200 bg-clip-text text-transparent">
                    Lumino Dashboard
                  </h1>
                  <p className="text-purple-300">Real Contract Data & Analytics</p>
                </div>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              {isConnected ? (
                <div className="flex items-center space-x-4">
                  <div className="bg-white/10 backdrop-blur-md rounded-lg px-4 py-2 border border-white/20">
                    <p className="text-sm font-medium text-white">{userAddress.slice(0, 8)}...{userAddress.slice(-6)}</p>
                    <p className="text-xs text-green-300">Connected</p>
                  </div>
                  <button
                    onClick={() => {
                      disconnect();
                      setIsConnected(false);
                      setUserAddress('');
                      setMerchantAddress(''); // Reset merchant address
                      setApiKey('');
                      loadAllPaymentIntents(); // Reload with default merchant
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
        {/* Full Width Layout */}
        <div className="space-y-8">
        {/* API Key Section */}
        <div className="bg-white/10 backdrop-blur-md rounded-xl border border-white/20 p-6 mb-8">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xl font-bold text-white">🔑 API Key</h3>
            <span className="bg-gradient-to-r from-green-500 to-green-600 text-white text-xs px-3 py-1 rounded-full font-medium">Live</span>
          </div>
          
          {apiKey ? (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Your API Key
                </label>
                <div className="flex items-center space-x-2">
                  <code className="flex-1 bg-black/40 border border-white/20 rounded px-3 py-2 text-xs font-mono text-purple-300 break-all">
                    {apiKey}
                  </code>
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(apiKey);
                      alert('API key copied to clipboard!');
                    }}
                    className="p-2 text-gray-400 hover:text-white transition-colors"
                    title="Copy API Key"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                    </svg>
                  </button>
                </div>
                <p className="text-xs text-gray-400 mt-2">
                  Use this key in your widget integration
                </p>
              </div>
            </div>
          ) : (
            <div className="text-center py-6">
              <div className="text-gray-400 mb-4">
                <svg className="w-12 h-12 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v-2H7v-2H4a1 1 0 01-1-1v-1m0 0V9a6 6 0 016-6h2a1 1 0 011 1v3m-6 0a2 2 0 012-2h2a2 2 0 012 2v1H9V9z" />
                </svg>
              </div>
              <p className="text-white font-medium">Connect your wallet</p>
              <p className="text-sm text-gray-400 mt-1">to get your API key</p>
            </div>
          )}
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-gradient-to-r from-blue-500 to-blue-600 p-6 rounded-xl shadow-lg text-white">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-medium text-blue-100">Total Volume</h3>
                <p className="text-3xl font-bold">{formatSTX(stats.totalVolume)} STX</p>
              </div>
              <div className="bg-blue-400/30 p-3 rounded-lg">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
                </svg>
              </div>
            </div>
          </div>
          
          <div className="bg-gradient-to-r from-green-500 to-green-600 p-6 rounded-xl shadow-lg text-white">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-medium text-green-100">Successful</h3>
                <p className="text-3xl font-bold">{stats.successfulPayments}</p>
              </div>
              <div className="bg-green-400/30 p-3 rounded-lg">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
            </div>
          </div>
          
          <div className="bg-gradient-to-r from-yellow-500 to-yellow-600 p-6 rounded-xl shadow-lg text-white">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-medium text-yellow-100">Pending</h3>
                <p className="text-3xl font-bold">{stats.pendingPayments}</p>
              </div>
              <div className="bg-yellow-400/30 p-3 rounded-lg">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
            </div>
          </div>
          
          <div className="bg-gradient-to-r from-red-500 to-red-600 p-6 rounded-xl shadow-lg text-white">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-medium text-red-100">Failed</h3>
                <p className="text-3xl font-bold">{stats.failedPayments}</p>
              </div>
              <div className="bg-red-400/30 p-3 rounded-lg">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v3m0 0v3m0-3h3m-3 0H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
            </div>
          </div>
        </div>

        {/* Payments Table */}
        <div className="bg-white/10 backdrop-blur-md rounded-xl border border-white/20">
          <div className="px-8 py-6 border-b border-white/20 flex justify-between items-center">
            <div>
              <h3 className="text-2xl font-bold text-white">💳 Payment Intents</h3>
              <p className="text-sm text-gray-300 mt-1">
                {isConnected ? (
                  <>Showing payments for <span className="font-semibold text-green-300">your connected wallet</span>: <span className="font-mono text-purple-300">{userAddress.slice(0, 8)}...{userAddress.slice(-6)}</span></>
                ) : (
                  <>Showing payments for merchant: <span className="font-mono text-purple-300">{merchantAddress.slice(0, 8)}...{merchantAddress.slice(-6)}</span></>
                )}
              </p>
            </div>
            <button
              onClick={loadAllPaymentIntents}
              disabled={loadingPayments}
              className="bg-gradient-to-r from-purple-500 to-pink-500 text-white px-4 py-2 rounded-lg hover:from-purple-600 hover:to-pink-600 font-medium disabled:opacity-50 transition-all"
            >
              {loadingPayments ? '🔄 Loading...' : '🔄 Refresh'}
            </button>
          </div>
          
          {loadingPayments ? (
            <div className="text-center py-12">
              <div className="animate-spin w-8 h-8 border-2 border-purple-500 border-t-transparent rounded-full mx-auto mb-4"></div>
              <p className="text-gray-300">Loading payment intents...</p>
            </div>
          ) : payments.length === 0 ? (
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
                    <th className="px-6 py-4 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                      ID
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                      Description
                  </th>
                    <th className="px-6 py-4 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                    Amount
                  </th>
                    <th className="px-6 py-4 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                    Status
                  </th>
                    <th className="px-6 py-4 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                      Merchant
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                      Customer
                  </th>
                    <th className="px-6 py-4 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                    Created
                  </th>
                </tr>
              </thead>
                <tbody className="bg-white/5 divide-y divide-white/10">
                {payments.map((payment) => (
                    <tr key={payment.id} className="hover:bg-white/10 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center space-x-2">
                          <span className="bg-purple-500/20 text-purple-300 px-2 py-1 rounded text-xs font-mono font-semibold border border-purple-500/30">
                            #{payment.id}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm font-medium text-white truncate max-w-xs" title={payment.description}>
                          {payment.description}
                        </div>
                        <div className="text-xs text-gray-400 truncate max-w-xs" title={payment.metadata}>
                          {payment.metadata}
                        </div>
                    </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-semibold text-white">
                          {formatSTX(payment.amount)} STX
                        </div>
                        <div className="text-xs text-gray-400">
                          {payment.amount} microSTX
                        </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${getStatusColor(payment.status)}`}>
                          {getStatusIcon(payment.status)} {payment.status}
                      </span>
                    </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-xs font-mono text-gray-300">
                          {payment.merchant.slice(0, 8)}...{payment.merchant.slice(-6)}
                        </div>
                    </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-xs font-mono text-gray-300">
                          {payment.customer.slice(0, 8)}...{payment.customer.slice(-6)}
                        </div>
                        {payment.customer === userAddress && (
                          <div className="text-xs text-purple-400 font-medium">You</div>
                      )}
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

            {/* Widget Integration */}
        <div className="mt-8">
              <div className="bg-white/10 backdrop-blur-md p-8 rounded-xl border border-white/20">
                <div className="text-center mb-6">
                  <h3 className="text-3xl font-bold text-white mb-2">🚀 Payment Widget Integration</h3>
                  <p className="text-gray-300">Copy and paste this React component into your app</p>
                </div>
                
                <div className="bg-gradient-to-r from-purple-500/20 to-pink-500/20 p-6 rounded-lg border border-purple-500/30 mb-6">
                  <div className="flex items-center justify-between mb-4">
                    <h4 className="font-semibold text-white">Ready-to-use Widget Code</h4>
                    <button
                      onClick={() => {
                        const code = `<PaymentWidget
  amount={50000000}  // 0.5 STX (500 tokens)
  description="Premium Plan Subscription"
  apiKey="${apiKey || 'your-api-key-here'}"
  onSuccess={(paymentId) => {
    console.log('Payment successful:', paymentId);
    // Redirect user or update UI
  }}
  onError={(error) => {
    console.error('Payment failed:', error);
    // Handle error gracefully
  }}
/>`;
                        navigator.clipboard.writeText(code);
                        alert('Widget code copied to clipboard!');
                      }}
                      className="flex items-center space-x-2 px-4 py-2 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-lg hover:from-purple-600 hover:to-pink-600 transition-all text-sm font-medium"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                      </svg>
                      <span>Copy Code</span>
                    </button>
                  </div>
                  
                  <pre className="bg-black/40 p-4 rounded border border-white/20 text-sm text-purple-300 overflow-x-auto">
{`<PaymentWidget
  amount={50000000}  // 0.5 STX (500 tokens)
  description="Premium Plan Subscription"
  apiKey="${apiKey || 'your-api-key-here'}"
  onSuccess={(paymentId) => {
    console.log('Payment successful:', paymentId);
    // Redirect user or update UI
  }}
  onError={(error) => {
    console.error('Payment failed:', error);
    // Handle error gracefully
  }}
/>`}
                  </pre>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                  <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                    <div className="flex items-center mb-2">
                      <div className="w-2 h-2 bg-green-500 rounded-full mr-2"></div>
                      <span className="font-medium text-green-800">Amount</span>
                    </div>
                    <p className="text-green-700">50,000,000 microSTX = 0.5 STX (500 tokens)</p>
                  </div>
                  
                  <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                    <div className="flex items-center mb-2">
                      <div className="w-2 h-2 bg-blue-500 rounded-full mr-2"></div>
                      <span className="font-medium text-blue-800">Description</span>
                    </div>
                    <p className="text-blue-700">Premium Plan Subscription</p>
                  </div>
                  
                  <div className="bg-purple-50 p-4 rounded-lg border border-purple-200">
                    <div className="flex items-center mb-2">
                      <div className="w-2 h-2 bg-purple-500 rounded-full mr-2"></div>
                      <span className="font-medium text-purple-800">Auto-filled</span>
                    </div>
                    <p className="text-purple-700">API Key & Merchant Address</p>
                  </div>
                </div>
              </div>
            </div>

        {/* API Key and Account Info Row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* API Key Box */}
          <div className="bg-white/10 backdrop-blur-md rounded-xl border border-white/20 p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold text-white">🔑 API Key</h3>
              <span className="bg-gradient-to-r from-green-500 to-green-600 text-white text-xs px-3 py-1 rounded-full font-medium">Live</span>
            </div>
            
            {apiKey ? (
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Your API Key
                  </label>
                  <div className="flex items-center space-x-2">
                    <code className="flex-1 bg-black/40 border border-white/20 rounded px-3 py-2 text-xs font-mono text-purple-300 break-all">
                      {apiKey}
                    </code>
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(apiKey);
                        alert('API key copied to clipboard!');
                      }}
                      className="p-2 text-gray-400 hover:text-white transition-colors"
                      title="Copy API Key"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                      </svg>
                    </button>
                  </div>
                  <p className="text-xs text-gray-400 mt-2">
                    Use this key in your widget integration
                  </p>
                </div>
              </div>
            ) : (
              <div className="text-center py-6">
                <div className="text-gray-400 mb-4">
                  <svg className="w-12 h-12 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v-2H7v-2H4a1 1 0 01-1-1v-1m0 0V9a6 6 0 016-6h2a1 1 0 011 1v3m-6 0a2 2 0 012-2h2a2 2 0 012 2v1H9V9z" />
                  </svg>
                </div>
                <p className="text-white font-medium">Connect your wallet</p>
                <p className="text-sm text-gray-400 mt-1">to get your API key</p>
              </div>
            )}
          </div>

          {/* Quick Actions */}
          <div className="bg-white/10 backdrop-blur-md rounded-xl border border-white/20 p-6">
            <h3 className="text-xl font-bold text-white mb-4">⚡ Quick Actions</h3>
            <div className="space-y-3">
              <Link
                href="/contract-test"
                className="block w-full text-center px-4 py-3 text-sm text-white bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 rounded-lg font-medium transition-all"
              >
                🧪 Test Payments
              </Link>
              <Link
                href="/docs"
                className="block w-full text-center px-4 py-3 text-sm text-gray-700 hover:bg-gray-50 rounded-lg border font-medium transition-all"
              >
                📖 View Documentation
              </Link>
              <button
                onClick={loadAllPaymentIntents}
                className="block w-full text-center px-4 py-3 text-sm text-gray-700 hover:bg-gray-50 rounded-lg border font-medium transition-all"
              >
                🔄 Refresh Data
              </button>
            </div>
          </div>

          {/* Account Info */}
          <div className="bg-white/10 backdrop-blur-md rounded-xl border border-white/20 p-6">
            <h3 className="text-xl font-bold text-white mb-4">👤 Account Info</h3>
            <div className="space-y-4">
              <div>
                <p className="text-sm text-gray-400">Wallet Address</p>
                <p className="text-xs font-mono text-white break-all">
                  {userAddress || 'Not connected'}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-400">Contract</p>
                <p className="text-xs font-mono text-white">
                  {CONTRACT_ADDRESS.slice(0, 8)}...{CONTRACT_ADDRESS.slice(-6)}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-400">Network</p>
                <p className="text-xs text-white">Stacks Testnet</p>
              </div>
            </div>
          </div>
        </div>
        </div>
      </div>
    </div>
  );
}