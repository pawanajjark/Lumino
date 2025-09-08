# 🌟 Lumino STX Payment Gateway

> **✅ LIVE ON STACKS TESTNET** - A production-ready, Stripe-like payment gateway for accepting STX payments on the Stacks blockchain with a powerful React SDK.

![Lumino STX Gateway](https://img.shields.io/badge/Status-Live%20on%20Testnet-brightgreen) ![SDK](https://img.shields.io/badge/SDK-React%20Ready-blue) ![Tests](https://img.shields.io/badge/Tests-15%2F15%20Passing-brightgreen)

## 🚀 Live System Status

**Contract Address:** `ST2T5QMZ2AS5N2P6V0S51EVYVKV32QD44DR9T3FRR.payment-gateway`  
**Transaction ID:** `0xf3070e76b058f9f5da9d271d23d44c1586cffc3a41553b63490d6d40b7215c83`  
**SDK Package:** `@lumino/stx-sdk`  
**Platform Fee:** 2.5%  
**Network:** Stacks Testnet  

## 🎬 Quick Start with SDK

```bash
# 1. Install the SDK in your React project
npm install @lumino/stx-sdk @stacks/connect @stacks/network @stacks/transactions

# 2. Use in your React component
import { STXPayment } from '@lumino/stx-sdk';

<STXPayment
  apiKey="your_lumino_api_key"
  amount={1000000} // 1 STX in microSTX
  description="Payment for premium service"
  onSuccess={(paymentId, txId) => console.log('Payment successful!')}
/>
```

## 🎮 Live Demo

```bash
# Try the full demo application
git clone <your-repo> lumino-stx-gateway
cd lumino-stx-gateway/frontend
npm install && npm run dev
# Visit http://localhost:3000
```

## ✨ Key Features

- 🎯 **React SDK** - Drop-in React components for STX payments
- ⚡ **Real STX Transfers** - Native Stacks token transactions
- 🎨 **Stripe-like Experience** - Familiar payment flow for developers
- 📱 **Zero Configuration** - Works out of the box with just an API key
- 🔗 **Easy Integration** - Single component integration in any React app
- 📊 **Live Dashboard** - Real-time payment monitoring and analytics
- 🔒 **Production Ready** - Comprehensive tests, security, and error handling
- 📚 **TypeScript Support** - Fully typed SDK with excellent DX

## 🏗️ Architecture

```
lumino/
├── sdk/                    # 🎯 React SDK Package
│   ├── src/
│   │   ├── components/           # STXPayment, LuminoProvider
│   │   ├── client/               # LuminoClient API wrapper
│   │   └── utils/                # Helper functions and types
│   └── package.json              # @lumino/stx-sdk
├── contracts/              # ✅ Deployed Smart Contracts
│   ├── payment-gateway.clar      # Main payment gateway (LIVE)
│   └── tests/                    # 15/15 tests passing
├── frontend/               # ✅ Demo & Dashboard Application
│   ├── src/app/
│   │   ├── api/                  # REST API endpoints
│   │   ├── dashboard/            # Merchant dashboard
│   │   ├── playground/           # SDK playground
│   │   └── docs/                 # Interactive documentation
└── README.md
```

## ⚛️ SDK Integration

```jsx
import { STXPayment } from '@lumino/stx-sdk';

function CheckoutPage() {
  return (
    <STXPayment
      apiKey="lum_7c335cb6d51ae8041d31a9e8a48b9f65"
      amount={1000000}  // 1 STX in microSTX
      description="Premium Plan Subscription"
      onSuccess={(paymentId, txId) => {
        console.log('Payment successful:', { paymentId, txId });
        // Handle success - redirect, update UI, etc.
      }}
      onError={(error) => {
        console.error('Payment failed:', error);
        // Handle error - show retry options, etc.
      }}
    />
  );
}
```

### Custom Button Example

```jsx
<STXPayment
  apiKey="your_api_key"
  amount={2500000} // 2.5 STX
  description="Custom payment"
>
  <button className="my-custom-button">
    Pay 2.5 STX
  </button>
</STXPayment>
```

## 🧪 Getting Started

### 1. Get Your API Key

1. Visit the [Lumino Dashboard](http://localhost:3000/dashboard)
2. Connect your Stacks wallet (testnet mode)
3. Copy your API key (starts with `lum_`)

### 2. Install the SDK

```bash
npm install @lumino/stx-sdk @stacks/connect @stacks/network @stacks/transactions
```

### 3. Add to Your React App

```jsx
import { STXPayment } from '@lumino/stx-sdk';

<STXPayment
  apiKey="your_api_key_here"
  amount={1000000} // 1 STX
  description="Test payment"
  onSuccess={(paymentId, txId) => {
    console.log('Payment successful!', { paymentId, txId });
  }}
/>
```

### 4. Test with Stacks Wallet

- Use Leather or Hiro wallet in testnet mode
- Get testnet STX from the [Stacks Faucet](https://explorer.hiro.so/sandbox/faucet)
- Process real STX transactions on testnet

### Contract Testing

```bash
cd contracts
npm install
npm test  # ✅ All 15 tests pass
```

## 📊 SDK Features

### STXPayment Component

| Prop | Type | Required | Description |
|------|------|----------|-------------|
| `apiKey` | `string` | ✅ | Your Lumino API key (starts with `lum_`) |
| `amount` | `number` | ✅ | Payment amount in microSTX (1 STX = 1,000,000 microSTX) |
| `description` | `string` | ❌ | Payment description |
| `onSuccess` | `(paymentId: number, txId: string) => void` | ❌ | Success callback |
| `onError` | `(error: string) => void` | ❌ | Error callback |
| `className` | `string` | ❌ | CSS class for styling |
| `children` | `ReactNode` | ❌ | Custom button content |

### LuminoClient API

```tsx
import { LuminoClient } from '@lumino/stx-sdk';

const client = new LuminoClient({
  apiKey: 'your_api_key',
  baseUrl: 'https://your-gateway.com', // optional
  testMode: true // optional
});

// Validate API key
const validation = await client.validateApiKey();

// Get payment data
const payments = await client.getPayments();

// Get contract info
const contractInfo = await client.getContractInfo();
```

## 💰 STX Amount Conversion

STX amounts are specified in microSTX (1 STX = 1,000,000 microSTX):

```tsx
// 0.1 STX
<STXPayment amount={100000} />

// 1 STX  
<STXPayment amount={1000000} />

// 2.5 STX
<STXPayment amount={2500000} />

// 10 STX
<STXPayment amount={10000000} />
```

## 🌐 Advanced Usage

### Provider Pattern

```tsx
import { LuminoProvider } from '@lumino/stx-sdk';

function App() {
  return (
    <LuminoProvider config={{ apiKey: 'your_api_key' }}>
      {/* Your app components */}
      <STXPayment amount={1000000} description="Subscription" />
    </LuminoProvider>
  );
}
```

## 🎨 Customization

### Custom Styling

```tsx
<STXPayment
  apiKey="your_api_key"
  amount={1000000}
  className="w-full max-w-md mx-auto"
>
  <button className="bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded">
    Pay with STX
  </button>
</STXPayment>
```

### Error Handling

```tsx
<STXPayment
  apiKey="your_api_key"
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

## 🔐 Security & Production

### ✅ Production Ready Features
- Comprehensive input validation and error handling
- Secure wallet integration via Stacks Connect
- No private key exposure in client-side code
- Rate limiting and API key validation
- TypeScript support for type safety
- Comprehensive test coverage (15/15 tests)

### Network Support
- ✅ **Stacks Testnet** (default)
- 🔄 **Stacks Mainnet** (coming soon)

### Requirements
- React 16.8+
- Stacks wallet (Leather, Hiro, etc.)
- Valid Lumino API key

## 🛠️ Development

### SDK Development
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

### Demo Application
```bash
cd frontend
npm install        # Install dependencies
npm run dev        # Start development server
npm run build      # Build for production
```

### Smart Contract Testing
```bash
cd contracts
npm install        # Install dependencies
npm test          # Run all tests (15/15 passing)
```

## 🔗 Contract Functions

The deployed contract provides these functions:

- `create-payment-intent` - Create new payment intents
- `process-payment` - Process STX transfers with fees
- `refund-payment` - Handle payment refunds
- `get-payment` - Query payment status
- `get-payment-by-reference` - Query by client reference
- `calculate-fee` - Calculate platform fees (2.5%)
- `get-platform-fee-rate` - Get current fee rate

## 📚 Resources

- **SDK Documentation:** Complete API reference in `/sdk/README.md`
- **Interactive Playground:** Available at `/playground` route
- **Live Examples:** Copy-paste code snippets with real examples
- **Dashboard:** Merchant dashboard at `/dashboard`
- **API Documentation:** Complete REST API docs at `/docs`

## 🔍 Links

- **Contract:** [View on Stacks Explorer](https://explorer.hiro.so/address/ST2T5QMZ2AS5N2P6V0S51EVYVKV32QD44DR9T3FRR.payment-gateway?chain=testnet)
- **Deployment TX:** [View Transaction](https://explorer.hiro.so/txid/0xf3070e76b058f9f5da9d271d23d44c1586cffc3a41553b63490d6d40b7215c83?chain=testnet)
- **NPM Package:** [@lumino/stx-sdk](https://www.npmjs.com/package/@lumino/stx-sdk)
- **Stacks Faucet:** [Get Testnet STX](https://explorer.hiro.so/sandbox/faucet)

## 🆘 Support

### Development Resources
- [📚 Stacks Documentation](https://docs.stacks.co)  
- [🔗 Stacks Connect Integration](https://docs.hiro.so/stacks/platform/guides/integrate-stacks-connect)
- [⚛️ React Documentation](https://react.dev)

### Community
- [💬 Stacks Discord](https://discord.gg/stacks)
- [🐛 GitHub Issues](https://github.com/your-org/lumino-stx-gateway/issues)
- [🔍 Stacks Explorer](https://explorer.hiro.so)

## 📈 System Status

| Component | Status | Details |
|-----------|---------|----------|
| React SDK | ✅ Ready | @lumino/stx-sdk package |
| Smart Contract | ✅ Live | Deployed on Stacks Testnet |
| Demo App | ✅ Running | Next.js application |
| APIs | ✅ Working | All endpoints functional |
| Tests | ✅ Passing | 15/15 tests pass |
| TypeScript | ✅ Full Support | Complete type definitions |
| Wallet Integration | ✅ Working | Stacks Connect integration |

---

## 🎉 Ready to Use

This is a **production-ready STX payment SDK** with:

- ✅ **React SDK** - Drop-in components for any React app
- ✅ **Live smart contract** deployed on Stacks Testnet
- ✅ **Working payment flow** with real STX transactions  
- ✅ **TypeScript support** - Full type safety and IntelliSense
- ✅ **Complete documentation** with interactive examples
- ✅ **Comprehensive testing** - all systems functional
- ✅ **Zero configuration** - Works with just an API key

**🚀 Start accepting STX payments as easily as Stripe!**

```bash
npm install @lumino/stx-sdk
```

---

*Built with ❤️ for the Stacks ecosystem - Making STX payments accessible to every developer.*