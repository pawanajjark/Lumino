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
  const [merchantAddress, setMerchantAddress] = useState('ST3T5EYGK18FP88DQJ5KDWWPKMMBX6Q8WWKR5CBXP');
  const [apiKey, setApiKey] = useState('');
  const [stats, setStats] = useState({
    totalVolume: 0,
    successfulPayments: 0,
    pendingPayments: 0,
    failedPayments: 0
  });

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
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div className="flex items-center space-x-4">
              <Link 
                href="/"
                className="text-gray-600 hover:text-blue-600 transition-colors"
              >
                ← Back to Home
              </Link>
              <div>
                <h1 className="text-3xl font-bold text-gray-900">Lumino STX Gateway</h1>
                <p className="text-gray-600">Merchant Dashboard - Real Contract Data</p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              {isConnected ? (
                <div className="flex items-center space-x-4">
                  <div className="text-right">
                    <p className="text-sm font-medium text-gray-900">{userAddress.slice(0, 8)}...{userAddress.slice(-6)}</p>
                    <p className="text-xs text-gray-500">Connected</p>
                  </div>
                  <button
                    onClick={() => {
                      disconnect();
                      setIsConnected(false);
                      setUserAddress('');
                      setMerchantAddress('ST3T5EYGK18FP88DQJ5KDWWPKMMBX6Q8WWKR5CBXP'); // Reset to default
                      setApiKey('');
                      loadAllPaymentIntents(); // Reload with default merchant
                    }}
                    className="text-sm text-gray-500 hover:text-gray-700"
                  >
                    Disconnect
                  </button>
                </div>
              ) : (
              <button 
                  onClick={connectWallet}
                  className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 font-medium"
              >
                  Connect Wallet
              </button>
              )}
              <button 
                onClick={handleCopyContract}
                className="border border-gray-300 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-50 font-medium"
              >
                📋 Copy Contract
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Main Layout with Sidebar */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          
          {/* Main Content */}
          <div className="lg:col-span-3">
        {/* Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white p-6 rounded-lg shadow border">
            <h3 className="text-sm font-medium text-gray-500">Total Volume</h3>
            <p className="text-3xl font-bold text-gray-900">{formatSTX(stats.totalVolume)} STX</p>
          </div>
          <div className="bg-white p-6 rounded-lg shadow border">
            <h3 className="text-sm font-medium text-gray-500">Successful</h3>
            <p className="text-3xl font-bold text-green-600">{stats.successfulPayments}</p>
          </div>
          <div className="bg-white p-6 rounded-lg shadow border">
            <h3 className="text-sm font-medium text-gray-500">Pending</h3>
            <p className="text-3xl font-bold text-yellow-600">{stats.pendingPayments}</p>
          </div>
          <div className="bg-white p-6 rounded-lg shadow border">
            <h3 className="text-sm font-medium text-gray-500">Failed</h3>
            <p className="text-3xl font-bold text-red-600">{stats.failedPayments}</p>
          </div>
        </div>

        {/* Merchant Configuration */}
        <div className="bg-white p-6 rounded-lg shadow border mb-8">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">🏪 Merchant Configuration</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Merchant Address (Who receives payments):
              </label>
              <input
                type="text"
                value={merchantAddress}
                onChange={(e) => setMerchantAddress(e.target.value)}
                disabled={isConnected}
                className={`w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm font-mono ${isConnected ? 'bg-gray-100 text-gray-600' : ''}`}
                placeholder="Enter merchant Stacks address..."
              />
              {isConnected && (
                <p className="text-xs text-blue-600 mt-1">
                  ✅ Using connected wallet address as merchant
                </p>
              )}
              <div className="mt-2 flex items-center justify-between text-xs">
                <span className="text-gray-500">
                  Default: Contract Owner ({CONTRACT_ADDRESS.slice(0, 8)}...{CONTRACT_ADDRESS.slice(-6)})
                </span>
                <button
                  onClick={() => setMerchantAddress(CONTRACT_ADDRESS)}
                  className="text-blue-600 hover:text-blue-700 font-medium"
                >
                  Reset to Default
                </button>
              </div>
            </div>
            
            <div className="space-y-3">
            <div>
                <p className="text-sm text-gray-500">Contract Address</p>
                <p className="text-sm text-gray-900 font-mono">{CONTRACT_ADDRESS}.{CONTRACT_NAME}</p>
            </div>
            <div>
                <p className="text-sm text-gray-500">Platform Fee</p>
                <p className="text-sm text-gray-900">2.5%</p>
            </div>
            <div>
                <p className="text-sm text-gray-500">Network</p>
                <p className="text-sm text-gray-900">Stacks Testnet</p>
              </div>
            </div>
          </div>
        </div>

        {/* Payments Table */}
        <div className="bg-white shadow rounded-lg border">
          <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center">
            <div>
              <h3 className="text-lg font-semibold text-gray-900">Payment Intents</h3>
              <p className="text-sm text-gray-600 mt-1">
                {isConnected ? (
                  <>Showing payments for <span className="font-semibold text-green-600">your connected wallet</span>: <span className="font-mono text-blue-600">{userAddress.slice(0, 8)}...{userAddress.slice(-6)}</span></>
                ) : (
                  <>Showing payments for merchant: <span className="font-mono text-blue-600">{merchantAddress.slice(0, 8)}...{merchantAddress.slice(-6)}</span></>
                )}
              </p>
            </div>
            <button
              onClick={loadAllPaymentIntents}
              disabled={loadingPayments}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 font-medium disabled:opacity-50"
            >
              {loadingPayments ? '🔄 Loading...' : '🔄 Refresh'}
            </button>
          </div>
          
          {loadingPayments ? (
            <div className="text-center py-8">
              <div className="animate-spin w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full mx-auto mb-2"></div>
              <p className="text-gray-500">Loading payment intents...</p>
            </div>
          ) : payments.length === 0 ? (
            <div className="text-center py-8">
              <div className="text-4xl mb-2">📝</div>
              <p className="text-gray-500">No payment intents found</p>
              <p className="text-gray-400 text-sm mt-1">Create your first payment to see it here</p>
            </div>
          ) : (
          <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      ID
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Description
                  </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Amount
                  </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Merchant
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Customer
                  </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Created
                  </th>
                </tr>
              </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                {payments.map((payment) => (
                    <tr key={payment.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center space-x-2">
                          <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded text-xs font-mono font-semibold">
                            #{payment.id}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm font-medium text-gray-900 truncate max-w-xs" title={payment.description}>
                          {payment.description}
                        </div>
                        <div className="text-xs text-gray-500 truncate max-w-xs" title={payment.metadata}>
                          {payment.metadata}
                        </div>
                    </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-semibold text-gray-900">
                          {formatSTX(payment.amount)} STX
                        </div>
                        <div className="text-xs text-gray-500">
                          {payment.amount} microSTX
                        </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${getStatusColor(payment.status)}`}>
                          {getStatusIcon(payment.status)} {payment.status}
                      </span>
                    </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-xs font-mono text-gray-600">
                          {payment.merchant.slice(0, 8)}...{payment.merchant.slice(-6)}
                        </div>
                    </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-xs font-mono text-gray-600">
                          {payment.customer.slice(0, 8)}...{payment.customer.slice(-6)}
                        </div>
                        {payment.customer === userAddress && (
                          <div className="text-xs text-blue-600 font-medium">You</div>
                      )}
                    </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {payment.createdAt}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          )}
        </div>

            {/* Integration Examples */}
        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-white p-6 rounded-lg shadow border">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">API Integration</h3>
                <p className="text-sm text-gray-600 mb-4">Create payments programmatically with our REST API</p>
                <pre className="bg-gray-100 p-3 rounded text-xs text-gray-800 overflow-x-auto">
{`curl -X POST /api/payments \\
  -H "Content-Type: application/json" \\
  -d '{
    "amount": 5000000,
    "description": "Premium Plan",
    "merchantAddress": "${merchantAddress}"
  }'`}
            </pre>
          </div>

              <div className="bg-white p-6 rounded-lg shadow border">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Widget Integration</h3>
                <p className="text-sm text-gray-600 mb-4">Add our React component to your app</p>
                <pre className="bg-gray-100 p-3 rounded text-xs text-gray-800 overflow-x-auto">
{`<PaymentWidget
  amount={5000000}
  description="Premium Plan"
  merchantAddress="${merchantAddress}"
  onSuccess={handleSuccess}
/>`}
            </pre>
              </div>
            </div>
          </div>

          {/* Sidebar - API Key Box (Stripe-style) */}
          <div className="lg:col-span-1">
            <div className="sticky top-8 space-y-6">
              
              {/* API Key Box */}
              <div className="bg-white rounded-lg shadow border p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-900">API Key</h3>
                  <span className="bg-green-100 text-green-800 text-xs px-2 py-1 rounded-full">Live</span>
                </div>
                
                {apiKey ? (
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Your API Key
                      </label>
                      <div className="flex items-center space-x-2">
                        <code className="flex-1 bg-gray-50 border rounded px-3 py-2 text-xs font-mono text-gray-900 break-all">
                          {apiKey}
                        </code>
                        <button
                          onClick={() => {
                            navigator.clipboard.writeText(apiKey);
                            alert('API key copied to clipboard!');
                          }}
                          className="p-2 text-gray-400 hover:text-gray-600"
                          title="Copy API Key"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                          </svg>
                        </button>
                      </div>
                      <p className="text-xs text-gray-500 mt-2">
                        Use this key in your NPM package or API calls
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-4">
                    <div className="text-gray-500 mb-2">
                      <svg className="w-8 h-8 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v-2H7v-2H4a1 1 0 01-1-1v-1m0 0V9a6 6 0 016-6h2a1 1 0 011 1v3m-6 0a2 2 0 012-2h2a2 2 0 012 2v1H9V9z" />
                      </svg>
                    </div>
                    <p className="text-sm text-gray-600">Connect your wallet to get your API key</p>
                  </div>
                )}
                
                <div className="mt-4 pt-4 border-t">
                  <div className="text-xs text-gray-500">
                    <p>• One API key per wallet</p>
                    <p>• Never regenerated automatically</p>
                    <p>• Use in your applications safely</p>
                  </div>
                </div>
              </div>

              {/* Quick Actions */}
              <div className="bg-white rounded-lg shadow border p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h3>
                <div className="space-y-3">
                  <Link
                    href="/contract-test"
                    className="block w-full text-left px-4 py-3 text-sm text-gray-700 hover:bg-gray-50 rounded-lg border"
                  >
                    🧪 Test Payments
                  </Link>
                  <Link
                    href="/docs"
                    className="block w-full text-left px-4 py-3 text-sm text-gray-700 hover:bg-gray-50 rounded-lg border"
                  >
                    📖 View Documentation
                  </Link>
                  <button
                    onClick={loadAllPaymentIntents}
                    className="block w-full text-left px-4 py-3 text-sm text-gray-700 hover:bg-gray-50 rounded-lg border"
                  >
                    🔄 Refresh Data
                  </button>
                </div>
              </div>

              {/* Account Info */}
              <div className="bg-white rounded-lg shadow border p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Account</h3>
                <div className="space-y-3">
                  <div>
                    <p className="text-sm text-gray-600">Wallet Address</p>
                    <p className="text-xs font-mono text-gray-900 break-all">
                      {userAddress || 'Not connected'}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Contract</p>
                    <p className="text-xs font-mono text-gray-900">
                      {CONTRACT_ADDRESS.slice(0, 8)}...{CONTRACT_ADDRESS.slice(-6)}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Network</p>
                    <p className="text-xs text-gray-900">Stacks Testnet</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}