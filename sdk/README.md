# @lumino/sbtc-sdk

> React SDK for Lumino sBTC Payment Gateway - The Stripe for sBTC

Accept Bitcoin payments as easily as Stripe with sBTC on the Stacks blockchain.

## Installation

```bash
npm install @lumino/sbtc-sdk
```

## Quick Start

### 1. Get Your API Keys

Sign up at [lumino-sbtc-gateway.vercel.app](https://lumino-sbtc-gateway.vercel.app) to get your API keys:

```bash
curl -X POST https://lumino-sbtc-gateway.vercel.app/api/merchants/signup \
  -H "Content-Type: application/json" \
  -d '{
    "email": "merchant@example.com",
    "businessName": "My Business", 
    "stacksAddress": "ST2T5QMZ2AS5N2P6V0S51EVYVKV32QD44DR9T3FRR"
  }'
```

### 2. Install and Use

```jsx
import { LuminoCheckout } from '@lumino/sbtc-sdk';

function CheckoutPage() {
  return (
    <LuminoCheckout
      apiKey="pk_live_your_publishable_key"
      amount={1000000} // 0.01 sBTC (amounts in satoshis)
      description="Premium Plan Subscription"
      onSuccess={(result) => {
        console.log('Payment successful!', result);
        // Redirect to success page
      }}
      onError={(error) => {
        console.error('Payment failed:', error);
        // Show error message
      }}
    />
  );
}
```

## API Reference

### `<LuminoCheckout>`

The main payment component for accepting sBTC payments.

#### Props

| Prop | Type | Required | Description |
|------|------|----------|-------------|
| `apiKey` | string | ✅ | Your publishable API key (starts with `pk_`) |
| `amount` | number | ✅ | Payment amount in satoshis (1 sBTC = 100,000,000 satoshis) |
| `description` | string | ✅ | Description of the payment |
| `metadata` | object | ❌ | Additional data to attach to the payment |
| `clientReferenceId` | string | ❌ | Your internal reference ID for this payment |
| `successUrl` | string | ❌ | URL to redirect to after successful payment |
| `cancelUrl` | string | ❌ | URL to redirect to if payment is cancelled |
| `onSuccess` | function | ❌ | Callback fired on successful payment |
| `onError` | function | ❌ | Callback fired on payment error |
| `onCancel` | function | ❌ | Callback fired if payment is cancelled |
| `className` | string | ❌ | CSS class name for styling |
| `children` | ReactNode | ❌ | Custom button content (renders as clickable element) |

### `LuminoClient`

Low-level client for API interactions.

```javascript
import { LuminoClient } from '@lumino/sbtc-sdk';

const client = new LuminoClient({
  apiKey: 'sk_live_your_secret_key' // Use secret key for server-side
});

// Create hosted checkout session
const session = await client.createCheckoutSession({
  amount: 1000000,
  description: 'Premium Plan',
  success_url: 'https://yoursite.com/success',
  cancel_url: 'https://yoursite.com/cancel'
});

// Redirect user to session.url
window.location.href = session.url;
```

## Examples

### Basic Payment Button

```jsx
import { LuminoCheckout } from '@lumino/sbtc-sdk';

function PaymentButton() {
  return (
    <LuminoCheckout
      apiKey="pk_live_abc123"
      amount={5000000} // 0.05 sBTC
      description="Digital Product"
      onSuccess={(result) => {
        alert(`Payment successful! ID: ${result.paymentId}`);
      }}
    />
  );
}
```

### Custom Styled Button

```jsx
import { LuminoCheckout } from '@lumino/sbtc-sdk';

function CustomPaymentButton() {
  return (
    <LuminoCheckout
      apiKey="pk_live_abc123"
      amount={2500000} // 0.025 sBTC  
      description="Premium Feature"
      className="my-payment-button"
    >
      <div className="custom-button">
        🚀 Unlock Premium Features
        <span className="price">0.025 sBTC</span>
      </div>
    </LuminoCheckout>
  );
}
```

### Server-side Checkout Session

```javascript
// Server-side (Node.js, Next.js API route, etc.)
import { LuminoClient } from '@lumino/sbtc-sdk';

const client = new LuminoClient({
  apiKey: process.env.LUMINO_SECRET_KEY
});

// Create checkout session
app.post('/create-checkout', async (req, res) => {
  try {
    const session = await client.createCheckoutSession({
      amount: req.body.amount,
      description: req.body.description,
      success_url: 'https://yoursite.com/success',
      cancel_url: 'https://yoursite.com/cancel',
      client_reference_id: req.body.orderId
    });
    
    res.json({ url: session.url });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
```

### Dynamic Pricing

```jsx
import { LuminoCheckout } from '@lumino/sbtc-sdk';
import { useState } from 'react';

function PricingPage() {
  const [selectedPlan, setSelectedPlan] = useState('basic');
  
  const plans = {
    basic: { amount: 1000000, description: 'Basic Plan - 1 month' },
    premium: { amount: 5000000, description: 'Premium Plan - 1 month' },
    enterprise: { amount: 10000000, description: 'Enterprise Plan - 1 month' }
  };

  return (
    <div>
      <select onChange={(e) => setSelectedPlan(e.target.value)}>
        <option value="basic">Basic - 0.01 sBTC</option>
        <option value="premium">Premium - 0.05 sBTC</option>
        <option value="enterprise">Enterprise - 0.1 sBTC</option>
      </select>
      
      <LuminoCheckout
        apiKey="pk_live_abc123"
        amount={plans[selectedPlan].amount}
        description={plans[selectedPlan].description}
        metadata={{ plan: selectedPlan }}
        onSuccess={(result) => {
          // Handle successful payment
          console.log('Plan activated:', selectedPlan);
        }}
      />
    </div>
  );
}
```

## Environment Setup

### Development (Testnet)

```javascript
import { LuminoClient } from '@lumino/sbtc-sdk';

const client = new LuminoClient({
  apiKey: 'pk_test_your_test_key',
  baseUrl: 'http://localhost:3000', // Local development
  testMode: true
});
```

### Production (Mainnet)

```javascript
import { LuminoClient } from '@lumino/sbtc-sdk';

const client = new LuminoClient({
  apiKey: 'pk_live_your_live_key',
  baseUrl: 'https://lumino-sbtc-gateway.vercel.app',
  testMode: false
});
```

## Error Handling

```jsx
import { LuminoCheckout } from '@lumino/sbtc-sdk';

function PaymentWithErrorHandling() {
  const handlePaymentError = (error) => {
    switch (error) {
      case 'Insufficient balance':
        alert('Please add more sBTC to your wallet');
        break;
      case 'User cancelled':
        // Handle cancellation
        break;
      default:
        alert(`Payment failed: ${error}`);
    }
  };

  return (
    <LuminoCheckout
      apiKey="pk_live_abc123"
      amount={1000000}
      description="Test Payment"
      onError={handlePaymentError}
    />
  );
}
```

## Webhooks

Listen for payment events on your server:

```javascript
// Example webhook handler
app.post('/webhooks/payment-confirmed', (req, res) => {
  const { 
    paymentId, 
    transactionId, 
    amount, 
    status,
    client_reference_id 
  } = req.body;
  
  if (status === 'succeeded') {
    // Payment was successful
    // Update your database, send confirmation email, etc.
    console.log(`Payment ${paymentId} succeeded for ${amount} satoshis`);
  }
  
  res.status(200).json({ received: true });
});
```

## TypeScript Support

Full TypeScript support included:

```typescript
import { LuminoCheckout, PaymentResult, LuminoConfig } from '@lumino/sbtc-sdk';

const handleSuccess = (result: PaymentResult) => {
  console.log('Payment ID:', result.paymentId);
  console.log('Transaction ID:', result.transactionId);
  console.log('Amount:', result.amount);
};

const config: LuminoConfig = {
  apiKey: 'pk_live_abc123',
  testMode: false
};
```

## Support

- 📖 [Documentation](https://lumino-sbtc-gateway.vercel.app/docs)
- 🐛 [Issues](https://github.com/your-org/lumino-sbtc-gateway/issues)  
- 💬 [Discord](https://discord.gg/stacks)

## License

MIT