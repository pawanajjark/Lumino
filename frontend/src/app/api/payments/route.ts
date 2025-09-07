import { NextRequest, NextResponse } from 'next/server';
import { 
  uintCV, 
  fetchCallReadOnlyFunction,
  cvToValue
} from '@stacks/transactions';
import { STACKS_TESTNET } from '@stacks/network';

// Use the working contract from your test
const CONTRACT_ADDRESS = 'STSK20J22GK8YK9Q2RE7S574HF6Y616AJ2N9CF6Z';
const CONTRACT_NAME = 'lumino-stx';
const network = STACKS_TESTNET;

// GET /api/payments - Get latest payment intents (last 5)
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const merchantAddress = searchParams.get('merchant');
    
    console.log('🔍 API: Loading latest payment intents (last 5)...');
    if (merchantAddress) {
      console.log('🏪 Filtering by merchant:', merchantAddress);
    }
    
    // Get next payment ID to know how many payments exist
    const nextIdResult = await fetchCallReadOnlyFunction({
      contractAddress: CONTRACT_ADDRESS,
      contractName: CONTRACT_NAME,
      functionName: 'get-next-payment-id',
      functionArgs: [],
      network,
      senderAddress: CONTRACT_ADDRESS
    });

    const parsedResult = cvToValue(nextIdResult);
    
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
    
    const payments = [];

    if (nextPaymentId <= 1) {
      console.log('ℹ️ No payment intents found yet');
      return NextResponse.json({
        success: true,
        payments: [],
        count: 0
      });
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
        
        // Check if payment exists - it should be a tuple, not an optional
        if (paymentData && paymentData.type && paymentData.type.includes('tuple') && paymentData.value) {
          const payment = paymentData.value;
          
          const formattedPayment = {
            id: i,
            merchant: payment.merchant?.value || 'Unknown',
            customer: payment.customer?.value || 'Unknown',
            amount: payment.amount?.value || '0',
            currency: payment.currency?.value || 'STX',
            status: payment.status?.value || 'unknown',
            createdAt: payment['created-at']?.value ? 
              new Date(parseInt(payment['created-at'].value) * 1000).toISOString() : null,
            processedAt: payment['processed-at']?.type === 'some' && payment['processed-at']?.value ? 
              new Date(parseInt(payment['processed-at'].value.value) * 1000).toISOString() : null,
            description: payment.description?.value || 'No description',
            metadata: payment.metadata?.value || '{}'
          };
          
          // Filter by merchant if specified
          if (!merchantAddress || formattedPayment.merchant === merchantAddress) {
            payments.push(formattedPayment);
          }
        } else if (paymentData && paymentData.type === 'some') {
          // Handle optional type (old format)
          const payment = paymentData.value;
          const formattedPayment = {
            id: i,
            merchant: payment.merchant?.value || 'Unknown',
            customer: payment.customer?.value || 'Unknown',
            amount: payment.amount?.value || '0',
            currency: payment.currency?.data || payment.currency?.value || 'STX',
            status: payment.status?.data || payment.status?.value || 'unknown',
            createdAt: payment['created-at']?.value ? 
              new Date(parseInt(payment['created-at'].value) * 1000).toISOString() : null,
            processedAt: payment['processed-at']?.type === 'some' && payment['processed-at']?.value ? 
              new Date(parseInt(payment['processed-at'].value.value) * 1000).toISOString() : null,
            description: payment.description?.data || payment.description?.value || 'No description',
            metadata: payment.metadata?.data || payment.metadata?.value || '{}'
          };
          
          // Filter by merchant if specified
          if (!merchantAddress || formattedPayment.merchant === merchantAddress) {
            payments.push(formattedPayment);
          }
        }
      } catch (error) {
        console.error(`❌ Error loading payment ${i}:`, error);
      }
    }

    console.log(`🎉 API: Successfully loaded ${payments.length} latest payment intents`);
    
    return NextResponse.json({
      success: true,
      payments,
      count: payments.length,
      nextPaymentId
    });
    
  } catch (error) {
    console.error('❌ API Error loading payment intents:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to load payment intents',
        details: error.message 
      },
      { status: 500 }
    );
  }
}

// GET /api/payments?id=123 - Get specific payment by ID
export async function GET_BY_ID(paymentId: number) {
  try {
    console.log(`🔍 API: Loading payment intent #${paymentId}...`);
    
    const paymentResult = await fetchCallReadOnlyFunction({
      contractAddress: CONTRACT_ADDRESS,
      contractName: CONTRACT_NAME,
      functionName: 'get-payment',
      functionArgs: [uintCV(paymentId)],
      network,
      senderAddress: CONTRACT_ADDRESS
    });

    const paymentData = cvToValue(paymentResult);
    
    if (!paymentData || (!paymentData.type?.includes('tuple') && paymentData.type !== 'some')) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Payment not found' 
        },
        { status: 404 }
      );
    }
    
    let payment;
    if (paymentData.type?.includes('tuple')) {
      payment = paymentData.value;
    } else if (paymentData.type === 'some') {
      payment = paymentData.value;
    }
    
    const formattedPayment = {
      id: paymentId,
      merchant: payment.merchant?.value || 'Unknown',
      customer: payment.customer?.value || 'Unknown',
      amount: payment.amount?.value || '0',
      currency: payment.currency?.value || payment.currency?.data || 'STX',
      status: payment.status?.value || payment.status?.data || 'unknown',
      createdAt: payment['created-at']?.value ? 
        new Date(parseInt(payment['created-at'].value) * 1000).toISOString() : null,
      processedAt: payment['processed-at']?.type === 'some' && payment['processed-at']?.value ? 
        new Date(parseInt(payment['processed-at'].value.value) * 1000).toISOString() : null,
      description: payment.description?.value || payment.description?.data || 'No description',
      metadata: payment.metadata?.value || payment.metadata?.data || '{}'
    };
    
    return NextResponse.json({
      success: true,
      payment: formattedPayment
    });
    
  } catch (error) {
    console.error(`❌ API Error loading payment ${paymentId}:`, error);
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to load payment',
        details: error.message 
      },
      { status: 500 }
    );
  }
}
