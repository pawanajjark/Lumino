'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { 
  uintCV, 
  fetchCallReadOnlyFunction,
  cvToValue
} from '@stacks/transactions';
import { STACKS_TESTNET } from '@stacks/network';
import { connect, disconnect, request, getLocalStorage } from '@stacks/connect';
import AIChatbot from '@/components/AIChatbot';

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
  const [processingPayment, setProcessingPayment] = useState<number | null>(null);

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
        setMerchantAddress(address);
        await getOrCreateApiKey(address);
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
        setMerchantAddress(address);
        await getOrCreateApiKey(address);
        await fetchWalletBalance(address);
      }
    } catch (error) {
      console.error('Failed to connect wallet:', error);
    }
  };

  const getOrCreateApiKey = async (address: string) => {
    try {
      const response = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ walletAddress: address })
      });
      
      if (response.ok) {
      const data = await response.json();
        setApiKey(data.apiKey);
      }
    } catch (error) {
      console.error('Error getting API key:', error);
    }
  };

  const loadAllPaymentIntents = async () => {
    try {
      setLoadingPayments(true);
      const response = await fetch('/api/payments');
      
      if (response.ok) {
        const data = await response.json();
        setPayments(data.payments || []);
        
        // Calculate stats
        const totalVolume = data.payments?.reduce((sum: number, payment: Payment) => 
          sum + parseFloat(payment.amount), 0) || 0;
        const successful = data.payments?.filter((p: Payment) => p.status === 'succeeded').length || 0;
        const pending = data.payments?.filter((p: Payment) => p.status === 'created').length || 0;
        const failed = data.payments?.filter((p: Payment) => p.status === 'failed').length || 0;
        
        setStats({
          totalVolume,
          successfulPayments: successful,
          pendingPayments: pending,
          failedPayments: failed
        });
      }
    } catch (error) {
      console.error('Error loading payment intents:', error);
    } finally {
      setLoadingPayments(false);
      setLoading(false);
    }
  };

  const formatSTX = (microSTX) => {
    return (parseInt(microSTX) / 1000000).toFixed(6);
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    // Simple toast notification
    const toast = document.createElement('div');
    toast.textContent = 'Copied to clipboard!';
    toast.className = 'fixed top-4 right-4 bg-success text-white px-4 py-2 rounded-lg shadow-medium z-50';
    document.body.appendChild(toast);
    setTimeout(() => document.body.removeChild(toast), 2000);
  };

  const processPayment = async (payment: Payment) => {
    try {
      setProcessingPayment(payment.id);
      
      console.log('🚀 Starting payment process...');
      console.log('📦 Payment object:', payment);
      console.log('💰 Amount (raw):', payment.amount);
      console.log('💰 Amount (string):', payment.amount.toString());
      console.log('🏪 Merchant:', payment.merchant);
      console.log('👤 Customer:', payment.customer);
      console.log('🆔 Payment ID:', payment.id);
      
      // Check if wallet is connected
      if (!userAddress) {
        throw new Error('Wallet not connected');
      }
      
      // Check if user is the customer
      if (payment.customer !== userAddress) {
        throw new Error('You can only pay for your own payment intents');
      }
      
      console.log('✅ Pre-flight checks passed, initiating STX transfer...');
      
      // Use Stacks Connect to process the payment
      const result = await request('stx_transferTokens', {
        recipient: payment.merchant,
        amount: payment.amount.toString(),
        memo: `Lumino Payment: ${payment.description} (ID: ${payment.id})`,
        network: 'testnet'
      });

      console.log('✅ STX transfer successful!');
      console.log('📄 Transaction result:', result);

      // Update payment status via API if available
      try {
        console.log('🔄 Updating payment status via API...');
        const updateResponse = await fetch(`/api/payments/${payment.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ 
            status: 'succeeded',
            transactionId: result.txId,
            processedAt: new Date().toISOString()
          })
        });
        
        if (updateResponse.ok) {
          console.log('✅ Payment status updated successfully');
        } else {
          console.warn('⚠️ Failed to update payment status via API');
        }
      } catch (updateError) {
        console.warn('⚠️ Error updating payment status:', updateError);
      }

      // Show success notification
      const toast = document.createElement('div');
      toast.textContent = `Payment successful! ${(parseFloat(payment.amount) / 1000000).toFixed(6)} STX sent to merchant.`;
      toast.className = 'fixed top-4 right-4 bg-success text-white px-4 py-2 rounded-lg shadow-medium z-50';
      document.body.appendChild(toast);
      setTimeout(() => document.body.removeChild(toast), 4000);

      // Refresh payments list
      console.log('🔄 Refreshing payments list...');
      await loadAllPaymentIntents();
      
    } catch (error) {
      console.error('❌ Payment failed:', error);
      console.error('❌ Error details:', {
        message: error.message,
        stack: error.stack,
        payment: payment
      });
      
      // Show error notification
      const toast = document.createElement('div');
      toast.textContent = `Payment failed: ${error.message || 'Unknown error occurred'}`;
      toast.className = 'fixed top-4 right-4 bg-error text-white px-4 py-2 rounded-lg shadow-medium z-50';
      document.body.appendChild(toast);
      setTimeout(() => document.body.removeChild(toast), 5000);
    } finally {
      setProcessingPayment(null);
    }
  };

  const formatAddress = (address: string) => {
    if (!address) return '';
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      succeeded: { bg: 'bg-success/10', text: 'text-success', label: 'Succeeded' },
      created: { bg: 'bg-warning/10', text: 'text-warning', label: 'Pending' },
      failed: { bg: 'bg-error/10', text: 'text-error', label: 'Failed' }
    };
    
    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.created;
    
    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${config.bg} ${config.text}`}>
        <span className={`w-1.5 h-1.5 rounded-full mr-1.5 ${config.text.replace('text-', 'bg-')}`}></span>
        {config.label}
      </span>
    );
  };

  if (!isConnected) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center animate-fade-in">
          <div className="mb-8">
            <Image 
              src="/logo.png" 
              alt="Lumino Logo" 
              width={64} 
              height={64} 
              className="mx-auto rounded-xl mb-4"
            />
            <h1 className="text-2xl font-bold text-foreground mb-2">Connect Your Wallet</h1>
            <p className="text-foreground-muted">Connect your Stacks wallet to access your dashboard</p>
          </div>
          
          <button
            onClick={connectWallet}
            className="bg-primary text-white px-8 py-3 rounded-lg font-medium hover:bg-primary-dark transition-all hover:scale-105 shadow-medium"
          >
            Connect Wallet
          </button>
          
          <div className="mt-8">
            <Link 
              href="/" 
              className="text-foreground-muted hover:text-foreground transition-colors text-sm"
            >
              ← Back to Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-background-secondary/80 backdrop-blur-sm sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-4">
              <Link 
                href="/"
                className="text-foreground-muted hover:text-foreground transition-colors text-sm font-medium"
              >
                ← Back to Home
              </Link>
              <div className="flex items-center space-x-3">
                <Image 
                  src="/logo.png" 
                  alt="Lumino Logo" 
                  width={32} 
                  height={32} 
                  className="rounded-lg"
                />
                <div>
                  <h1 className="text-xl font-semibold text-foreground">Lumino Dashboard</h1>
                  <p className="text-xs text-foreground-muted">Real contract data & analytics</p>
                </div>
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              <div className="text-right">
                <div className="text-sm font-medium text-foreground">{formatAddress(userAddress)}</div>
                <div className="text-xs text-foreground-muted">Connected</div>
                  </div>
                  <button
                onClick={() => disconnect()}
                className="text-foreground-muted hover:text-foreground transition-colors text-sm"
              >
                Disconnect
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        ) : (
          <div className="space-y-8 animate-fade-in">
            {/* API Key Section */}
            <div className="bg-background-secondary border border-border rounded-xl p-6 shadow-soft">
              <div className="flex items-center justify-between mb-4">
              <div>
                  <h2 className="text-lg font-semibold text-foreground flex items-center">
                    🔑 API Key
                    <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-success/10 text-success">
                      Live
                    </span>
                  </h2>
                  <p className="text-sm text-foreground-muted">Your Lumino API Key (get from dashboard after connecting your wallet)</p>
                </div>
                <button
                  onClick={() => copyToClipboard(apiKey)}
                  className="text-primary hover:text-primary-dark transition-colors text-sm font-medium"
                >
                  Copy
                </button>
              </div>
              
              <div className="bg-background border border-border rounded-lg p-3 font-mono text-sm text-foreground break-all">
                {apiKey || 'Loading...'}
              </div>
              <p className="text-xs text-foreground-muted mt-2">Use this key in your widget integration</p>
        </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <div className="bg-background-secondary border border-border rounded-xl p-6 shadow-soft hover:shadow-medium transition-all">
            <div className="flex items-center justify-between">
              <div>
                    <p className="text-sm font-medium text-foreground-muted">Total Volume</p>
                    <p className="text-2xl font-bold text-primary">{formatSTX(stats.totalVolume)}</p>
                    <p className="text-xs text-foreground-muted">STX</p>
              </div>
                  <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center">
                    <span className="text-primary text-xl">💰</span>
              </div>
            </div>
          </div>
          
              <div className="bg-background-secondary border border-border rounded-xl p-6 shadow-soft hover:shadow-medium transition-all">
            <div className="flex items-center justify-between">
              <div>
                    <p className="text-sm font-medium text-foreground-muted">Successful</p>
                    <p className="text-2xl font-bold text-success">{stats.successfulPayments}</p>
                    <p className="text-xs text-foreground-muted">Payments</p>
              </div>
                  <div className="w-12 h-12 bg-success/10 rounded-lg flex items-center justify-center">
                    <span className="text-success text-xl">✅</span>
              </div>
            </div>
          </div>
          
              <div className="bg-background-secondary border border-border rounded-xl p-6 shadow-soft hover:shadow-medium transition-all">
            <div className="flex items-center justify-between">
              <div>
                    <p className="text-sm font-medium text-foreground-muted">Pending</p>
                    <p className="text-2xl font-bold text-warning">{stats.pendingPayments}</p>
                    <p className="text-xs text-foreground-muted">Payments</p>
              </div>
                  <div className="w-12 h-12 bg-warning/10 rounded-lg flex items-center justify-center">
                    <span className="text-warning text-xl">⏳</span>
              </div>
            </div>
          </div>
          
              <div className="bg-background-secondary border border-border rounded-xl p-6 shadow-soft hover:shadow-medium transition-all">
            <div className="flex items-center justify-between">
              <div>
                    <p className="text-sm font-medium text-foreground-muted">Failed</p>
                    <p className="text-2xl font-bold text-error">{stats.failedPayments}</p>
                    <p className="text-xs text-foreground-muted">Payments</p>
              </div>
                  <div className="w-12 h-12 bg-error/10 rounded-lg flex items-center justify-center">
                    <span className="text-error text-xl">❌</span>
              </div>
            </div>
          </div>
        </div>

            {/* Payment Intents Table */}
            <div className="bg-background-secondary border border-border rounded-xl shadow-soft overflow-hidden">
              <div className="px-6 py-4 border-b border-border flex items-center justify-between">
            <div>
                  <h2 className="text-lg font-semibold text-foreground">💳 Payment Intents</h2>
                  <p className="text-sm text-foreground-muted">Showing payments for your connected wallet: {formatAddress(userAddress)}</p>
            </div>
            <button
              onClick={loadAllPaymentIntents}
              disabled={loadingPayments}
                  className="text-primary hover:text-primary-dark transition-colors text-sm font-medium disabled:opacity-50"
            >
                  {loadingPayments ? 'Refreshing...' : '🔄 Refresh'}
            </button>
          </div>
          
              {payments.length === 0 ? (
                <div className="px-6 py-12 text-center">
                  <div className="text-4xl mb-4">📊</div>
                  <h3 className="text-lg font-medium text-foreground mb-2">No payments yet</h3>
                  <p className="text-foreground-muted mb-6">Start accepting payments to see them here</p>
                  <Link
                    href="/playground"
                    className="inline-flex items-center px-4 py-2 bg-primary text-white rounded-lg font-medium hover:bg-primary-dark transition-colors"
                  >
                    Test Payments
                    <svg className="w-4 h-4 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </Link>
            </div>
          ) : (
          <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-background border-b border-border">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-foreground-muted uppercase tracking-wider">ID</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-foreground-muted uppercase tracking-wider">Description</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-foreground-muted uppercase tracking-wider">Amount</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-foreground-muted uppercase tracking-wider">Status</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-foreground-muted uppercase tracking-wider">Customer</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-foreground-muted uppercase tracking-wider">Created</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-foreground-muted uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
                    <tbody className="divide-y divide-border">
                {payments.map((payment) => (
                        <tr key={payment.id} className="hover:bg-background transition-colors">
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-foreground">
                            #{payment.id}
                      </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-foreground">
                          {payment.description}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-foreground">
                            {formatSTX(payment.amount)} STX
                    </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                            {getStatusBadge(payment.status)}
                    </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-foreground-muted font-mono">
                            {formatAddress(payment.customer)}
                    </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-foreground-muted">
                            {formatDate(payment.createdAt)}
                    </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm">
                            {payment.status === 'created' && payment.customer === userAddress ? (
                              <button
                                onClick={() => {
                                  console.log('💳 PAY BUTTON CLICKED FROM DASHBOARD!');
                                  console.log('🆔 Payment ID:', payment.id);
                                  console.log('📦 Payment Details:', payment);
                                  console.log('👤 User Address:', userAddress);
                                  console.log('🏪 Merchant Address:', payment.merchant);
                                  console.log('💰 Amount:', payment.amount);
                                  processPayment(payment);
                                }}
                                disabled={processingPayment === payment.id}
                                className="bg-primary text-white px-3 py-1.5 rounded-md text-xs font-medium hover:bg-primary-dark transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-1"
                              >
                                {processingPayment === payment.id ? (
                                  <>
                                    <div className="animate-spin rounded-full h-3 w-3 border-b border-white"></div>
                                    <span>Processing...</span>
                                  </>
                                ) : (
                                  <>
                                    <span>💳</span>
                                    <span>Pay Now</span>
                                  </>
                                )}
                              </button>
                            ) : payment.status === 'succeeded' ? (
                              <span className="text-success text-xs flex items-center">
                                <span className="mr-1">✅</span>
                                Completed
                              </span>
                            ) : payment.status === 'failed' ? (
                              <span className="text-error text-xs flex items-center">
                                <span className="mr-1">❌</span>
                                Failed
                              </span>
                            ) : (
                              <span className="text-foreground-muted text-xs">-</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          )}
        </div>

            {/* Quick Actions */}
            <div className="grid md:grid-cols-3 gap-6">
              <div className="bg-background-secondary border border-border rounded-xl p-6 shadow-soft">
                <h3 className="text-lg font-semibold text-foreground mb-3">🛠️ Quick Actions</h3>
                <div className="space-y-3">
                  <Link
                    href="/playground"
                    className="block w-full text-left px-4 py-2 bg-primary text-white rounded-lg font-medium hover:bg-primary-dark transition-colors"
                  >
                    Test Payments
                  </Link>
                  <Link
                    href="/docs"
                    className="block w-full text-left px-4 py-2 border border-border text-foreground rounded-lg font-medium hover:bg-background transition-colors"
                  >
                    View Documentation
                  </Link>
                </div>
                </div>
                
              <div className="bg-background-secondary border border-border rounded-xl p-6 shadow-soft">
                <h3 className="text-lg font-semibold text-foreground mb-3">📊 Account Info</h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-foreground-muted">Wallet Address:</span>
                    <span className="font-mono text-foreground">{formatAddress(userAddress)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-foreground-muted">Network:</span>
                    <span className="text-foreground">Stacks Testnet</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-foreground-muted">Contract:</span>
                    <span className="font-mono text-foreground">{formatAddress(CONTRACT_ADDRESS)}</span>
                  </div>
                </div>
                  </div>
                  
              <div className="bg-background-secondary border border-border rounded-xl p-6 shadow-soft">
                <h3 className="text-lg font-semibold text-foreground mb-3">💡 Integration</h3>
                <p className="text-sm text-foreground-muted mb-4">
                  Copy and paste this React component into your app
                </p>
                <button
                  onClick={() => copyToClipboard(`<PaymentWidget
  apiKey="${apiKey}"
  amount={50000000}
  description="Premium Plan Subscription"
  onSuccess={(paymentId) => {
    console.log('Payment successful:', paymentId);
  }}
  onError={(error) => {
    console.error('Payment failed:', error);
  }}
/>`)}
                  className="w-full px-4 py-2 bg-background border border-border text-foreground rounded-lg font-medium hover:bg-border-muted transition-colors text-sm"
                >
                  Copy Widget Code
              </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* AI Chatbot */}
      <AIChatbot 
        payments={payments}
        userAddress={userAddress}
        stats={stats}
      />
    </div>
  );
}