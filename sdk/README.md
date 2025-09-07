# @lumino/stx-sdk

React SDK for Lumino STX Payment Gateway - The Stripe for STX payments on Stacks blockchain.

## Installation

```bash
npm install @lumino/stx-sdk @stacks/connect @stacks/network @stacks/transactions
```

## Quick Start

```tsx
import { STXPayment } from '@lumino/stx-sdk';

function App() {
  return (
    <STXPayment
      apiKey="your_lumino_api_key"
      amount={1000000} // 1 STX in microSTX
      description="Payment for premium service"
      onSuccess={(paymentId, txId) => {
        console.log('Payment successful!', { paymentId, txId });
      }}
      onError={(error) => {
        console.error('Payment failed:', error);
      }}
    />
  );
}
```

## Getting Your API Key

1. Visit [Lumino Dashboard](https://lumino-stx-gateway.vercel.app)
2. Connect your Stacks wallet
3. Copy your API key from the dashboard

## Component Props

### STXPayment

| Prop | Type | Required | Description |
|------|------|----------|-------------|
| `apiKey` | `string` | ✅ | Your Lumino API key (starts with `lum_`) |
| `amount` | `number` | ✅ | Payment amount in microSTX (1 STX = 1,000,000 microSTX) |
| `description` | `string` | ❌ | Payment description (default: "STX Payment") |
| `onSuccess` | `(paymentId: number, txId: string) => void` | ❌ | Called when payment succeeds |
| `onError` | `(error: string) => void` | ❌ | Called when payment fails |
| `onConnect` | `(address: string) => void` | ❌ | Called when wallet connects |
| `className` | `string` | ❌ | CSS class for styling |
| `children` | `ReactNode` | ❌ | Custom render content |

## Examples

### Basic Payment

```tsx
<STXPayment
  apiKey="lum_7c335cb6d51ae8041d31a9e8a48b9f65"
  amount={1000000} // 1 STX
  description="Premium subscription"
  onSuccess={(paymentId, txId) => {
    // Handle successful payment
    window.location.href = '/success';
  }}
  onError={(error) => {
    // Handle payment error
    alert(`Payment failed: ${error}`);
  }}
/>
```

### Custom Button

```tsx
<STXPayment
  apiKey="lum_7c335cb6d51ae8041d31a9e8a48b9f65"
  amount={2500000} // 2.5 STX
  description="Custom payment"
>
  <button className="my-custom-button">
    Pay 2.5 STX
  </button>
</STXPayment>
```

### With Styling

```tsx
<STXPayment
  apiKey="lum_7c335cb6d51ae8041d31a9e8a48b9f65"
  amount={500000} // 0.5 STX
  description="Styled payment"
  className="w-full max-w-md mx-auto"
  onSuccess={(paymentId, txId) => {
    console.log('Payment completed:', paymentId);
  }}
/>
```

## Amount Conversion

STX amounts are specified in microSTX (1 STX = 1,000,000 microSTX):

```tsx
// 0.1 STX
amount={100000}

// 1 STX  
amount={1000000}

// 2.5 STX
amount={2500000}

// 10 STX
amount={10000000}
```

## Utility Classes

### LuminoClient

For advanced usage, you can use the `LuminoClient` class:

```tsx
import { LuminoClient } from '@lumino/stx-sdk';

const client = new LuminoClient({
  apiKey: 'your_api_key',
  baseUrl: 'https://lumino-stx-gateway.vercel.app', // optional
  testMode: true // optional
});

// Validate API key
const validation = await client.validateApiKey();

// Get payment data
const payments = await client.getPayments();

// Get contract info
const contractInfo = await client.getContractInfo();

// Get stats
const stats = await client.getStats();
```

### LuminoProvider

For app-wide configuration:

```tsx
import { LuminoProvider } from '@lumino/stx-sdk';

function App() {
  return (
    <LuminoProvider config={{ apiKey: 'your_api_key' }}>
      {/* Your app components */}
    </LuminoProvider>
  );
}
```

## TypeScript Support

The SDK is fully typed with TypeScript:

```tsx
import type { 
  STXPaymentProps, 
  PaymentResult, 
  PaymentIntent,
  ApiKeyValidationResponse 
} from '@lumino/stx-sdk';
```

## Network Support

Currently supports:
- ✅ **Stacks Testnet** (default)
- 🔄 **Stacks Mainnet** (coming soon)

## Requirements

- React 16.8+
- Stacks wallet (Leather, Hiro, etc.)
- Valid Lumino API key

## Error Handling

The component handles various error scenarios:

```tsx
<STXPayment
  apiKey="invalid_key"
  amount={1000000}
  onError={(error) => {
    switch (error) {
      case 'Invalid API key':
        // Handle invalid API key
        break;
      case 'Failed to connect wallet':
        // Handle wallet connection issues
        break;
      case 'Payment failed':
        // Handle payment failures
        break;
      default:
        // Handle other errors
    }
  }}
/>
```

## Development

```bash
# Clone the repository
git clone https://github.com/your-org/lumino-stx-gateway

# Install dependencies
cd sdk
npm install

# Build the package
npm run build

# Link for local development
npm link

# In your test project
npm link @lumino/stx-sdk
```

## Support

- 📚 [Documentation](https://lumino-stx-gateway.vercel.app/docs)
- 🎮 [Playground](https://lumino-stx-gateway.vercel.app/playground)
- 💬 [Discord](https://discord.gg/stacks)
- 🐛 [Issues](https://github.com/your-org/lumino-stx-gateway/issues)

## License

MIT License - see [LICENSE](LICENSE) file for details.

---

Built with ❤️ for the Stacks ecosystem