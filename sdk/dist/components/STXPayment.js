"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.STXPayment = void 0;
const react_1 = __importStar(require("react"));
const transactions_1 = require("@stacks/transactions");
const connect_1 = require("@stacks/connect");
const network_1 = require("@stacks/network");
const LuminoProvider_1 = require("./LuminoProvider");
// Contract configuration
const CONTRACT_ADDRESS = 'STSK20J22GK8YK9Q2RE7S574HF6Y616AJ2N9CF6Z';
const CONTRACT_NAME = 'lumino-stx';
const network = new network_1.StacksTestnet();
const STXPayment = ({ apiKey, amount, description = 'STX Payment', onSuccess, onError, onConnect, className = '', children }) => {
    // Try to use context, but make it optional for backwards compatibility
    let luminoConfig;
    try {
        luminoConfig = (0, LuminoProvider_1.useLumino)();
    }
    catch (_a) {
        // Component is not wrapped in LuminoProvider
        luminoConfig = null;
    }
    // Use context values with fallbacks to props/defaults
    const effectiveApiKey = (luminoConfig === null || luminoConfig === void 0 ? void 0 : luminoConfig.apiKey) || apiKey;
    const baseUrl = (luminoConfig === null || luminoConfig === void 0 ? void 0 : luminoConfig.baseUrl) || 'https://lumino-stx-gateway.vercel.app';
    const [isConnected, setIsConnected] = (0, react_1.useState)(false);
    const [userAddress, setUserAddress] = (0, react_1.useState)('');
    const [merchantAddress, setMerchantAddress] = (0, react_1.useState)('');
    const [loading, setLoading] = (0, react_1.useState)(false);
    const [error, setError] = (0, react_1.useState)('');
    const [step, setStep] = (0, react_1.useState)('connect');
    const [paymentIntentId, setPaymentIntentId] = (0, react_1.useState)(null);
    // Validate API key and get merchant address
    (0, react_1.useEffect)(() => {
        if (effectiveApiKey) {
            validateApiKey();
        }
    }, [effectiveApiKey, baseUrl]);
    // Check wallet connection on mount
    (0, react_1.useEffect)(() => {
        checkWalletConnection();
    }, []);
    const validateApiKey = async () => {
        try {
            const response = await fetch(`${baseUrl}/api/auth`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ apiKey: effectiveApiKey }),
            });
            const data = await response.json();
            if (data.success && data.walletAddress) {
                setMerchantAddress(data.walletAddress);
            }
            else {
                setError('Invalid API key');
                onError === null || onError === void 0 ? void 0 : onError('Invalid API key');
            }
        }
        catch (error) {
            console.error('Error validating API key:', error);
            setError('Failed to validate API key');
            onError === null || onError === void 0 ? void 0 : onError('Failed to validate API key');
        }
    };
    const checkWalletConnection = async () => {
        try {
            const appConfig = new connect_1.AppConfig(['store_write', 'publish_data']);
            const userSession = new connect_1.UserSession({ appConfig });
            if (userSession.isUserSignedIn()) {
                const userData = userSession.loadUserData();
                const address = userData.profile.stxAddress.testnet;
                setIsConnected(true);
                setUserAddress(address);
                onConnect === null || onConnect === void 0 ? void 0 : onConnect(address);
            }
        }
        catch (error) {
            console.log('No wallet connected');
        }
    };
    const connectWallet = async () => {
        try {
            setLoading(true);
            setError('');
            (0, connect_1.showConnect)({
                appDetails: {
                    name: 'Lumino STX Payment',
                    icon: 'https://lumino-gateway.vercel.app/favicon.ico'
                },
                onFinish: (data) => {
                    var _a;
                    if ((_a = data === null || data === void 0 ? void 0 : data.userSession) === null || _a === void 0 ? void 0 : _a.loadUserData) {
                        const userData = data.userSession.loadUserData();
                        const address = userData.profile.stxAddress.testnet;
                        setIsConnected(true);
                        setUserAddress(address);
                        onConnect === null || onConnect === void 0 ? void 0 : onConnect(address);
                    }
                },
                onCancel: () => {
                    setError('Wallet connection cancelled');
                }
            });
        }
        catch (error) {
            console.error('Error connecting wallet:', error);
            setError('Failed to connect wallet');
            onError === null || onError === void 0 ? void 0 : onError('Failed to connect wallet');
        }
        finally {
            setLoading(false);
        }
    };
    const createPaymentIntent = async () => {
        if (!merchantAddress) {
            setError('Merchant address not found. Invalid API key.');
            return null;
        }
        try {
            const contractArgs = [
                transactions_1.Cl.principal(merchantAddress),
                transactions_1.Cl.uint(amount),
                transactions_1.Cl.stringAscii('STX'),
                transactions_1.Cl.stringUtf8(description),
                transactions_1.Cl.stringUtf8('{}')
            ];
            return new Promise((resolve) => {
                (0, connect_1.openContractCall)({
                    contractAddress: CONTRACT_ADDRESS,
                    contractName: CONTRACT_NAME,
                    functionName: 'create-payment-intent',
                    functionArgs: contractArgs,
                    network,
                    postConditions: [],
                    onFinish: (data) => {
                        console.log('✅ Payment intent created:', data.txId);
                        // Wait and get payment ID
                        setTimeout(async () => {
                            try {
                                const nextIdResult = await (0, transactions_1.callReadOnlyFunction)({
                                    contractAddress: CONTRACT_ADDRESS,
                                    contractName: CONTRACT_NAME,
                                    functionName: 'get-next-payment-id',
                                    functionArgs: [],
                                    network,
                                    senderAddress: CONTRACT_ADDRESS
                                });
                                const parsedResult = (0, transactions_1.cvToValue)(nextIdResult);
                                let nextId = typeof parsedResult === 'number' ? parsedResult : (parsedResult === null || parsedResult === void 0 ? void 0 : parsedResult.value) || 1;
                                if (nextId > 1) {
                                    const ourPaymentId = nextId - 1;
                                    setPaymentIntentId(ourPaymentId);
                                    console.log('🆔 Payment intent ID:', ourPaymentId);
                                    resolve(ourPaymentId);
                                }
                                else {
                                    const fallbackId = Date.now() % 10000;
                                    setPaymentIntentId(fallbackId);
                                    resolve(fallbackId);
                                }
                            }
                            catch (error) {
                                console.error('Error getting payment ID:', error);
                                const fallbackId = Date.now() % 10000;
                                setPaymentIntentId(fallbackId);
                                resolve(fallbackId);
                            }
                        }, 3000);
                    },
                    onCancel: () => {
                        resolve(null);
                    }
                });
            });
        }
        catch (error) {
            console.error('❌ Error creating payment intent:', error);
            setError('Failed to create payment intent');
            onError === null || onError === void 0 ? void 0 : onError('Failed to create payment intent');
            return null;
        }
    };
    const processPayment = async () => {
        setLoading(true);
        setStep('processing');
        setError('');
        try {
            let currentPaymentId = paymentIntentId;
            // If we don't have a payment intent ID, create one first
            if (!currentPaymentId) {
                console.log('🔄 No payment intent found, creating one first...');
                currentPaymentId = await createPaymentIntent();
                if (!currentPaymentId) {
                    throw new Error('Failed to create payment intent');
                }
            }
            // Now process the payment with the intent ID
            const contractArgs = [
                transactions_1.Cl.uint(currentPaymentId),
                transactions_1.Cl.principal(userAddress)
            ];
            console.log('💳 Processing payment with intent ID:', currentPaymentId);
            (0, connect_1.openContractCall)({
                contractAddress: CONTRACT_ADDRESS,
                contractName: CONTRACT_NAME,
                functionName: 'process-payment',
                functionArgs: contractArgs,
                network,
                postConditions: [],
                onFinish: (data) => {
                    console.log('✅ Payment successful!', data.txId);
                    setStep('success');
                    onSuccess === null || onSuccess === void 0 ? void 0 : onSuccess(currentPaymentId, data.txId);
                },
                onCancel: () => {
                    setError('Payment cancelled');
                    setStep('connect');
                }
            });
        }
        catch (error) {
            console.error('❌ Payment failed:', error);
            setError('Payment failed. Please try again.');
            setStep('connect');
            onError === null || onError === void 0 ? void 0 : onError('Payment failed');
        }
        finally {
            setLoading(false);
        }
    };
    const formatSTX = (microSTX) => {
        return (microSTX / 1000000).toFixed(6);
    };
    if (children) {
        // Custom render function
        return (react_1.default.createElement("div", { onClick: isConnected ? processPayment : connectWallet, className: className }, children));
    }
    // Default component rendering
    return (react_1.default.createElement("div", { className: `stx-payment ${className}`, style: { maxWidth: '400px', margin: '0 auto' } },
        error && (react_1.default.createElement("div", { style: {
                color: '#ef4444',
                marginBottom: '1rem',
                padding: '0.75rem',
                border: '1px solid #ef4444',
                borderRadius: '8px',
                backgroundColor: '#fef2f2',
                fontSize: '14px'
            } },
            "\u26A0\uFE0F ",
            error)),
        react_1.default.createElement("div", { style: {
                border: '1px solid #e5e7eb',
                borderRadius: '12px',
                padding: '1.5rem',
                backgroundColor: 'white',
                boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)'
            } },
            react_1.default.createElement("div", { style: { marginBottom: '1rem' } },
                react_1.default.createElement("h3", { style: { margin: '0 0 0.5rem 0', fontSize: '18px', fontWeight: '600' } }, "Pay with STX"),
                react_1.default.createElement("p", { style: { margin: '0', color: '#6b7280', fontSize: '14px' } }, description)),
            react_1.default.createElement("div", { style: {
                    marginBottom: '1.5rem',
                    padding: '1rem',
                    backgroundColor: '#f9fafb',
                    borderRadius: '8px',
                    border: '1px solid #e5e7eb'
                } },
                react_1.default.createElement("div", { style: { fontSize: '24px', fontWeight: '700', color: '#111827' } },
                    formatSTX(amount),
                    " STX"),
                react_1.default.createElement("div", { style: { fontSize: '12px', color: '#6b7280', marginTop: '4px' } },
                    "\u2248 $",
                    (parseFloat(formatSTX(amount)) * 2.5).toFixed(2),
                    " USD")),
            !isConnected ? (react_1.default.createElement("button", { onClick: connectWallet, disabled: loading, style: {
                    width: '100%',
                    padding: '12px 24px',
                    backgroundColor: loading ? '#9ca3af' : '#3b82f6',
                    color: 'white',
                    border: 'none',
                    borderRadius: '8px',
                    fontSize: '16px',
                    fontWeight: '600',
                    cursor: loading ? 'not-allowed' : 'pointer',
                    transition: 'all 0.2s'
                } }, loading ? '🔄 Connecting...' : '🔗 Connect Wallet')) : step === 'processing' ? (react_1.default.createElement("div", { style: { textAlign: 'center', padding: '2rem 0' } },
                react_1.default.createElement("div", { style: { fontSize: '48px', marginBottom: '1rem' } }, "\u23F3"),
                react_1.default.createElement("div", { style: { fontSize: '16px', fontWeight: '600', marginBottom: '0.5rem' } }, "Processing Payment..."),
                react_1.default.createElement("div", { style: { fontSize: '14px', color: '#6b7280' } }, "Please confirm the transaction in your wallet"))) : step === 'success' ? (react_1.default.createElement("div", { style: { textAlign: 'center', padding: '2rem 0' } },
                react_1.default.createElement("div", { style: { fontSize: '48px', marginBottom: '1rem' } }, "\u2705"),
                react_1.default.createElement("div", { style: { fontSize: '16px', fontWeight: '600', marginBottom: '0.5rem', color: '#059669' } }, "Payment Successful!"),
                react_1.default.createElement("div", { style: { fontSize: '14px', color: '#6b7280' } }, "Transaction confirmed on Stacks blockchain"))) : (react_1.default.createElement("button", { onClick: processPayment, disabled: loading || !merchantAddress, style: {
                    width: '100%',
                    padding: '12px 24px',
                    backgroundColor: loading || !merchantAddress ? '#9ca3af' : '#059669',
                    color: 'white',
                    border: 'none',
                    borderRadius: '8px',
                    fontSize: '16px',
                    fontWeight: '600',
                    cursor: loading || !merchantAddress ? 'not-allowed' : 'pointer',
                    transition: 'all 0.2s'
                } }, loading ? '🔄 Processing...' : `💰 Pay ${formatSTX(amount)} STX`)),
            isConnected && (react_1.default.createElement("div", { style: {
                    marginTop: '1rem',
                    fontSize: '12px',
                    color: '#6b7280',
                    textAlign: 'center'
                } },
                "Connected: ",
                userAddress.slice(0, 8),
                "...",
                userAddress.slice(-4)))),
        react_1.default.createElement("div", { style: {
                textAlign: 'center',
                marginTop: '1rem',
                fontSize: '12px',
                color: '#9ca3af'
            } }, "\uD83D\uDD12 Secured by Stacks blockchain \u2022 Powered by Lumino")));
};
exports.STXPayment = STXPayment;
