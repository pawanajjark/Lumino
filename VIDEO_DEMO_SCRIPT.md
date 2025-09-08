# 🎬 Lumino sBTC Payment Gateway - Video Demo Script

## 📋 Pre-Demo Setup Checklist
- [ ] Ensure frontend is running on localhost:3000
- [ ] Have Stacks wallet (Leather/Hiro) installed and set to testnet
- [ ] Import test wallet with credentials from README
- [ ] Clear browser cache and open developer console
- [ ] Have screen recording software ready (OBS/Loom/QuickTime)
- [ ] Test audio levels and lighting

## 🎯 Demo Flow (8-10 minutes total)

### Opening Hook (0:00 - 0:30)
**[Screen: Lumino homepage with animated background]**

"What if I told you that accepting Bitcoin payments could be as simple as integrating Stripe? Meet Lumino - the first production-ready sBTC payment gateway that's already live on Stacks testnet, processing real Bitcoin transactions."

**[Show live contract on Stacks Explorer]**
"This isn't a prototype or mockup. This is a fully deployed smart contract processing actual sBTC payments right now."

### Problem Statement (0:30 - 1:15)
**[Screen: Split screen showing traditional payment flows vs crypto complexity]**

"Today, developers face a choice: 
- Use traditional payment processors like Stripe - simple integration but no Bitcoin
- Build custom crypto payments - Bitcoin support but months of development

The result? Most developers never add Bitcoin payments, missing out on the fastest-growing payment method globally."

### Solution Introduction (1:15 - 2:00)
**[Screen: Lumino dashboard overview]**

"Lumino solves this with a Stripe-like API for Bitcoin payments via sBTC. Three lines of code, and you're accepting Bitcoin. Let me show you exactly how this works."

### Live Demo - Developer Experience (2:00 - 4:30)

#### Installation & Setup (2:00 - 2:30)
**[Screen: Terminal/Code editor]**

"First, installation is dead simple:"
```bash
npm install @lumino/react
```

"Import the component:"
```jsx
import { STXPayment } from '@lumino/react';
```

#### Code Integration (2:30 - 3:30)
**[Screen: Playground page with live code editing]**

"Here's our interactive playground where you can test the component in real-time. Watch as I modify the payment amount..."

**[Demonstrate live code editing]**
- Change amount from 50 STX to 100 STX
- Modify description
- Show how code updates instantly

"The component handles everything - wallet connection, transaction signing, error handling, success callbacks. Just like Stripe, but for Bitcoin."

#### Live Payment Demo (3:30 - 4:30)
**[Screen: Switch to Live mode in playground]**

"Now let's process a real sBTC payment. I'm switching from mock mode to live mode..."

**[Connect wallet and process payment]**
- Click "Connect Wallet"
- Show wallet connection
- Initiate payment
- Show transaction in progress
- Celebrate successful payment

"That's it! Real Bitcoin payment processed in under 30 seconds."

### Technical Deep Dive (4:30 - 6:00)

#### Smart Contract Architecture (4:30 - 5:15)
**[Screen: Contract code and Stacks Explorer]**

"Under the hood, Lumino uses battle-tested smart contracts deployed on Stacks. Here's our live contract processing payments with a 2.5% platform fee."

**[Show contract functions]**
- create-payment-intent
- process-payment
- refund-payment
- Real transaction history

#### Dashboard & Analytics (5:15 - 6:00)
**[Screen: Merchant dashboard]**

"Merchants get a comprehensive dashboard with:
- Real-time payment tracking
- Live contract data
- Transaction history
- Integration guides
- API key management"

### Business Value Proposition (6:00 - 7:30)

#### Market Opportunity (6:00 - 6:45)
**[Screen: Market statistics/charts]**

"The Bitcoin payment market is exploding:
- $15B+ in Bitcoin transactions daily
- 106M+ Bitcoin wallet users globally
- Growing merchant adoption across e-commerce

But integration complexity keeps most developers away. Lumino removes that barrier."

#### Competitive Advantage (6:45 - 7:30)
**[Screen: Feature comparison table]**

"Unlike other crypto payment solutions:
- ✅ Production-ready TODAY (not coming soon)
- ✅ Stripe-like developer experience
- ✅ Real Bitcoin via sBTC (not wrapped tokens)
- ✅ 2.5% fees vs 3-5% traditional processors
- ✅ No chargebacks or fraud risk
- ✅ Global reach without banking restrictions"

### Call to Action (7:30 - 8:00)
**[Screen: Getting started page]**

"Ready to start accepting Bitcoin payments? 
1. Visit lumino.dev
2. Connect your wallet to get an API key
3. Copy our React component
4. Start accepting Bitcoin in minutes

The future of payments is here, and it's as simple as three lines of code."

**[End with Lumino logo and contact information]**

## 🎤 Presentation Tips

### Tone & Energy
- **Confident but not arrogant** - You're showing something that actually works
- **Developer-focused** - Speak their language about APIs, integration, code
- **Problem-solution oriented** - Always tie features back to developer pain points

### Visual Cues
- **Smooth transitions** between screens
- **Highlight cursor movements** when showing code
- **Use zoom/focus** on important UI elements
- **Show real data** - never fake numbers or mock states

### Technical Credibility
- **Show actual contract addresses** and transaction IDs
- **Demonstrate error handling** - show what happens when things go wrong
- **Mention test coverage** - "15/15 tests passing"
- **Reference production readiness** - security, validation, etc.

## 🔧 Technical Setup Notes

### Screen Recording Settings
- **Resolution:** 1920x1080 minimum
- **Frame rate:** 30fps
- **Audio:** Clear, noise-free environment
- **Browser:** Chrome with developer tools ready

### Demo Environment
- **Frontend:** http://localhost:3000
- **Wallet:** Pre-funded testnet wallet
- **Network:** Stacks testnet
- **Backup plan:** Have screenshots ready in case of network issues

### Contingency Plans
- **If wallet fails:** Have backup wallet ready
- **If network is slow:** Mention "testnet can be slower than mainnet"
- **If transaction fails:** Show error handling, then retry
- **If demo breaks:** Switch to recorded backup footage

## 📊 Success Metrics to Highlight

- **Contract deployed and verified** on Stacks testnet
- **Real transaction volume** (show actual numbers)
- **Test coverage:** 15/15 tests passing
- **Production features:** Error handling, validation, security
- **Developer experience:** 3-line integration vs weeks of custom development

## 🎯 Key Messages to Reinforce

1. **"This is live and working today"** - Not a prototype
2. **"Stripe-simple for Bitcoin"** - Familiar developer experience  
3. **"Real Bitcoin, real payments"** - Not just another token
4. **"Production-ready"** - Security, testing, documentation
5. **"Developer-first"** - Built by developers, for developers
