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

// GET /api/stats - Get payment statistics (like your dashboard stats)
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const merchantAddress = searchParams.get('merchant');
    
    console.log('📊 API: Calculating payment statistics...');
    if (merchantAddress) {
      console.log('🏪 Filtering stats by merchant:', merchantAddress);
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
      nextPaymentId = 1; // Fallback
    }
    
    const stats = {
      totalVolume: 0,
      successfulPayments: 0,
      pendingPayments: 0,
      failedPayments: 0,
      totalPayments: Math.max(0, nextPaymentId - 1)
    };

    if (nextPaymentId <= 1) {
      console.log('ℹ️ No payment intents found yet');
      return NextResponse.json({
        success: true,
        stats
      });
    }

    // Load all payments and calculate stats
    for (let i = 1; i < nextPaymentId; i++) {
      try {
        const paymentResult = await fetchCallReadOnlyFunction({
          contractAddress: CONTRACT_ADDRESS,
          contractName: CONTRACT_NAME,
          functionName: 'get-payment',
          functionArgs: [uintCV(i)],
          network,
          senderAddress: CONTRACT_ADDRESS
        });

        const paymentData = cvToValue(paymentResult);
        
        let payment = null;
        if (paymentData && paymentData.type && paymentData.type.includes('tuple') && paymentData.value) {
          payment = paymentData.value;
        } else if (paymentData && paymentData.type === 'some') {
          payment = paymentData.value;
        }
        
        if (payment) {
          const paymentMerchant = payment.merchant?.value || 'Unknown';
          
          // Filter by merchant if specified
          if (!merchantAddress || paymentMerchant === merchantAddress) {
            const amount = parseInt(payment.amount?.value || '0');
            const status = payment.status?.value || payment.status?.data || 'unknown';
            
            if (status === 'succeeded') {
              stats.totalVolume += amount;
              stats.successfulPayments += 1;
            } else if (status === 'created') {
              stats.pendingPayments += 1;
            } else {
              stats.failedPayments += 1;
            }
          }
        }
      } catch (error) {
        console.error(`❌ Error loading payment ${i} for stats:`, error);
        stats.failedPayments += 1;
      }
    }

    console.log('📊 API: Stats calculated:', stats);
    
    return NextResponse.json({
      success: true,
      stats: {
        ...stats,
        totalVolumeSTX: (stats.totalVolume / 1000000).toFixed(6),
        averagePayment: stats.successfulPayments > 0 ? 
          (stats.totalVolume / stats.successfulPayments / 1000000).toFixed(6) : '0.000000'
      }
    });
    
  } catch (error) {
    console.error('❌ API Error calculating stats:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to calculate statistics',
        details: error.message 
      },
      { status: 500 }
    );
  }
}
