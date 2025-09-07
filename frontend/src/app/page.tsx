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

  const features = [
    {
      icon: '⚡',
      title: 'Lightning Fast Setup',
      description: 'Integrate STX payments in under 5 minutes with our simple widget. No blockchain knowledge required.'
    },
    {
      icon: '🔒',
      title: 'Secure & Reliable',
      description: 'Built on Stacks blockchain with enterprise-grade security. Your transactions are safe and verifiable.'
    },
    {
      icon: '🛠️',
      title: 'Developer First',
      description: 'Clean APIs, comprehensive docs, and excellent developer experience. Build exactly what you need.'
    }
  ];

  const stats = [
    { value: '2.5%', label: 'Transaction Fee', sublabel: 'Industry leading low fees' },
    { value: '<5min', label: 'Setup Time', sublabel: 'From signup to first payment' },
    { value: '100%', label: 'Uptime', sublabel: 'Built on Stacks blockchain' }
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Navigation */}
      <nav className="border-b border-border bg-background-secondary/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-3">
              <Image 
                src="/logo.png" 
                alt="Lumino Logo" 
                width={32} 
                height={32} 
                className="rounded-lg"
              />
              <div>
                <h1 className="text-xl font-semibold text-foreground">Lumino</h1>
                <span className="text-xs text-foreground-muted -mt-1 block">STX Payment Gateway</span>
              </div>
            </div>
            <div className="flex items-center space-x-6">
              <Link 
                href="/docs" 
                className="text-foreground-muted hover:text-foreground transition-colors text-sm font-medium"
              >
                Docs
              </Link>
              <Link 
                href="/playground" 
                className="text-foreground-muted hover:text-foreground transition-colors text-sm font-medium"
              >
                Playground
              </Link>
              {isConnected ? (
                <Link
                  href="/dashboard"
                  className="bg-primary text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-primary-dark transition-colors"
                >
                  Dashboard
                </Link>
              ) : (
                <button
                  onClick={connectWallet}
                  disabled={loading}
                  className="bg-primary text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-primary-dark transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? 'Connecting...' : 'Connect Wallet'}
                </button>
              )}
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24">
          <div className="text-center animate-fade-in">
            <div className="inline-flex items-center px-3 py-1 rounded-full bg-primary/10 text-primary text-sm font-medium mb-8">
              <span className="w-2 h-2 bg-primary rounded-full mr-2 animate-pulse"></span>
              Now live on Stacks Testnet
            </div>
            
            <h1 className="text-5xl md:text-6xl font-bold text-foreground mb-6 tracking-tight">
              Accept STX Payments
            </h1>
            <p className="text-xl text-foreground-muted mb-8 max-w-2xl mx-auto leading-relaxed">
              The most elegant way to integrate Stacks payments into your application. 
              Like Stripe, but for STX.
            </p>
            
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
              <button
                onClick={connectWallet}
                disabled={loading}
                className="bg-primary text-white px-8 py-3 rounded-lg font-medium hover:bg-primary-dark transition-all hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed shadow-medium"
              >
                {loading ? 'Connecting...' : 'Connect Wallet to Get Started'}
              </button>
              <Link
                href="/playground"
                className="text-foreground-muted hover:text-foreground transition-colors font-medium flex items-center"
              >
                Try Live Demo
                <svg className="w-4 h-4 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </Link>
            </div>
          </div>
        </div>

        {/* Subtle background decoration */}
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-primary/5 rounded-full blur-3xl -z-10"></div>
      </section>

      {/* Live Demo Widget */}
      <section className="py-16 bg-background-secondary">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12 animate-slide-up">
            <h2 className="text-3xl font-bold text-foreground mb-4">Live Payment Widget Demo</h2>
            <p className="text-foreground-muted">See how the payment component will look in your application. Connect a testnet wallet to test the full payment flow.</p>
          </div>
          
          <div className="grid lg:grid-cols-2 gap-8">
            {/* Code Example */}
            <div className="bg-background border border-border rounded-2xl overflow-hidden shadow-soft animate-scale-in">
              <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-background-secondary">
                <div className="flex items-center space-x-3">
                  <div className="flex space-x-1.5">
                    <div className="w-3 h-3 rounded-full bg-error"></div>
                    <div className="w-3 h-3 rounded-full bg-warning"></div>
                    <div className="w-3 h-3 rounded-full bg-success"></div>
                  </div>
                  <span className="text-sm font-medium text-foreground">PaymentWidget.jsx</span>
                </div>
                <button
                  onClick={() => {
                    const code = `<PaymentWidget
  amount={50000000} // 0.5 STX (500 tokens)
  description="Premium Plan Subscription"
  apiKey="your-api-key-here"
  onSuccess={(paymentId) => {
    console.log('Payment successful!', paymentId);
  }}
/>`;
                    navigator.clipboard.writeText(code);
                    const toast = document.createElement('div');
                    toast.textContent = 'Code copied to clipboard!';
                    toast.className = 'fixed top-4 right-4 bg-success text-white px-4 py-2 rounded-lg shadow-medium z-50 animate-slide-up';
                    document.body.appendChild(toast);
                    setTimeout(() => document.body.removeChild(toast), 2000);
                  }}
                  className="text-foreground-muted hover:text-foreground transition-colors text-sm"
                >
                  📋 Copy
                </button>
              </div>
              
              <div className="p-6 bg-gray-900 text-gray-100 font-mono text-sm overflow-x-auto">
                <pre className="whitespace-pre-wrap">
                  <code>
                    <span className="text-blue-400">&lt;PaymentWidget</span>{'\n'}
                    <span className="text-gray-300">  </span><span className="text-green-400">amount</span><span className="text-white">=</span><span className="text-yellow-300">&#123;50000000&#125;</span> <span className="text-gray-500">// 50 STX (500 tokens)</span>{'\n'}
                    <span className="text-gray-300">  </span><span className="text-green-400">description</span><span className="text-white">=</span><span className="text-yellow-300">"Premium Plan Subscription"</span>{'\n'}
                    <span className="text-gray-300">  </span><span className="text-green-400">merchantAddress</span><span className="text-white">=</span><span className="text-yellow-300">"ST1..."</span>{'\n'}
                    <span className="text-gray-300">  </span><span className="text-green-400">apiKey</span><span className="text-white">=</span><span className="text-yellow-300">"your-api-key-here"</span>{'\n'}
                    <span className="text-gray-300">  </span><span className="text-green-400">onSuccess</span><span className="text-white">=</span><span className="text-yellow-300">&#123;(paymentId) =&gt; &#123;</span>{'\n'}
                    <span className="text-gray-300">    </span><span className="text-purple-400">console</span><span className="text-white">.</span><span className="text-blue-400">log</span><span className="text-white">(</span><span className="text-yellow-300">'Payment successful!'</span><span className="text-white">, paymentId);</span>{'\n'}
                    <span className="text-gray-300">  </span><span className="text-yellow-300">&#125;&#125;</span>{'\n'}
                    <span className="text-blue-400">/&gt;</span>
                  </code>
                </pre>
              </div>
              
              <div className="px-6 py-4 bg-background-secondary border-t border-border">
                <div className="flex items-center space-x-4 text-xs text-foreground-muted">
                  <div className="flex items-center space-x-1">
                    <div className="w-2 h-2 bg-success rounded-full"></div>
                    <span>Auto-filled</span>
                  </div>
                  <div className="flex items-center space-x-1">
                    <div className="w-2 h-2 bg-primary rounded-full"></div>
                    <span>API Key & Merchant Address</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Live Preview */}
            <div className="bg-background border border-border rounded-2xl p-8 shadow-soft animate-scale-in">
              <div className="flex items-center mb-6">
                <span className="text-xl mr-3">🚀</span>
                <div>
                  <h3 className="text-lg font-semibold text-foreground">Live Preview</h3>
                  <p className="text-sm text-foreground-muted">This is how the component will look in your application</p>
                </div>
              </div>
              
              <div className="max-w-sm mx-auto">
                {/* Mock Payment Widget */}
                <div className="bg-background-secondary border border-border rounded-lg p-6 shadow-soft">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-semibold text-foreground">Premium Plan Subscription</h3>
                    <span className="text-sm text-foreground-muted">50.000000 STX</span>
                  </div>
                  
                  <div className="space-y-3 mb-6">
                    <div className="flex justify-between text-sm">
                      <span className="text-foreground-muted">Amount:</span>
                      <span className="text-foreground">50.000000 STX</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-foreground-muted">Platform fee (2.5%):</span>
                      <span className="text-foreground">1.250000 STX</span>
                    </div>
                    <div className="border-t border-border pt-2 flex justify-between font-medium">
                      <span className="text-foreground">Total:</span>
                      <span className="text-foreground">51.250000 STX</span>
                    </div>
                  </div>
                  
                  <div className="space-y-3 mb-4">
                    <div className="flex items-center text-sm text-success">
                      <span className="w-2 h-2 bg-success rounded-full mr-2"></span>
                      Wallet Connected
                    </div>
                    <div className="text-xs text-foreground-muted font-mono">ST3NBRSFKX...QM4QT</div>
                    <div className="text-xs text-foreground-muted">Balance: 50.000000 STX</div>
                  </div>
                  
                  <button className="w-full bg-primary text-white py-3 rounded-lg font-medium hover:bg-primary-dark transition-colors">
                    Pay 50.000000 STX
                  </button>
                  
                  <p className="text-xs text-foreground-muted text-center mt-3">
                    Secured by Stacks blockchain
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16 animate-fade-in">
            <h2 className="text-3xl font-bold text-foreground mb-4">
              Everything you need to accept STX payments
            </h2>
            <p className="text-foreground-muted max-w-2xl mx-auto">
              Built for developers, trusted by merchants. Get started in minutes, not hours.
            </p>
          </div>
          
          <div className="grid md:grid-cols-3 gap-8">
            {features.map((feature, index) => (
              <div 
                key={index}
                className="text-center p-6 rounded-xl bg-background-secondary border border-border hover:shadow-medium transition-all duration-300 hover:-translate-y-1 animate-slide-up"
                style={{ animationDelay: `${index * 0.1}s` }}
              >
                <div className="text-4xl mb-4">{feature.icon}</div>
                <h3 className="text-xl font-semibold text-foreground mb-3">{feature.title}</h3>
                <p className="text-foreground-muted leading-relaxed">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="py-16 bg-background-secondary">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-foreground mb-4">Why Choose Lumino?</h2>
          </div>
          
          <div className="grid md:grid-cols-3 gap-8">
            {stats.map((stat, index) => (
              <div 
                key={index}
                className="text-center p-8 rounded-xl bg-background border border-border animate-scale-in"
                style={{ animationDelay: `${index * 0.2}s` }}
              >
                <div className="text-4xl font-bold text-primary mb-2">{stat.value}</div>
                <div className="text-lg font-semibold text-foreground mb-1">{stat.label}</div>
                <div className="text-sm text-foreground-muted">{stat.sublabel}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="bg-background-secondary border border-border rounded-2xl p-12 shadow-soft animate-fade-in">
            <h2 className="text-3xl font-bold text-foreground mb-4">
              Ready to start accepting STX payments?
            </h2>
            <p className="text-foreground-muted mb-8 max-w-2xl mx-auto">
              Join the future of payments with Lumino. Get started in minutes, not hours.
            </p>
            
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <button
                onClick={connectWallet}
                disabled={loading}
                className="bg-primary text-white px-8 py-3 rounded-lg font-medium hover:bg-primary-dark transition-all hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed shadow-medium"
              >
                {loading ? 'Connecting...' : 'Get Started Now'}
              </button>
              <Link
                href="/docs"
                className="border border-border text-foreground px-8 py-3 rounded-lg font-medium hover:bg-background-secondary transition-colors"
              >
                View Documentation
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border bg-background-secondary py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row justify-between items-center">
            <div className="flex items-center space-x-3 mb-4 md:mb-0">
              <Image 
                src="/logo.png" 
                alt="Lumino Logo" 
                width={24} 
                height={24} 
                className="rounded"
              />
              <span className="font-semibold text-foreground">Lumino</span>
              <span className="text-foreground-muted text-sm">STX Payment Gateway</span>
            </div>
            <div className="text-sm text-foreground-muted">
              © 2024 Lumino. Built on Stacks blockchain.
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}