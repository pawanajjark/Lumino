# 🚀 Deployment Guide - Real sBTC Testing

## 🎯 Quick Setup for Real Testing

### 1. **Choose Your Network**

Edit `contracts/contracts/payment-gateway.clar` line 23:

```clarity
;; For TESTNET (recommended for testing):
(define-constant SBTC_TOKEN 'ST1F7QA2MDF17S807EPA36TSS8AMEFY4KA9TVGWXT.sbtc-token)

;; For DEVNET:  
(define-constant SBTC_TOKEN 'SM3VDXK3WZZSA84XXFKAFAF15NNZX32CTSG82JFQ4.sbtc-token)

;; For MAINNET (production):
(define-constant SBTC_TOKEN 'SM3KJBA4RZ7Z20KD2HBXNSXVPCR1D3CRAV6Q05MKT.sbtc-token)
```

### 2. **Get Real sBTC for Testing**

#### **Testnet sBTC (Recommended)**
```bash
# 1. Get testnet STX from faucet
curl -X POST "https://api.testnet.hiro.so/extended/v1/faucets/stx"

# 2. Use the sBTC Bridge to convert testnet BTC → sBTC
# Visit: https://bridge.sbtc.tech (testnet mode)

# 3. Or use the sBTC faucet if available
curl -X POST "https://api.testnet.hiro.so/extended/v1/faucets/sbtc"
```

### 3. **Deploy to Testnet**

```bash
cd contracts

# Deploy with real sBTC contract
clarinet deployments generate --testnet
clarinet deployments apply -p deployments/default.testnet-plan.yaml
```

## 🔍 **How to Verify Real sBTC**

### Check sBTC Balance
```bash
# Check your sBTC balance on testnet
curl "https://api.testnet.hiro.so/extended/v1/tokens/ST1F7QA2MDF17S807EPA36TSS8AMEFY4KA9TVGWXT.sbtc-token::sbtc/balances/YOUR_ADDRESS"
```

### Test Real Payment
```javascript
// Your payment widget will now use REAL sBTC!
<PrismCheckout 
  apiKey="pk_live_abc123"
  amount={1000000}  // 0.01 real sBTC (backed by Bitcoin!)
  description="Test Real Payment"
/>
```

## 🚨 **IMPORTANT: Real vs Mock**

| Feature | Mock sBTC | Real sBTC |
|---------|-----------|-----------|
| **Backed by** | Nothing (fake) | Real Bitcoin |
| **Network** | Local only | Testnet/Mainnet |
| **Value** | $0 | Real Bitcoin value |
| **Testing** | Development | Production-ready |
| **Transfers** | Simulated | Blockchain transactions |

## 🔧 **Network Configuration**

### Current Setup Detection
Your system will automatically detect:
- **Local development** → Mock sBTC (safe for testing)
- **Testnet deployment** → Real sBTC (real testing)
- **Mainnet deployment** → Real sBTC (production)

### Manual Override
If you need to force a specific configuration:

```clarity
;; In payment-gateway.clar, change line 23:
(define-constant SBTC_TOKEN 'ST1F7QA2MDF17S807EPA36TSS8AMEFY4KA9TVGWXT.sbtc-token)
```

## ✅ **Testing Checklist**

- [ ] Update sBTC contract address in payment-gateway.clar
- [ ] Get real testnet sBTC 
- [ ] Deploy contract to testnet
- [ ] Test payment with real wallet
- [ ] Verify sBTC transfers in explorer
- [ ] Check merchant receives correct amount (97.5%)
- [ ] Verify platform fee collection (2.5%)

## 🔗 **Useful Links**

- **sBTC Bridge**: https://bridge.sbtc.tech
- **Testnet Explorer**: https://explorer.hiro.so/?chain=testnet  
- **sBTC Docs**: https://docs.stacks.co/guides-and-tutorials/sbtc
- **Stacks Faucet**: https://api.testnet.hiro.so/extended/v1/faucets/stx

## 💡 **Why This Matters**

Using **real sBTC** means:
- ✅ Real Bitcoin value backing your payments
- ✅ Real blockchain transactions  
- ✅ Real testing of your payment flow
- ✅ Confidence in production readiness
- ✅ Actual revenue from platform fees

**Mock sBTC is worthless** - it's just numbers in a database. **Real sBTC is backed by Bitcoin** and has real value!
