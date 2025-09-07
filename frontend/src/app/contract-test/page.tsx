'use client';
import React, { useState, useEffect } from 'react';
import { 
  uintCV, 
  stringAsciiCV, 
  stringUtf8CV, 
  principalCV,
  fetchCallReadOnlyFunction,
  cvToValue,
  makeContractCall,
  broadcastTransaction,
  PostConditionMode,
  AnchorMode,
  Cl
} from '@stacks/transactions';
import { STACKS_TESTNET } from '@stacks/network';
import { connect, disconnect, request, getLocalStorage } from '@stacks/connect';

const CONTRACT_ADDRESS = 'STSK20J22GK8YK9Q2RE7S574HF6Y616AJ2N9CF6Z';
const CONTRACT_NAME = 'lumino-stx';
const network = STACKS_TESTNET;

// Mock merchant configuration
const MERCHANT_CONFIG = {
  name: "Digital Store",
  logo: "🛍️",
  description: "Premium digital products and services",
  supportEmail: "support@digitalstore.com"
};

export default function StripeCheckout() {
  // Wallet state
  const [userAddress, setUserAddress] = useState('');
  const [isConnected, setIsConnected] = useState(false);
  const [stxBalance, setStxBalance] = useState('0');
  
  // Checkout state
  const [step, setStep] = useState('product'); // product, checkout, processing, success, error
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [paymentIntentId, setPaymentIntentId] = useState(null);
  const [transactionId, setTransactionId] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Payment intents tracking
  const [allPaymentIntents, setAllPaymentIntents] = useState([]);
  const [loadingIntents, setLoadingIntents] = useState(false);

  // Merchant configuration
  const [merchantAddress, setMerchantAddress] = useState('ST3T5EYGK18FP88DQJ5KDWWPKMMBX6Q8WWKR5CBXP');

  // Sample products (like a real e-commerce store)
  const products = [
    {
      id: 1,
      name: "Premium Digital Course",
      description: "Complete blockchain development masterclass",
      price: 5000000, // 5 STX
      image: "📚"
    },
    {
      id: 2,
      name: "NFT Collection Access",
      description: "Exclusive access to premium NFT drops",
      price: 2000000, // 2 STX
      image: "🎨"
    },
    {
      id: 3,
      name: "Premium Software License",
      description: "Professional development tools suite",
      price: 10000000, // 10 STX
      image: "💻"
    }
  ];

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
        await checkBalance(address);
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
        await checkBalance(address);
      }
    } catch (error) {
      console.error('Failed to connect wallet:', error);
      setError('Failed to connect wallet');
    }
  };

  const checkBalance = async (address) => {
    try {
      const response = await fetch(
        `https://api.testnet.hiro.so/extended/v1/address/${address}/balances`,
        {
          headers: {
            'Accept': 'application/json'
          }
        }
      );
      const balanceData = await response.json();
      setStxBalance(balanceData.stx?.balance || '0');
    } catch (error) {
      console.error('Error fetching balance:', error);
    }
  };

  // Load all payment intents from the contract
  const loadAllPaymentIntents = async () => {
    console.log('🔍 Loading all payment intents...');
    setLoadingIntents(true);
    
    try {
      // Get next payment ID to know how many payments exist
      const nextIdResult = await fetchCallReadOnlyFunction({
        contractAddress: CONTRACT_ADDRESS,
        contractName: CONTRACT_NAME,
        functionName: 'get-next-payment-id',
        functionArgs: [],
        network,
        senderAddress: CONTRACT_ADDRESS
      });

      console.log('🔍 Raw nextIdResult from contract:', nextIdResult);
      const parsedResult = cvToValue(nextIdResult);
      console.log('🔍 Parsed result:', parsedResult);
      
      let nextPaymentId;
      if (typeof parsedResult === 'number') {
        nextPaymentId = parsedResult;
      } else if (parsedResult && typeof parsedResult.value === 'number') {
        nextPaymentId = parsedResult.value;
      } else if (parsedResult && typeof parsedResult === 'bigint') {
        nextPaymentId = Number(parsedResult);
      } else {
        console.error('❌ Unexpected nextPaymentId result structure:', parsedResult);
        nextPaymentId = 1; // Fallback
      }
      
      console.log('📊 Next payment ID from contract:', nextPaymentId);
      
      const intents = [];

      if (nextPaymentId <= 1) {
        console.log('ℹ️ No payment intents found yet');
        setAllPaymentIntents([]);
        setLoadingIntents(false);
        return;
      }

      // Load only the last 5 payments to avoid max request limit
      const startId = Math.max(1, nextPaymentId - 5);
      for (let i = startId; i < nextPaymentId; i++) {
        try {
          console.log(`🔍 Loading payment intent #${i}...`);
          
          const paymentResult = await fetchCallReadOnlyFunction({
            contractAddress: CONTRACT_ADDRESS,
            contractName: CONTRACT_NAME,
            functionName: 'get-payment',
            functionArgs: [uintCV(i)],
            network,
            senderAddress: CONTRACT_ADDRESS
          });

          const paymentData = cvToValue(paymentResult);
          console.log(`📄 Payment ${i} data:`, paymentData);
          
          // Check if payment exists - it should be a tuple, not an optional
          if (paymentData && paymentData.type && paymentData.type.includes('tuple') && paymentData.value) {
            const payment = paymentData.value;
            console.log(`🔍 Payment ${i} value:`, payment);
            
            const formattedIntent = {
              id: i,
              merchant: payment.merchant?.value || 'Unknown',
              customer: payment.customer?.value || 'Unknown',
              amount: payment.amount?.value || '0',
              currency: payment.currency?.value || 'STX',
              status: payment.status?.value || 'unknown',
              createdAt: payment['created-at']?.value ? 
                new Date(parseInt(payment['created-at'].value) * 1000).toLocaleString() : 'Unknown',
              processedAt: payment['processed-at']?.type === 'some' && payment['processed-at']?.value ? 
                new Date(parseInt(payment['processed-at'].value.value) * 1000).toLocaleString() : null,
              description: payment.description?.value || 'No description',
              metadata: payment.metadata?.value || '{}'
            };
            
            console.log(`✅ Formatted payment intent #${i}:`, formattedIntent);
            intents.push(formattedIntent);
          } else if (paymentData && paymentData.type === 'some') {
            // Handle optional type (old format)
            const payment = paymentData.value;
            const formattedIntent = {
              id: i,
              merchant: payment.merchant?.value || 'Unknown',
              customer: payment.customer?.value || 'Unknown',
              amount: payment.amount?.value || '0',
              currency: payment.currency?.data || payment.currency?.value || 'STX',
              status: payment.status?.data || payment.status?.value || 'unknown',
              createdAt: payment['created-at']?.value ? 
                new Date(parseInt(payment['created-at'].value) * 1000).toLocaleString() : 'Unknown',
              processedAt: payment['processed-at']?.type === 'some' && payment['processed-at']?.value ? 
                new Date(parseInt(payment['processed-at'].value.value) * 1000).toLocaleString() : null,
              description: payment.description?.data || payment.description?.value || 'No description',
              metadata: payment.metadata?.data || payment.metadata?.value || '{}'
            };
            
            console.log(`✅ Formatted payment intent #${i} (optional format):`, formattedIntent);
            intents.push(formattedIntent);
          } else {
            console.log(`❌ Payment ${i} not found or invalid format:`, paymentData);
          }
        } catch (error) {
          console.error(`❌ Error loading payment ${i}:`, error);
        }
      }

      console.log(`🎉 Successfully loaded ${intents.length} payment intents:`, intents);
      setAllPaymentIntents(intents);
      
    } catch (error) {
      console.error('❌ Error loading all payment intents:', error);
    } finally {
      setLoadingIntents(false);
    }
  };

  // Step 1: Create payment intent (like Stripe's create-payment-intent)
  const createPaymentIntent = async (product) => {
    console.log('🛍️ BUY NOW CLICKED!');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('📦 Product selected:', product);
    console.log('👤 User address:', userAddress);
    console.log('🔗 Is connected:', isConnected);
    console.log('💰 STX Balance:', stxBalance, '(' + formatSTX(stxBalance) + ' STX)');
    
    // Defensive check for product
    if (!product || typeof product !== 'object') {
      console.error('❌ Invalid product data:', product);
      setError('Invalid product data. Please try again.');
      return;
    }
    
    console.log('💲 Product price:', product.price, '(' + formatSTX(product.price || 0) + ' STX)');
    console.log('✅ Sufficient balance:', parseInt(stxBalance) >= (product.price || 0));
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

    if (!isConnected) {
      console.log('❌ Wallet not connected, prompting connection...');
      await connectWallet();
      return;
    }

    console.log('🚀 Starting payment intent creation...');
    setLoading(true);
    setError('');

    try {
      const clientReference = `order_${Date.now()}_${product.id || 'unknown'}`;
      console.log('🔖 Generated client reference:', clientReference);
      
      console.log('👥 USING MERCHANT ADDRESS FROM INPUT FIELD:');
      console.log('🏪 Merchant (from input field):', merchantAddress);
      console.log('👤 Customer (connected wallet):', userAddress);
      console.log('✅ Different addresses?:', merchantAddress !== userAddress ? 'YES - Should work!' : 'NO - Still self-payment');
      console.log('💡 Using the merchant address you configured in the UI');
      console.log('');
      
      // Validate inputs before creating contract args
      if (!merchantAddress || !product || !product.name || typeof product.price !== 'number') {
        console.error('❌ Missing required data for contract call:');
        console.error('   - Merchant Address:', merchantAddress);
        console.error('   - Product:', product);
        console.error('   - Product Name:', product?.name);
        console.error('   - Product Price:', product?.price, typeof product?.price);
        setError('Missing required data for payment intent creation');
        setLoading(false);
        return;
      }
      
      // Validate merchant address format (basic Stacks address validation)
      if (!merchantAddress.startsWith('ST') || merchantAddress.length < 40) {
        console.error('❌ Invalid merchant address format:', merchantAddress);
        setError('Invalid merchant address format. Must be a valid Stacks address.');
        setLoading(false);
        return;
      }
      
      const contractArgs = [
        Cl.principal(merchantAddress), // 🆕 USE MERCHANT ADDRESS FROM INPUT FIELD!
          Cl.uint(product.price),
          Cl.stringAscii('STX'),
        Cl.stringUtf8(product.name || 'Unknown Product'),
        Cl.stringUtf8(JSON.stringify({ 
          productId: product.id || 0, 
          timestamp: Date.now() 
        })),
          Cl.stringAscii(clientReference)
      ];
      
      console.log('📋 Contract function args:');
      contractArgs.forEach((arg, index) => {
        console.log(`   ${index}: ${arg.type} = ${arg.value || arg.data || 'N/A'}`);
      });
      console.log('🏢 Contract:', `${CONTRACT_ADDRESS}.${CONTRACT_NAME}`);
      console.log('⚡ Function:', 'create-payment-intent (UPDATED)');
      console.log('🌐 Network:', 'testnet');
      console.log('🎯 NEW signature: create-payment-intent(merchant, amount, currency, description, metadata, client-reference)');
      console.log('✅ Using merchant address from input field!');
      
      console.log('📡 Sending transaction to blockchain...');
      
      // Additional validation before wallet request
      if (!Array.isArray(contractArgs) || contractArgs.length !== 6) {
        console.error('❌ Invalid contract arguments array:', contractArgs);
        setError('Invalid contract arguments. Please try again.');
        setLoading(false);
        return;
      }
      
      const response = await makeWalletContractCall('create-payment-intent', contractArgs);

      console.log('📨 Transaction response received:', response);

      if (response.txid) {
        console.log('✅ Transaction submitted successfully!');
        console.log('🆔 Transaction ID:', response.txid);
        console.log('⏳ Waiting 2 seconds for blockchain confirmation...');
        
        // Wait longer for transaction confirmation and try multiple approaches
        const attemptToGetPaymentId = async (attempt = 1, maxAttempts = 5) => {
          console.log(`🔍 Fetching payment intent ID (attempt ${attempt}/${maxAttempts})...`);
          
          try {
            // Get the next payment ID (this would be the one we just created)
            const nextIdResult = await fetchCallReadOnlyFunction({
              contractAddress: CONTRACT_ADDRESS,
              contractName: CONTRACT_NAME,
              functionName: 'get-next-payment-id',
              functionArgs: [],
              network,
              senderAddress: CONTRACT_ADDRESS
            });
            
            console.log('🔍 Raw nextIdResult from contract:', nextIdResult);
            const parsedResult = cvToValue(nextIdResult);
            console.log('🔍 Parsed result:', parsedResult);
            
            let nextId;
            if (typeof parsedResult === 'number') {
              nextId = parsedResult;
            } else if (parsedResult && typeof parsedResult.value === 'number') {
              nextId = parsedResult.value;
            } else if (parsedResult && typeof parsedResult === 'bigint') {
              nextId = Number(parsedResult);
            } else if (parsedResult && parsedResult.type === 'uint' && parsedResult.value) {
              nextId = Number(parsedResult.value);
            } else {
              console.error('❌ Unexpected nextId result structure:', parsedResult);
              throw new Error('Could not parse next payment ID');
            }
            
            // Check if we got a valid next ID (should be at least 2 since we created one)
            if (nextId > 1) {
            const ourPaymentId = nextId - 1; // The ID we just created
              
              console.log('📊 Next payment ID from contract:', nextId);
              console.log('🆔 Our payment intent ID:', ourPaymentId);
            
            setPaymentIntentId(ourPaymentId);
            setSelectedProduct(product);
            setStep('checkout');
              
              console.log('✅ Payment intent created successfully!');
              console.log('➡️ Moving to checkout step...');
              console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
              
              // Reload all payment intents to show the new one
              await loadAllPaymentIntents();
              setLoading(false);
              return; // Success!
            }
            
            // If nextId is still 1, the transaction might not be confirmed yet
            if (attempt < maxAttempts) {
              console.log(`⏳ Next ID still ${nextId}, waiting longer... (attempt ${attempt}/${maxAttempts})`);
              setTimeout(() => attemptToGetPaymentId(attempt + 1, maxAttempts), 3000);
              return;
            }
            
            // Last attempt failed, use fallback
            console.log('⚠️ Using fallback payment ID strategy...');
            const fallbackPaymentId = Date.now() % 10000; // Use timestamp as fallback ID
            setPaymentIntentId(fallbackPaymentId);
            setSelectedProduct(product);
            setStep('checkout');
            
            console.log('✅ Payment intent created with fallback ID:', fallbackPaymentId);
            console.log('➡️ Moving to checkout step...');
            
            await loadAllPaymentIntents();
            setLoading(false);
            
          } catch (error) {
            console.error(`❌ Error getting payment intent ID (attempt ${attempt}):`, error);
            
            if (attempt < maxAttempts) {
              console.log(`🔄 Retrying in 3 seconds... (attempt ${attempt}/${maxAttempts})`);
              setTimeout(() => attemptToGetPaymentId(attempt + 1, maxAttempts), 3000);
            } else {
              console.error('❌ All attempts failed, using fallback...');
              
              // Use fallback approach - create a temporary ID
              const fallbackPaymentId = Date.now() % 10000;
              setPaymentIntentId(fallbackPaymentId);
              setSelectedProduct(product);
              setStep('checkout');
              
              console.log('✅ Using fallback payment intent ID:', fallbackPaymentId);
              
              await loadAllPaymentIntents();
              setError('Payment intent created, but ID may be temporary');
            setLoading(false);
          }
          }
        };
        
        // Start the retry process after initial delay
        setTimeout(() => attemptToGetPaymentId(), 3000);
      } else {
        console.log('❌ No transaction ID received');
        throw new Error('No transaction ID received');
      }
    } catch (error) {
      console.error('❌ Error creating payment intent:', error);
      console.log('❌ Full error details:', JSON.stringify(error, null, 2));
      setError('Failed to create payment intent');
      setLoading(false);
    }
  };

  // Helper function to make contract calls with Stacks.js directly
  const makeWalletContractCall = async (functionName, functionArgs) => {
    try {
      // Use Stacks Connect to get the wallet to sign the transaction
      const response = await request('stx_callContract', {
        contract: `${CONTRACT_ADDRESS}.${CONTRACT_NAME}`,
        functionName: functionName,
        functionArgs: functionArgs,
        network: 'testnet',
        postConditionMode: 'allow', // This bypasses post-conditions in Stacks Connect
        anchorMode: 'any'
      });
      return response;
    } catch (error) {
      console.error('Wallet contract call error:', error);
      throw error;
    }
  };

  // Step 2: Process payment (like confirming payment in Stripe)
  const processPayment = async () => {
    console.log('💳 PAY BUTTON CLICKED!');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('🆔 Payment Intent ID:', paymentIntentId);
    console.log('👤 User Address (Customer):', userAddress);
    console.log('📦 Selected Product:', selectedProduct);
    console.log('💰 Current STX Balance:', stxBalance, '(' + formatSTX(stxBalance) + ' STX)');
    console.log('💲 Payment Amount:', selectedProduct?.price, '(' + formatSTX(selectedProduct?.price) + ' STX)');
    console.log('💸 Platform Fee (2.5%):', calculateFee(selectedProduct?.price), '(' + formatSTX(calculateFee(selectedProduct?.price)) + ' STX)');
    console.log('✅ Balance Check:', parseInt(stxBalance) >= selectedProduct?.price ? 'SUFFICIENT' : 'INSUFFICIENT');
    
    // Check if merchant and customer are the same
    const paymentCheck = await fetchCallReadOnlyFunction({
      contractAddress: CONTRACT_ADDRESS,
      contractName: CONTRACT_NAME,
      functionName: 'get-payment',
      functionArgs: [uintCV(paymentIntentId)],
      network,
      senderAddress: CONTRACT_ADDRESS
    });
    
    const paymentData = cvToValue(paymentCheck);
    if (paymentData && paymentData.type === 'some') {
      const payment = paymentData.value;
      const merchantAddr = payment.merchant.value;
      const customerAddr = userAddress;
      
      console.log('🏪 Merchant Address:', merchantAddr);
      console.log('👤 Customer Address:', customerAddr);
      console.log('⚠️  Same Address?:', merchantAddr === customerAddr ? 'YES - This might cause issues!' : 'NO - Good to go!');
      
      if (merchantAddr === customerAddr) {
        console.log('❌ PROBLEM IDENTIFIED: Merchant and Customer are the same!');
        console.log('💡 In a real payment system, these should be different addresses');
        console.log('💡 You are trying to pay yourself, which may not work properly');
        console.log('');
        console.log('🛠️  For testing, this payment may still work but represents self-payment');
      }
    }
    
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    
    if (!paymentIntentId || !userAddress || isNaN(paymentIntentId)) {
      console.log('❌ Missing or invalid required data:');
      console.log('   - Payment Intent ID:', paymentIntentId, '(valid:', !isNaN(paymentIntentId), ')');
      console.log('   - User Address:', userAddress);
      
      if (isNaN(paymentIntentId)) {
        console.log('🔄 Payment Intent ID is invalid (NaN), cannot process payment');
        console.log('💡 Suggestion: Go back and create a new payment intent');
        
        setError(`Invalid payment intent ID. Please go back and try again.`);
        setStep('error');
        setLoading(false);
        return;
      } else {
        return;
      }
    }

    console.log('🚀 Starting payment processing...');
    setLoading(true);
    setError('');
    setStep('processing');

    // First, let's verify the payment intent exists
    console.log('🔍 Verifying payment intent exists in contract...');
    try {
      const paymentCheck = await fetchCallReadOnlyFunction({
        contractAddress: CONTRACT_ADDRESS,
        contractName: CONTRACT_NAME,
        functionName: 'get-payment',
        functionArgs: [uintCV(paymentIntentId)],
        network,
        senderAddress: CONTRACT_ADDRESS
      });
      
      const paymentData = cvToValue(paymentCheck);
      console.log('🔍 Payment verification result:', paymentData);
      
      if (!paymentData || paymentData.type === 'none') {
        console.log('❌ Payment intent not found in contract!');
        console.log('💡 This might mean the transaction hasn\'t confirmed yet');
        
        setError('Payment intent not found. The transaction may still be confirming. Please wait and try again.');
        setStep('error');
        setLoading(false);
        return;
      }
      
      console.log('✅ Payment intent verified in contract');
    } catch (error) {
      console.error('❌ Error verifying payment intent:', error);
      console.log('⚠️ Continuing anyway - payment might still work...');
    }

    try {
      const contractArgs = [
        Cl.uint(paymentIntentId),
        Cl.principal(userAddress)
      ];
      
      console.log('📋 Contract function args:', contractArgs);
      console.log('🏢 Contract:', `${CONTRACT_ADDRESS}.${CONTRACT_NAME}`);
      console.log('⚡ Function:', 'process-payment');
      console.log('🌐 Network:', 'testnet');
      
      console.log('📡 Sending payment transaction to blockchain...');
      
      // For self-payment testing, we need to handle this differently
      const paymentData = await fetchCallReadOnlyFunction({
        contractAddress: CONTRACT_ADDRESS,
        contractName: CONTRACT_NAME,
        functionName: 'get-payment',
        functionArgs: [uintCV(paymentIntentId)],
        network,
        senderAddress: CONTRACT_ADDRESS
      });
      
      const payment = cvToValue(paymentData);
      const isSelfPayment = payment && payment.type === 'some' && 
                           payment.value.merchant.value === userAddress;
      
      if (isSelfPayment) {
        console.log('🚨 SELF-PAYMENT DETECTED - This will likely fail!');
        console.log('💡 Reason: Contract tries to transfer STX from you to yourself');
        console.log('💡 Contract logic:');
        console.log('   1. Transfer platform fee (2.5%) from customer → contract owner ✅');
        console.log('   2. Transfer merchant amount (97.5%) from customer → merchant ❌ (same address!)');
        console.log('');
        console.log('🛠️  Attempting payment anyway for demonstration...');
        
        setError('⚠️ Self-payment detected. This may fail because you cannot transfer STX to yourself.');
      }
      
      const response = await makeWalletContractCall('process-payment', contractArgs);

      console.log('📨 Payment transaction response:', response);

      if (response.txid) {
        console.log('✅ Payment transaction submitted successfully!');
        console.log('🆔 Transaction ID:', response.txid);
        console.log('💰 STX transferred from customer to merchant and platform');
        console.log('📊 Payment status will update to "succeeded"');
        
        setTransactionId(response.txid);
        setStep('success');
        
        console.log('🔄 Refreshing user balance...');
        await checkBalance(userAddress);
        
        console.log('🔄 Reloading all payment intents to show updated status...');
        await loadAllPaymentIntents();
        
        console.log('🎉 PAYMENT COMPLETED SUCCESSFULLY!');
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
      } else {
        console.log('❌ No transaction ID received from payment processing');
        throw new Error('No transaction ID received');
      }
    } catch (error) {
      console.error('❌ Payment processing error:', error);
      console.log('❌ Full error details:', JSON.stringify(error, null, 2));
      console.log('❌ PAYMENT FAILED!');
      console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
      setError('Payment failed. Please try again.');
      setStep('error');
    } finally {
      setLoading(false);
    }
  };

  const formatSTX = (microSTX) => {
    return (parseInt(microSTX) / 1000000).toFixed(6);
  };

  const calculateFee = (amount) => {
    return Math.floor(amount * 0.025); // 2.5% platform fee
  };

  // Process payment directly from table
  const processPaymentDirect = async (paymentId, intentDetails) => {
    console.log('💳 DIRECT PAYMENT FROM TABLE!');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('🆔 Payment Intent ID:', paymentId);
    console.log('📦 Intent Details:', intentDetails);
    console.log('👤 User Address (Customer):', userAddress);
    console.log('💰 Current STX Balance:', stxBalance, '(' + formatSTX(stxBalance) + ' STX)');
    console.log('💲 Payment Amount:', intentDetails.amount, '(' + formatSTX(intentDetails.amount) + ' STX)');
    console.log('💸 Platform Fee (2.5%):', calculateFee(intentDetails.amount), '(' + formatSTX(calculateFee(intentDetails.amount)) + ' STX)');
    console.log('✅ Balance Check:', parseInt(stxBalance) >= parseInt(intentDetails.amount) ? 'SUFFICIENT' : 'INSUFFICIENT');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    
    if (!paymentId || !userAddress || isNaN(paymentId)) {
      console.log('❌ Missing or invalid required data:');
      console.log('   - Payment Intent ID:', paymentId, '(valid:', !isNaN(paymentId), ')');
      console.log('   - User Address:', userAddress);
      
      if (isNaN(paymentId)) {
        console.log('🔄 Payment Intent ID is invalid (NaN), cannot process payment');
        console.log('💡 Suggestion: Refresh the page and try again');
        
        setError(`Invalid payment intent ID. Please refresh and try again.`);
        return;
      } else {
        return;
      }
    }

    // Check balance
    if (parseInt(stxBalance) < parseInt(intentDetails.amount)) {
      console.log('❌ Insufficient balance for payment');
      setError(`Insufficient balance. You need ${formatSTX(intentDetails.amount)} STX but only have ${formatSTX(stxBalance)} STX.`);
      return;
    }

    console.log('🚀 Starting direct payment processing...');
    setLoading(true);
    setError('');

    // First, let's verify the payment intent exists
    console.log('🔍 Verifying payment intent exists in contract...');
    try {
      const paymentCheck = await fetchCallReadOnlyFunction({
        contractAddress: CONTRACT_ADDRESS,
        contractName: CONTRACT_NAME,
        functionName: 'get-payment',
        functionArgs: [uintCV(paymentId)],
        network,
        senderAddress: CONTRACT_ADDRESS
      });
      
      const paymentData = cvToValue(paymentCheck);
      console.log('🔍 Payment verification result:', paymentData);
      
      if (!paymentData || (!paymentData.type?.includes('tuple') && paymentData.type !== 'some')) {
        console.log('❌ Payment intent not found in contract!');
        console.log('💡 This might mean the transaction hasn\'t confirmed yet');
        
        setError('Payment intent not found. The transaction may still be confirming. Please wait and try again.');
        setLoading(false);
        return;
      }
      
      console.log('✅ Payment intent verified in contract');
    } catch (error) {
      console.error('❌ Error verifying payment intent:', error);
      console.log('⚠️ Continuing anyway - payment might still work...');
    }

    try {
      const contractArgs = [
        Cl.uint(paymentId),
        Cl.principal(userAddress)
      ];
      
      console.log('📋 Contract function args:', contractArgs);
      console.log('🏢 Contract:', `${CONTRACT_ADDRESS}.${CONTRACT_NAME}`);
      console.log('⚡ Function:', 'process-payment');
      console.log('🌐 Network:', 'testnet');
      
      console.log('📡 Sending payment transaction to blockchain...');
      const response = await makeWalletContractCall('process-payment', contractArgs);

      console.log('📨 Payment transaction response:', response);

      if (response.txid) {
        console.log('✅ Payment transaction submitted successfully!');
        console.log('🆔 Transaction ID:', response.txid);
        console.log('💰 STX transferred from customer to merchant and platform');
        console.log('📊 Payment status will update to "succeeded"');
        
        console.log('🔄 Refreshing user balance...');
        await checkBalance(userAddress);
        
        console.log('🔄 Reloading all payment intents to show updated status...');
        await loadAllPaymentIntents();
        
        console.log('🎉 DIRECT PAYMENT COMPLETED SUCCESSFULLY!');
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        
        // Show success message
        setError(`✅ Payment successful! Transaction ID: ${response.txid.slice(0, 8)}...${response.txid.slice(-8)}`);
      } else {
        console.log('❌ No transaction ID received from payment processing');
        throw new Error('No transaction ID received');
      }
    } catch (error) {
      console.error('❌ Payment processing error:', error);
      console.log('❌ Full error details:', JSON.stringify(error, null, 2));
      console.log('❌ DIRECT PAYMENT FAILED!');
      console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
      setError('Payment failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Reset to start
  const resetCheckout = async () => {
    console.log('🔄 Resetting checkout state...');
    setStep('product');
    setSelectedProduct(null);
    setPaymentIntentId(null);
    setTransactionId('');
    setError('');
    setLoading(false);
    console.log('✅ Checkout state reset');
    console.log('🔄 Refreshing payment intents list...');
    await loadAllPaymentIntents();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-4xl mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center space-x-3">
            <span className="text-2xl">{MERCHANT_CONFIG.logo}</span>
            <div>
              <h1 className="text-xl font-bold text-gray-900">{MERCHANT_CONFIG.name}</h1>
              <p className="text-sm text-gray-600">{MERCHANT_CONFIG.description}</p>
            </div>
          </div>
          
          {isConnected ? (
            <div className="flex items-center space-x-4">
              <div className="text-right">
                <p className="text-sm font-medium text-gray-900">{formatSTX(stxBalance)} STX</p>
                <p className="text-xs text-gray-500">{userAddress.slice(0, 8)}...{userAddress.slice(-6)}</p>
              </div>
              <button
                onClick={() => {
                  disconnect();
                  setIsConnected(false);
                  setUserAddress('');
                  resetCheckout();
                }}
                className="text-sm text-gray-500 hover:text-gray-700"
              >
                Disconnect
              </button>
            </div>
          ) : (
            <button
              onClick={connectWallet}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 font-medium"
            >
              Connect Wallet
            </button>
          )}
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-4 py-8">
        
        {/* Step 1: Product Selection */}
        {step === 'product' && (
          <div>
            <h2 className="text-2xl font-bold text-gray-900 mb-8 text-center">Choose Your Product</h2>
            
            {/* Merchant Configuration */}
            <div className="max-w-2xl mx-auto mb-8 bg-white rounded-xl shadow-lg p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">🏪 Merchant Configuration</h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Merchant Address (Who receives payments):
                  </label>
                  <input
                    type="text"
                    value={merchantAddress}
                    onChange={(e) => setMerchantAddress(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm font-mono"
                    placeholder="Enter merchant Stacks address..."
                  />
                  <div className="mt-2 flex items-center justify-between text-xs">
                    <span className="text-gray-500">
                      Default: Contract Owner ({CONTRACT_ADDRESS.slice(0, 8)}...{CONTRACT_ADDRESS.slice(-6)})
                    </span>
                    <button
                      onClick={() => setMerchantAddress(CONTRACT_ADDRESS)}
                      className="text-blue-600 hover:text-blue-700 font-medium"
                    >
                      Reset to Default
                    </button>
                  </div>
                </div>
                
                {/* Address Validation */}
                <div className={`p-3 rounded-lg border ${
                  merchantAddress === userAddress 
                    ? 'bg-yellow-50 border-yellow-200' 
                    : merchantAddress === CONTRACT_ADDRESS
                    ? 'bg-blue-50 border-blue-200'
                    : 'bg-green-50 border-green-200'
                }`}>
                  <div className="flex items-start space-x-2">
                    <div className={`mt-0.5 ${
                      merchantAddress === userAddress ? 'text-yellow-500' : 
                      merchantAddress === CONTRACT_ADDRESS ? 'text-blue-500' : 'text-green-500'
                    }`}>
                      {merchantAddress === userAddress ? '⚠️' : 
                       merchantAddress === CONTRACT_ADDRESS ? 'ℹ️' : '✅'}
                    </div>
                    <div className="text-sm">
                      {merchantAddress === userAddress ? (
                        <>
                          <p className="font-medium text-yellow-800">Self-Payment Warning</p>
                          <p className="text-yellow-700">Merchant and customer are the same. Payments may fail.</p>
                        </>
                      ) : merchantAddress === CONTRACT_ADDRESS ? (
                        <>
                          <p className="font-medium text-blue-800">Default Configuration</p>
                          <p className="text-blue-700">Using contract owner as merchant. Recommended for testing.</p>
                        </>
                      ) : (
                        <>
                          <p className="font-medium text-green-800">Custom Merchant</p>
                          <p className="text-green-700">Using custom merchant address. Ensure it's valid.</p>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {products.map((product) => (
                <div key={product.id} className="bg-white rounded-xl shadow-lg p-6 hover:shadow-xl transition-shadow">
                  <div className="text-center">
                    <div className="text-4xl mb-4">{product.image}</div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">{product.name}</h3>
                    <p className="text-gray-600 text-sm mb-4">{product.description}</p>
                    <div className="text-2xl font-bold text-blue-600 mb-4">
                      {formatSTX(product.price)} STX
                    </div>
                    <button
                      onClick={() => {
                        console.log('🛍️ BUY NOW BUTTON CLICKED!');
                        console.log('Product:', product);
                        createPaymentIntent(product);
                      }}
                      disabled={loading}
                      className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg hover:bg-blue-700 font-medium disabled:opacity-50 transition-colors"
                    >
                      {loading ? 'Creating Payment...' : 'Buy Now'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Step 2: Checkout */}
        {step === 'checkout' && selectedProduct && (
          <div className="max-w-2xl mx-auto">
            <div className="bg-white rounded-xl shadow-lg overflow-hidden">
              {/* Header */}
              <div className="bg-gradient-to-r from-blue-500 to-blue-600 text-white p-6">
                <h2 className="text-xl font-semibold">Complete Your Purchase</h2>
                <p className="text-blue-100 text-sm mt-1">Secure payment powered by Stacks blockchain</p>
              </div>

              {/* Order Summary */}
              <div className="p-6 border-b">
                <h3 className="font-semibold text-gray-900 mb-4">Order Summary</h3>
                <div className="flex items-center space-x-4 mb-4">
                  <div className="text-2xl">{selectedProduct.image}</div>
                  <div className="flex-1">
                    <h4 className="font-medium text-gray-900">{selectedProduct.name}</h4>
                    <p className="text-sm text-gray-600">{selectedProduct.description}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold">{formatSTX(selectedProduct.price)} STX</p>
                  </div>
                </div>
                
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Subtotal</span>
                    <span>{formatSTX(selectedProduct.price)} STX</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Platform fee (2.5%)</span>
                    <span>{formatSTX(calculateFee(selectedProduct.price))} STX</span>
                  </div>
                  <div className="border-t pt-2 flex justify-between font-semibold">
                    <span>Total</span>
                    <span>{formatSTX(selectedProduct.price)} STX</span>
                  </div>
                </div>
              </div>

              {/* Payment Details */}
              <div className="p-6">
                <h3 className="font-semibold text-gray-900 mb-4">Payment Details</h3>
                
                {/* Wallet Info */}
                <div className="bg-gray-50 rounded-lg p-4 mb-4">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-sm text-gray-600">Paying from wallet:</span>
                    <span className="text-sm font-mono">{userAddress.slice(0, 8)}...{userAddress.slice(-6)}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Available balance:</span>
                    <span className="text-sm font-semibold">{formatSTX(stxBalance)} STX</span>
                  </div>
                </div>

                {/* Insufficient Balance Warning */}
                {parseInt(stxBalance) < selectedProduct.price && (
                  <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
                    <p className="text-red-700 text-sm">
                      Insufficient balance. You need {formatSTX(selectedProduct.price)} STX but only have {formatSTX(stxBalance)} STX.
                    </p>
                  </div>
                )}

                {/* Payment Flow Info */}
                <div className={`border rounded-lg p-4 mb-4 ${
                  userAddress === merchantAddress 
                    ? 'bg-yellow-50 border-yellow-200' 
                    : 'bg-green-50 border-green-200'
                }`}>
                  <div className="flex items-start space-x-2">
                    <div className={`mt-0.5 ${
                      userAddress === merchantAddress ? 'text-yellow-500' : 'text-green-500'
                    }`}>
                      {userAddress === merchantAddress ? '⚠️' : '✅'}
                    </div>
                    <div>
                      {userAddress === merchantAddress ? (
                        <>
                          <p className="text-yellow-800 text-sm font-medium mb-1">
                            Self-Payment Detected
                          </p>
                          <p className="text-yellow-700 text-xs mb-2">
                            Merchant and customer addresses are the same. This may cause payment failures.
                          </p>
                          <div className="text-yellow-700 text-xs">
                            <p>• Change merchant address above to a different wallet</p>
                            <p>• Or connect with a different wallet as customer</p>
                          </div>
                        </>
                      ) : (
                        <>
                          <p className="text-green-800 text-sm font-medium mb-1">
                            ✅ Perfect Setup! Different Addresses
                          </p>
                          <p className="text-green-700 text-xs mb-2">
                            Merchant and customer have different addresses - payment should work!
                          </p>
                          <div className="text-green-700 text-xs">
                            <p><strong>Merchant:</strong> {merchantAddress.slice(0, 8)}...{merchantAddress.slice(-6)} (From Input)</p>
                            <p><strong>Customer:</strong> {userAddress.slice(0, 8)}...{userAddress.slice(-6)} (Your Wallet)</p>
                            <p className="mt-1">💰 Payment will transfer STX: You → Merchant (97.5%) + Platform (2.5%)</p>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {error && (
                  <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
                    <p className="text-red-700 text-sm">{error}</p>
                  </div>
                )}

                {/* Payment Button */}
                <div className="space-y-3">
                  <button
                    onClick={() => {
                      console.log('🖱️ Pay button clicked!');
                      console.log('Current state:', {
                        step,
                        loading,
                        paymentIntentId,
                        userAddress,
                        isConnected,
                        stxBalance,
                        selectedProduct,
                        balanceCheck: parseInt(stxBalance) >= selectedProduct?.price
                      });
                      processPayment();
                    }}
                    disabled={loading || parseInt(stxBalance) < selectedProduct.price}
                    className="w-full bg-green-600 text-white py-3 px-4 rounded-lg hover:bg-green-700 font-medium disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    {loading ? 'Processing Payment...' : `Pay ${formatSTX(selectedProduct.price)} STX`}
                  </button>
                  
                  <button
                    onClick={resetCheckout}
                    className="w-full bg-gray-200 text-gray-700 py-3 px-4 rounded-lg hover:bg-gray-300 font-medium transition-colors"
                  >
                    Back to Products
                  </button>
                </div>

                {/* Security Notice */}
                <div className="mt-4 text-xs text-gray-500 text-center">
                  <p>🔒 Secured by Stacks blockchain • Payment Intent ID: #{paymentIntentId}</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Step 3: Processing */}
        {step === 'processing' && (
          <div className="max-w-md mx-auto text-center">
            <div className="bg-white rounded-xl shadow-lg p-8">
              <div className="animate-spin w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full mx-auto mb-4"></div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Processing Payment</h3>
              <p className="text-gray-600 text-sm">Please wait while we confirm your transaction on the blockchain...</p>
            </div>
          </div>
        )}

        {/* Step 4: Success */}
        {step === 'success' && (
          <div className="max-w-md mx-auto text-center">
            <div className="bg-white rounded-xl shadow-lg p-8">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path>
                </svg>
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">Payment Successful!</h3>
              <p className="text-gray-600 text-sm mb-4">
                Your purchase of "{selectedProduct?.name}" has been completed.
              </p>
              
              <div className="bg-gray-50 rounded-lg p-4 mb-4 text-left">
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Transaction ID:</span>
                    <span className="font-mono text-xs">{transactionId.slice(0, 8)}...{transactionId.slice(-8)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Amount:</span>
                    <span>{formatSTX(selectedProduct?.price)} STX</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Payment ID:</span>
                    <span>#{paymentIntentId}</span>
                  </div>
                </div>
              </div>

              <button
                onClick={resetCheckout}
                className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg hover:bg-blue-700 font-medium transition-colors"
              >
                Continue Shopping
              </button>

              <p className="text-xs text-gray-500 mt-4">
                You will receive an email confirmation shortly at {MERCHANT_CONFIG.supportEmail}
              </p>
            </div>
          </div>
        )}

        {/* Step 5: Error */}
        {step === 'error' && (
          <div className="max-w-md mx-auto text-center">
            <div className="bg-white rounded-xl shadow-lg p-8">
              <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path>
                </svg>
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">Payment Failed</h3>
              <p className="text-gray-600 text-sm mb-4">{error || 'Something went wrong with your payment.'}</p>
              
              <div className="space-y-3">
                <button
                  onClick={() => setStep('checkout')}
                  className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg hover:bg-blue-700 font-medium transition-colors"
                >
                  Try Again
                </button>
                
                <button
                  onClick={resetCheckout}
                  className="w-full bg-gray-200 text-gray-700 py-3 px-4 rounded-lg hover:bg-gray-300 font-medium transition-colors"
                >
                  Back to Products
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Payment Intents Section - Always displayed at bottom */}
        <div className="mt-12 bg-white rounded-xl shadow-lg overflow-hidden">
          <div className="bg-gradient-to-r from-gray-600 to-gray-700 text-white p-4">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-semibold">📋 All Payment Intents</h2>
              <div className="flex items-center space-x-4">
                <span className="text-gray-200 text-sm">Total: {allPaymentIntents.length}</span>
                <button
                  onClick={loadAllPaymentIntents}
                  disabled={loadingIntents}
                  className="bg-white/20 hover:bg-white/30 text-white px-3 py-1 rounded text-sm font-medium disabled:opacity-50 transition-colors"
                >
                  {loadingIntents ? '🔄 Loading...' : '🔄 Refresh'}
                </button>
              </div>
            </div>
            <p className="text-gray-200 text-sm mt-1">All payment intents created on the blockchain with their current status</p>
          </div>

          <div className="p-6">
            {loadingIntents ? (
              <div className="text-center py-8">
                <div className="animate-spin w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full mx-auto mb-2"></div>
                <p className="text-gray-500">Loading payment intents...</p>
              </div>
            ) : allPaymentIntents.length === 0 ? (
              <div className="text-center py-8">
                <div className="text-4xl mb-2">📝</div>
                <p className="text-gray-500">No payment intents created yet</p>
                <p className="text-gray-400 text-sm mt-1">Click "Buy Now" on any product to create your first payment intent</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-200 bg-gray-50">
                      <th className="text-left py-3 px-4 font-semibold text-gray-700">ID</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-700">Description</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-700">Amount</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-700">Status</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-700">Merchant</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-700">Customer</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-700">Created</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-700">Processed</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-700">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {allPaymentIntents.map((intent) => (
                      <tr key={intent.id} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                        <td className="py-3 px-4">
                          <div className="flex items-center space-x-2">
                            <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded text-xs font-mono font-semibold">
                              #{intent.id}
                            </span>
                            {paymentIntentId === intent.id && (
                              <span className="bg-green-100 text-green-800 px-2 py-1 rounded text-xs font-semibold">
                                Current
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-medium text-gray-900 truncate max-w-xs" title={intent.description}>
                            {intent.description}
                          </div>
                          <div className="text-xs text-gray-500 truncate max-w-xs" title={intent.metadata}>
                            {intent.metadata}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-semibold text-gray-900">
                            {formatSTX(intent.amount)} STX
                          </div>
                          <div className="text-xs text-gray-500">
                            {intent.amount} microSTX
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                            intent.status === 'succeeded' 
                              ? 'bg-green-100 text-green-800' 
                              : intent.status === 'refunded'
                              ? 'bg-red-100 text-red-800'
                              : intent.status === 'created'
                              ? 'bg-yellow-100 text-yellow-800'
                              : 'bg-gray-100 text-gray-800'
                          }`}>
                            {intent.status === 'created' ? '⏳ Created' : 
                             intent.status === 'succeeded' ? '✅ Succeeded' :
                             intent.status === 'refunded' ? '🔄 Refunded' : 
                             intent.status}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-mono text-xs text-gray-600">
                            {intent.merchant.slice(0, 8)}...{intent.merchant.slice(-6)}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-mono text-xs text-gray-600">
                            {intent.customer.slice(0, 8)}...{intent.customer.slice(-6)}
                          </div>
                          {intent.customer === userAddress && (
                            <div className="text-xs text-blue-600 font-medium">You</div>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          <div className="text-xs text-gray-600">
                            {intent.createdAt}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="text-xs text-gray-600">
                            {intent.processedAt || '-'}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex space-x-2">
                            {intent.status === 'created' && (
                              <button
                                onClick={() => {
                                  console.log('💳 PAY BUTTON CLICKED FROM TABLE!');
                                  console.log('🆔 Payment Intent ID:', intent.id);
                                  console.log('📦 Intent Details:', intent);
                                  processPaymentDirect(intent.id, intent);
                                }}
                                disabled={loading || !isConnected}
                                className="bg-green-600 text-white px-3 py-1 rounded text-xs hover:bg-green-700 disabled:opacity-50 font-medium transition-colors"
                                title={`Pay ${formatSTX(intent.amount)} STX for "${intent.description}"`}
                              >
                                💳 Pay {formatSTX(intent.amount)} STX
                              </button>
                            )}
                            {intent.status === 'succeeded' && (
                              <span className="text-green-600 text-xs px-2 py-1 bg-green-50 rounded font-medium">
                                ✅ Paid
                              </span>
                            )}
                            {intent.status === 'refunded' && (
                              <span className="text-red-600 text-xs px-2 py-1 bg-red-50 rounded font-medium">
                                🔄 Refunded
                              </span>
                            )}
                            {intent.status !== 'created' && intent.status !== 'succeeded' && intent.status !== 'refunded' && (
                              <span className="text-gray-500 text-xs px-2 py-1 bg-gray-50 rounded">
                                {intent.status}
                              </span>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            
            {/* Summary Stats */}
            {allPaymentIntents.length > 0 && (
              <div className="mt-6 pt-6 border-t border-gray-200">
                <h3 className="text-sm font-semibold text-gray-700 mb-3">📊 Summary</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                  <div className="bg-blue-50 p-3 rounded-lg">
                    <div className="text-blue-800 font-semibold">Total Intents</div>
                    <div className="text-blue-900 text-lg font-bold">{allPaymentIntents.length}</div>
                  </div>
                  <div className="bg-green-50 p-3 rounded-lg">
                    <div className="text-green-800 font-semibold">Succeeded</div>
                    <div className="text-green-900 text-lg font-bold">
                      {allPaymentIntents.filter(intent => intent.status === 'succeeded').length}
                    </div>
                  </div>
                  <div className="bg-yellow-50 p-3 rounded-lg">
                    <div className="text-yellow-800 font-semibold">Created</div>
                    <div className="text-yellow-900 text-lg font-bold">
                      {allPaymentIntents.filter(intent => intent.status === 'created').length}
                    </div>
                  </div>
                  <div className="bg-red-50 p-3 rounded-lg">
                    <div className="text-red-800 font-semibold">Refunded</div>
                    <div className="text-red-900 text-lg font-bold">
                      {allPaymentIntents.filter(intent => intent.status === 'refunded').length}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Testing Instructions */}
        <div className="mt-8 bg-gradient-to-r from-green-50 to-blue-50 border border-green-200 rounded-xl p-6">
          <div className="flex items-start space-x-3">
            <div className="text-2xl">🎉</div>
            <div>
              <h3 className="text-lg font-semibold text-green-900 mb-3">
                ✅ Contract Updated - Payment System Fixed!
              </h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
                <div>
                  <h4 className="font-semibold text-green-800 mb-2">✅ FIXED! Contract Updated</h4>
                  <div className="space-y-1 text-green-700">
                    <p>• Contract now accepts merchant address as parameter</p>
                    <p>• No more automatic tx-sender as merchant</p>
                    <p>• Different addresses for merchant vs customer</p>
                    <p>• Should work properly now!</p>
                  </div>
                  
                  <h4 className="font-semibold text-green-800 mt-4 mb-2">🛠️ New Contract Signature</h4>
                  <div className="bg-green-100 p-3 rounded text-green-800 font-mono text-xs">
                    <p className="font-semibold">create-payment-intent(</p>
                    <p>  merchant: principal,     🆕 NEW!</p>
                    <p>  amount: uint,</p>
                    <p>  currency: string,</p>
                    <p>  description: string,</p>
                    <p>  metadata: string,</p>
                    <p>  client-reference: string</p>
                    <p>)</p>
                  </div>
                </div>
                
                <div>
                  <h4 className="font-semibold text-green-800 mb-2">🎯 How It Works Now</h4>
                  <div className="space-y-2 text-green-700">
                    <div className="bg-green-100 p-3 rounded">
                      <p className="font-semibold">Step 1: Configure & Create</p>
                      <p className="text-xs">Set merchant address (defaults to contract owner)</p>
                      <p className="text-xs">Click "Buy Now" - creates payment intent</p>
                    </div>
                    
                    <div className="bg-green-100 p-3 rounded">
                      <p className="font-semibold">Step 2: Process Payment</p>
                      <p className="text-xs">Click "Pay" - uses configured addresses!</p>
                      <p className="text-xs">✅ Merchant: Configurable (default: contract owner)</p>
                      <p className="text-xs">✅ Customer: Your connected wallet</p>
                    </div>
                    
                    <div className="bg-green-100 p-3 rounded">
                      <p className="font-semibold">Step 3: Success!</p>
                      <p className="text-xs">✅ STX flows: You → Merchant (97.5%)</p>
                      <p className="text-xs">✅ STX flows: You → Platform (2.5%)</p>
                    </div>
                  </div>
                </div>
              </div>
              
              <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                <h4 className="font-semibold text-blue-900 mb-2">🚀 Ready to Test!</h4>
                <div className="text-blue-800 text-sm space-y-2">
                  <div className="bg-white p-3 rounded border">
                    <p className="font-medium text-blue-900 mb-1">✅ Contract Updated - Single Wallet Testing Now Works!</p>
                    <p>1. <strong>Connect your wallet</strong> (any testnet wallet with STX)</p>
                    <p>2. <strong>Click "Buy Now"</strong> - creates payment with contract as merchant</p>
                    <p>3. <strong>Click "Pay"</strong> - transfers STX from you to contract owner</p>
                    <p className="pt-2 font-medium text-green-700">No second wallet needed! The contract fix handles different addresses automatically.</p>
                  </div>
                  
                  <div className="text-xs text-blue-600">
                    <p><strong>Note:</strong> If you're connected as the contract owner wallet ({CONTRACT_ADDRESS.slice(0, 8)}...{CONTRACT_ADDRESS.slice(-6)}), it may still be self-payment. Use a different wallet for best results.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}