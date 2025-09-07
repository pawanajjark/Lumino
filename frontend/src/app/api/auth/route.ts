import { NextRequest, NextResponse } from 'next/server';
import { SimpleApiKeyManager } from '@/lib/simple-api-keys';

// POST /api/auth - Get or create API key for wallet
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { walletAddress } = body;

    if (!walletAddress) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Missing walletAddress' 
        },
        { status: 400 }
      );
    }

    // Validate wallet address format (basic Stacks address validation)
    if (!walletAddress.startsWith('ST') || walletAddress.length < 40) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Invalid wallet address format' 
        },
        { status: 400 }
      );
    }

    console.log(`🔑 API: Getting/creating API key for wallet: ${walletAddress}`);

    // Get or create API key for this wallet
    const keyData = SimpleApiKeyManager.getOrCreateApiKey(walletAddress);

    return NextResponse.json({
      success: true,
      apiKey: keyData.apiKey,
      walletAddress: keyData.walletAddress,
      createdAt: keyData.createdAt,
      isNewKey: keyData.createdAt === new Date().toISOString() // Rough check if just created
    });

  } catch (error) {
    console.error('❌ API Error in /api/auth:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: 'Internal server error',
        details: error.message 
      },
      { status: 500 }
    );
  }
}

// GET /api/auth?apiKey=xxx - Validate API key and get wallet address
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const apiKey = searchParams.get('apiKey');

    if (!apiKey) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Missing apiKey parameter' 
        },
        { status: 400 }
      );
    }

    // Validate API key format
    if (!SimpleApiKeyManager.isValidApiKeyFormat(apiKey)) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Invalid API key format' 
        },
        { status: 400 }
      );
    }

    console.log(`🔍 API: Validating API key: ${apiKey}`);

    // Get wallet address for this API key
    const walletAddress = SimpleApiKeyManager.getWalletByApiKey(apiKey);

    if (!walletAddress) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Invalid or inactive API key' 
        },
        { status: 401 }
      );
    }

    return NextResponse.json({
      success: true,
      apiKey,
      walletAddress,
      isValid: true
    });

  } catch (error) {
    console.error('❌ API Error in /api/auth GET:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: 'Internal server error',
        details: error.message 
      },
      { status: 500 }
    );
  }
}
