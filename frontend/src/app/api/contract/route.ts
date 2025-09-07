import { NextRequest, NextResponse } from 'next/server';
import { 
  fetchCallReadOnlyFunction,
  cvToValue
} from '@stacks/transactions';
import { STACKS_TESTNET } from '@stacks/network';

// Use the working contract from your test
const CONTRACT_ADDRESS = 'STSK20J22GK8YK9Q2RE7S574HF6Y616AJ2N9CF6Z';
const CONTRACT_NAME = 'lumino-stx';
const network = STACKS_TESTNET;

// GET /api/contract - Get contract information and stats
export async function GET(request: NextRequest) {
  try {
    console.log('🔍 API: Getting contract information...');
    
    // Get next payment ID (total payments created)
    const nextIdResult = await fetchCallReadOnlyFunction({
      contractAddress: CONTRACT_ADDRESS,
      contractName: CONTRACT_NAME,
      functionName: 'get-next-payment-id',
      functionArgs: [],
      network,
      senderAddress: CONTRACT_ADDRESS
    });

    const nextPaymentId = cvToValue(nextIdResult);
    let totalPayments = 0;
    
    if (typeof nextPaymentId === 'number') {
      totalPayments = Math.max(0, nextPaymentId - 1);
    } else if (nextPaymentId && typeof nextPaymentId.value === 'number') {
      totalPayments = Math.max(0, nextPaymentId.value - 1);
    } else if (nextPaymentId && typeof nextPaymentId === 'bigint') {
      totalPayments = Math.max(0, Number(nextPaymentId) - 1);
    }

    // Get platform fee rate
    let platformFeeRate = 250; // Default 2.5%
    try {
      const feeResult = await fetchCallReadOnlyFunction({
        contractAddress: CONTRACT_ADDRESS,
        contractName: CONTRACT_NAME,
        functionName: 'get-platform-fee-rate',
        functionArgs: [],
        network,
        senderAddress: CONTRACT_ADDRESS
      });
      
      const feeData = cvToValue(feeResult);
      if (typeof feeData === 'number') {
        platformFeeRate = feeData;
      } else if (feeData && typeof feeData.value === 'number') {
        platformFeeRate = feeData.value;
      }
    } catch (error) {
      console.log('⚠️ Could not get platform fee rate, using default');
    }

    const contractInfo = {
      address: CONTRACT_ADDRESS,
      name: CONTRACT_NAME,
      network: 'testnet',
      totalPayments,
      platformFeeRate,
      platformFeePercentage: (platformFeeRate / 100).toFixed(1) + '%',
      currency: 'STX',
      version: '1.0.0'
    };
    
    console.log('✅ API: Contract info loaded:', contractInfo);
    
    return NextResponse.json({
      success: true,
      contract: contractInfo
    });
    
  } catch (error) {
    console.error('❌ API Error getting contract info:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to get contract information',
        details: error.message 
      },
      { status: 500 }
    );
  }
}
