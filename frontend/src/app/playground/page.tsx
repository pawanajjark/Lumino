'use client';

import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import STXPayment from '@/components/STXPayment';

export default function PlaygroundPage() {
  const [apiKey, setApiKey] = useState('lum_demo_key_for_testing');
  const [amount, setAmount] = useState('50000000');
  const [description, setDescription] = useState('Premium Plan Subscription');
  const [showLiveComponent, setShowLiveComponent] = useState(false);

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    // Simple toast notification
    const toast = document.createElement('div');
    toast.textContent = 'Copied to clipboard!';
    toast.className = 'fixed top-4 right-4 bg-success text-white px-4 py-2 rounded-lg shadow-medium z-50 animate-slide-up';
    document.body.appendChild(toast);
    setTimeout(() => document.body.removeChild(toast), 2000);
  };

  const reactCode = `import { STXPayment } from '@lumino/react';

function MyApp() {
  const handleSuccess = (paymentId, transactionId) => {
    console.log('Payment successful!', { paymentId, transactionId });
    // Redirect user or update UI
  };

  const handleError = (error) => {
    console.error('Payment failed:', error);
    // Handle error gracefully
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

  const installCode = `npm install @lumino/react`;
  const importCode = `import { STXPayment } from '@lumino/react';`;

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-background-secondary/80 backdrop-blur-sm sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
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
                  <h1 className="text-xl font-semibold text-foreground">Lumino Playground</h1>
                  <p className="text-xs text-foreground-muted">Test the STX Payment component with live code editing</p>
                </div>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <Link 
                href="/docs" 
                className="text-foreground-muted hover:text-foreground transition-colors text-sm font-medium"
              >
                Docs
              </Link>
              <Link 
                href="/dashboard" 
                className="bg-primary text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-primary-dark transition-colors"
              >
                Dashboard
              </Link>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid lg:grid-cols-2 gap-8 animate-fade-in">
          {/* Configuration Panel */}
          <div className="space-y-6">
            <div className="bg-background-secondary border border-border rounded-xl p-6 shadow-soft">
              <div className="flex items-center mb-4">
                <span className="text-xl mr-3">⚙️</span>
                <h2 className="text-lg font-semibold text-foreground">Configuration</h2>
              </div>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">
                    API Key
                  </label>
                  <input
                    type="text"
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    className="w-full px-3 py-2 bg-background border border-border rounded-lg text-foreground placeholder-foreground-muted focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-colors"
                    placeholder="Get your API key from the dashboard after connecting your wallet"
                  />
                  <p className="text-xs text-foreground-muted mt-1">
                    Get your API key from the dashboard after connecting your wallet
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">
                    Amount (in microSTX)
                  </label>
                  <input
                    type="number"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full px-3 py-2 bg-background border border-border rounded-lg text-foreground placeholder-foreground-muted focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-colors"
                  />
                  <div className="flex justify-between text-xs text-foreground-muted mt-1">
                    <span>= {(parseInt(amount) / 1000000).toFixed(6)} STX</span>
                    <div className="space-x-2">
                      <button 
                        onClick={() => setAmount('10000000')} 
                        className="hover:text-primary transition-colors"
                      >
                        10 STX
                      </button>
                      <button 
                        onClick={() => setAmount('50000000')} 
                        className="hover:text-primary transition-colors"
                      >
                        50 STX (500 tokens)
                      </button>
                      <button 
                        onClick={() => setAmount('100000000')} 
                        className="hover:text-primary transition-colors"
                      >
                        100 STX
                      </button>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">
                    Description
                  </label>
                  <input
                    type="text"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full px-3 py-2 bg-background border border-border rounded-lg text-foreground placeholder-foreground-muted focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-colors"
                  />
                </div>
              </div>
            </div>

            {/* React Code */}
            <div className="bg-background-secondary border border-border rounded-xl overflow-hidden shadow-soft">
              <div className="flex items-center justify-between px-6 py-4 border-b border-border">
                <div className="flex items-center">
                  <span className="text-xl mr-3">📝</span>
                  <h2 className="text-lg font-semibold text-foreground">React Code</h2>
                </div>
                <button
                  onClick={() => copyToClipboard(reactCode)}
                  className="text-primary hover:text-primary-dark transition-colors text-sm font-medium"
                >
                  Copy Code
                </button>
              </div>
              
              <div className="p-6">
                <pre className="text-sm text-foreground bg-background border border-border rounded-lg p-4 overflow-x-auto">
                  <code>{reactCode}</code>
                </pre>
              </div>
            </div>

            {/* Installation */}
            <div className="bg-background-secondary border border-border rounded-xl p-6 shadow-soft">
              <div className="flex items-center mb-4">
                <span className="text-xl mr-3">📦</span>
                <h2 className="text-lg font-semibold text-foreground">Installation</h2>
              </div>
              
              <div className="space-y-4">
                <div>
                  <p className="text-sm text-foreground-muted mb-2">Install the package:</p>
                  <div className="flex items-center bg-background border border-border rounded-lg p-3">
                    <code className="text-sm text-foreground flex-1 font-mono">{installCode}</code>
                    <button
                      onClick={() => copyToClipboard(installCode)}
                      className="ml-3 text-primary hover:text-primary-dark transition-colors"
                    >
                      📋
                    </button>
                  </div>
                </div>

                <div>
                  <p className="text-sm text-foreground-muted mb-2">Import and use:</p>
                  <div className="flex items-center bg-background border border-border rounded-lg p-3">
                    <code className="text-sm text-foreground flex-1 font-mono">{importCode}</code>
                    <button
                      onClick={() => copyToClipboard(importCode)}
                      className="ml-3 text-primary hover:text-primary-dark transition-colors"
                    >
                      📋
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Live Preview */}
          <div className="space-y-6">
            <div className="bg-background-secondary border border-border rounded-xl p-6 shadow-soft">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center">
                  <span className="text-xl mr-3">🚀</span>
                  <div>
                    <h2 className="text-lg font-semibold text-foreground">Live Preview</h2>
                    <p className="text-sm text-foreground-muted">
                      {showLiveComponent 
                        ? 'Real STXPayment component - connect your wallet to test actual payments!'
                        : 'Mock preview showing the component design'
                      }
                    </p>
                  </div>
                </div>
                
                <div className="flex items-center bg-background border border-border rounded-lg p-1">
                  <button
                    onClick={() => setShowLiveComponent(false)}
                    className={`px-3 py-1 text-sm font-medium rounded transition-colors ${
                      !showLiveComponent 
                        ? 'bg-primary text-white' 
                        : 'text-foreground-muted hover:text-foreground'
                    }`}
                  >
                    Mock
                  </button>
                  <button
                    onClick={() => setShowLiveComponent(true)}
                    className={`px-3 py-1 text-sm font-medium rounded transition-colors ${
                      showLiveComponent 
                        ? 'bg-primary text-white' 
                        : 'text-foreground-muted hover:text-foreground'
                    }`}
                  >
                    Live
                  </button>
                </div>
              </div>
              
              <div className="bg-background border border-border rounded-xl p-6">
                <div className="max-w-sm mx-auto">
                  {showLiveComponent ? (
                    /* Real STXPayment Component */
                    <STXPayment
                      apiKey={apiKey}
                      amount={parseInt(amount)}
                      description={description}
                      onSuccess={(paymentId, transactionId) => {
                        console.log('Payment successful!', { paymentId, transactionId });
                        const toast = document.createElement('div');
                        toast.textContent = `Payment successful! ID: ${paymentId}`;
                        toast.className = 'fixed top-4 right-4 bg-success text-white px-4 py-2 rounded-lg shadow-medium z-50';
                        document.body.appendChild(toast);
                        setTimeout(() => document.body.removeChild(toast), 5000);
                      }}
                      onError={(error) => {
                        console.error('Payment failed:', error);
                        const toast = document.createElement('div');
                        toast.textContent = `Payment failed: ${error.message || error}`;
                        toast.className = 'fixed top-4 right-4 bg-error text-white px-4 py-2 rounded-lg shadow-medium z-50';
                        document.body.appendChild(toast);
                        setTimeout(() => document.body.removeChild(toast), 5000);
                      }}
                      onConnect={(address) => {
                        console.log('Wallet connected:', address);
                        const toast = document.createElement('div');
                        toast.textContent = `Wallet connected: ${address.slice(0, 6)}...${address.slice(-4)}`;
                        toast.className = 'fixed top-4 right-4 bg-primary text-white px-4 py-2 rounded-lg shadow-medium z-50';
                        document.body.appendChild(toast);
                        setTimeout(() => document.body.removeChild(toast), 3000);
                      }}
                    />
                  ) : (
                    /* Mock Payment Widget */
                    <div className="bg-background-secondary border border-border rounded-lg p-6 shadow-soft">
                      <div className="flex items-center justify-between mb-4">
                        <h3 className="font-semibold text-foreground">{description}</h3>
                        <span className="text-sm text-foreground-muted">{(parseInt(amount) / 1000000).toFixed(6)} STX</span>
                      </div>
                      
                      <div className="space-y-3 mb-6">
                        <div className="flex justify-between text-sm">
                          <span className="text-foreground-muted">Amount:</span>
                          <span className="text-foreground">{(parseInt(amount) / 1000000).toFixed(6)} STX</span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-foreground-muted">Platform fee (2.5%):</span>
                          <span className="text-foreground">{(parseInt(amount) * 0.025 / 1000000).toFixed(6)} STX</span>
                        </div>
                        <div className="border-t border-border pt-2 flex justify-between font-medium">
                          <span className="text-foreground">Total:</span>
                          <span className="text-foreground">{(parseInt(amount) * 1.025 / 1000000).toFixed(6)} STX</span>
                        </div>
                      </div>
                      
                      <div className="space-y-3">
                        <div className="flex items-center text-sm text-success">
                          <span className="w-2 h-2 bg-success rounded-full mr-2"></span>
                          Wallet Connected (Mock)
                        </div>
                        <div className="text-xs text-foreground-muted">ST3NBRSFKX...QM4QT</div>
                        <div className="text-xs text-foreground-muted">Balance: 50.000000 STX</div>
                      </div>
                      
                      <button 
                        className="w-full bg-primary text-white py-3 rounded-lg font-medium hover:bg-primary-dark transition-colors mt-4"
                        onClick={() => {
                          const toast = document.createElement('div');
                          toast.textContent = 'This is a mock preview. Switch to "Live" mode to test real payments!';
                          toast.className = 'fixed top-4 right-4 bg-warning text-white px-4 py-2 rounded-lg shadow-medium z-50';
                          document.body.appendChild(toast);
                          setTimeout(() => document.body.removeChild(toast), 3000);
                        }}
                      >
                        Pay {(parseInt(amount) / 1000000).toFixed(6)} STX
                      </button>
                      
                      <p className="text-xs text-foreground-muted text-center mt-3">
                        Secured by Stacks blockchain
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Event Callbacks */}
            <div className="bg-background-secondary border border-border rounded-xl p-6 shadow-soft">
              <div className="flex items-center mb-4">
                <span className="text-xl mr-3">🔔</span>
                <h2 className="text-lg font-semibold text-foreground">Event Callbacks</h2>
              </div>
              
              <div className="space-y-3">
                <div className="flex items-center p-3 bg-success/10 border border-success/20 rounded-lg">
                  <div className="w-2 h-2 bg-success rounded-full mr-3"></div>
                  <div>
                    <div className="text-sm font-medium text-success">onSuccess</div>
                    <div className="text-xs text-foreground-muted">Called when payment completes successfully</div>
                  </div>
                </div>
                
                <div className="flex items-center p-3 bg-error/10 border border-error/20 rounded-lg">
                  <div className="w-2 h-2 bg-error rounded-full mr-3"></div>
                  <div>
                    <div className="text-sm font-medium text-error">onError</div>
                    <div className="text-xs text-foreground-muted">Called when payment fails or encounters an error</div>
                  </div>
                </div>
                
                <div className="flex items-center p-3 bg-primary/10 border border-primary/20 rounded-lg">
                  <div className="w-2 h-2 bg-primary rounded-full mr-3"></div>
                  <div>
                    <div className="text-sm font-medium text-primary">onConnect</div>
                    <div className="text-xs text-foreground-muted">Called when user connects their wallet</div>
                  </div>
                </div>
              </div>
              
              <div className="mt-4 p-3 bg-warning/10 border border-warning/20 rounded-lg">
                <div className="text-sm font-medium text-warning mb-1">💡 Tip</div>
                <div className="text-xs text-foreground-muted">
                  Open your browser's developer console to see the event logs when testing the component.
                </div>
              </div>
            </div>

            {/* Props Documentation */}
            <div className="bg-background-secondary border border-border rounded-xl p-6 shadow-soft">
              <div className="flex items-center mb-4">
                <span className="text-xl mr-3">📚</span>
                <h2 className="text-lg font-semibold text-foreground">Props Documentation</h2>
              </div>
              
              <div className="space-y-4 text-sm">
                <div>
                  <div className="font-medium text-foreground mb-1">apiKey <span className="text-error">*</span></div>
                  <div className="text-foreground-muted">Your Lumino API key (get from dashboard)</div>
                </div>
                
                <div>
                  <div className="font-medium text-foreground mb-1">amount <span className="text-error">*</span></div>
                  <div className="text-foreground-muted">Payment amount in microSTX (1 STX = 1,000,000 microSTX)</div>
                </div>
                
                <div>
                  <div className="font-medium text-foreground mb-1">description <span className="text-error">*</span></div>
                  <div className="text-foreground-muted">Description of what the payment is for</div>
                </div>
                
                <div>
                  <div className="font-medium text-foreground mb-1">merchantAddress <span className="text-error">*</span></div>
                  <div className="text-foreground-muted">Stacks address that will receive the payment</div>
                </div>
                
                <div>
                  <div className="font-medium text-foreground mb-1">onSuccess</div>
                  <div className="text-foreground-muted">Callback function called on successful payment</div>
                </div>
                
                <div>
                  <div className="font-medium text-foreground mb-1">onError</div>
                  <div className="text-foreground-muted">Callback function called on payment error</div>
                </div>
                
                <div>
                  <div className="font-medium text-foreground mb-1">onConnect</div>
                  <div className="text-foreground-muted">Callback function called when wallet connects</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}