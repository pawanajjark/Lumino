import { NextRequest, NextResponse } from 'next/server';
import { MerchantStore } from '@/lib/api-keys';

// POST /api/merchants/signup - Create new merchant account
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, businessName, stacksAddress } = body;

    // Validate required fields
    if (!email || !businessName || !stacksAddress) {
      return NextResponse.json(
        { 
          error: 'Missing required fields: email, businessName, stacksAddress',
          required_fields: ['email', 'businessName', 'stacksAddress']
        },
        { status: 400 }
      );
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return NextResponse.json(
        { error: 'Invalid email format' },
        { status: 400 }
      );
    }

    // Validate Stacks address format (basic validation)
    if (!stacksAddress.startsWith('ST') && !stacksAddress.startsWith('SP')) {
      return NextResponse.json(
        { error: 'Invalid Stacks address. Must start with ST (testnet) or SP (mainnet)' },
        { status: 400 }
      );
    }

    // Create merchant
    const { merchant, secretKey } = MerchantStore.createMerchant({
      email,
      businessName,
      stacksAddress
    });

    // Return merchant details with API keys
    return NextResponse.json({
      success: true,
      message: 'Merchant account created successfully',
      merchant: {
        id: merchant.id,
        email: merchant.email,
        business_name: merchant.businessName,
        stacks_address: merchant.stacksAddress,
        created_at: merchant.createdAt,
        test_mode: true
      },
      api_keys: {
        publishable_key: merchant.publicKey, // Safe to show
        secret_key: secretKey, // Only shown once during creation
        warning: '⚠️  Save your secret key securely. It will not be shown again!'
      },
      next_steps: [
        '1. Save your secret key in a secure location',
        '2. Install the SDK: npm install @prism/sbtc-sdk',
        '3. Use your publishable key in client-side code',
        '4. Use your secret key for server-side API calls'
      ]
    });

  } catch (error) {
    console.error('Error creating merchant:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// GET /api/merchants/signup - Get signup information
export async function GET() {
  return NextResponse.json({
    message: 'Prism sBTC Payment Gateway - Merchant Signup',
    description: 'Create your merchant account to start accepting sBTC payments',
    required_fields: {
      email: 'Your business email address',
      businessName: 'Your business or project name', 
      stacksAddress: 'Your Stacks wallet address (where payments will be received)'
    },
    example_request: {
      email: 'merchant@example.com',
      businessName: 'My Awesome Business',
      stacksAddress: 'ST2T5QMZ2AS5N2P6V0S51EVYVKV32QD44DR9T3FRR'
    },
    benefits: [
      'Stripe-like API for sBTC payments',
      'Drop-in React components',
      'Real-time payment notifications',
      'Comprehensive developer tools',
      '2.5% platform fee (competitive with Stripe)'
    ]
  });
}
