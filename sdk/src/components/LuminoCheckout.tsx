import React, { useState } from 'react';
import type { LuminoCheckoutProps, PaymentResult } from '../types';
import { LuminoClient } from '../client/LuminoClient';

export const LuminoCheckout: React.FC<LuminoCheckoutProps> = ({
  apiKey,
  amount,
  description,
  metadata,
  clientReferenceId,
  successUrl,
  cancelUrl,
  onSuccess,
  onError,
  onCancel,
  className = '',
  children
}) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>('');
  const [paymentStatus, setPaymentStatus] = useState<'idle' | 'creating' | 'redirecting'>('idle');

  const client = new LuminoClient({ apiKey });

  const handleCheckout = async () => {
    try {
      setLoading(true);
      setError('');
      setPaymentStatus('creating');

      // Create checkout session
      const session = await client.createCheckoutSession({
        amount,
        description,
        metadata: JSON.stringify(metadata || {}),
        client_reference_id: clientReferenceId,
        success_url: successUrl,
        cancel_url: cancelUrl
      });

      setPaymentStatus('redirecting');

      // Redirect to hosted checkout
      window.location.href = session.url;

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Payment failed';
      setError(errorMessage);
      setPaymentStatus('idle');
      onError?.(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    if (cancelUrl) {
      window.location.href = cancelUrl;
    } else {
      onCancel?.();
    }
  };

  if (children) {
    // Custom render function
    return (
      <div onClick={handleCheckout} className={className}>
        {children}
      </div>
    );
  }

  // Default button rendering
  return (
    <div className={`lumino-checkout ${className}`}>
      {error && (
        <div className="lumino-error" style={{ 
          color: '#ef4444', 
          marginBottom: '1rem', 
          padding: '0.5rem',
          border: '1px solid #ef4444',
          borderRadius: '4px',
          backgroundColor: '#fef2f2'
        }}>
          {error}
        </div>
      )}
      
      <button
        onClick={handleCheckout}
        disabled={loading}
        style={{
          backgroundColor: loading ? '#6b7280' : '#3b82f6',
          color: 'white',
          padding: '12px 24px',
          border: 'none',
          borderRadius: '6px',
          fontSize: '16px',
          fontWeight: '600',
          cursor: loading ? 'not-allowed' : 'pointer',
          width: '100%',
          transition: 'background-color 0.2s'
        }}
        onMouseOver={(e) => {
          if (!loading) e.currentTarget.style.backgroundColor = '#2563eb';
        }}
        onMouseOut={(e) => {
          if (!loading) e.currentTarget.style.backgroundColor = '#3b82f6';
        }}
      >
        {paymentStatus === 'creating' && '🔐 Creating secure checkout...'}
        {paymentStatus === 'redirecting' && '🚀 Redirecting to payment...'}
        {paymentStatus === 'idle' && `💰 Pay ${(amount / 100000000).toFixed(8)} sBTC`}
      </button>

      <div style={{ 
        textAlign: 'center', 
        marginTop: '0.5rem', 
        fontSize: '12px', 
        color: '#6b7280' 
      }}>
        🔒 Secured by Stacks blockchain • Powered by Lumino Gateway
      </div>
    </div>
  );
};
