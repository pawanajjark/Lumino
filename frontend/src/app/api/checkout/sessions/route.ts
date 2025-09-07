import { NextRequest, NextResponse } from 'next/server';
import { AuthMiddleware, authErrorResponse } from '@/lib/auth-middleware';
import crypto from 'crypto';

// In-memory storage for checkout sessions (replace with database in production)
interface CheckoutSession {
  id: string;
  merchantId: string;
  amount: number;
  currency: string;
  description: string;
  metadata?: string;
  clientReference?: string;
  successUrl?: string;
  cancelUrl?: string;
  status: 'open' | 'complete' | 'expired';
  expiresAt: string;
  createdAt: string;
  paymentIntentId?: string;
}

const checkoutSessions = new Map<string, CheckoutSession>();

// POST /api/checkout/sessions - Create hosted checkout session (like Stripe)
export async function POST(request: NextRequest) {
  try {
    // Require secret key for checkout session creation
    const authResult = AuthMiddleware.requireSecretKey(request);
    if (!authResult.success) {
      return authErrorResponse(authResult.error!);
    }

    const merchant = authResult.merchant!;
    const body = await request.json();
    
    const { 
      amount, 
      currency = 'SBTC', 
      description, 
      metadata,
      client_reference_id,
      success_url,
      cancel_url
    } = body;

    // Validate required fields
    if (!amount || !description) {
      return NextResponse.json(
        { 
          error: 'Missing required fields: amount, description',
          required_fields: ['amount', 'description'],
          optional_fields: ['currency', 'metadata', 'client_reference_id', 'success_url', 'cancel_url']
        },
        { status: 400 }
      );
    }

    // Validate amount
    if (typeof amount !== 'number' || amount <= 0) {
      return NextResponse.json(
        { error: 'Amount must be a positive number (in satoshis)' },
        { status: 400 }
      );
    }

    // Generate unique session ID
    const sessionId = `cs_${crypto.randomBytes(16).toString('base64url')}`;
    
    // Create checkout session
    const session: CheckoutSession = {
      id: sessionId,
      merchantId: merchant.id,
      amount,
      currency,
      description,
      metadata,
      clientReference: client_reference_id,
      successUrl: success_url,
      cancelUrl: cancel_url,
      status: 'open',
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(), // 24 hours
      createdAt: new Date().toISOString()
    };

    // Store session
    checkoutSessions.set(sessionId, session);

    // Generate hosted checkout URL
    const baseUrl = request.nextUrl.origin;
    const checkoutUrl = `${baseUrl}/checkout/${sessionId}`;

    return NextResponse.json({
      success: true,
      id: sessionId,
      object: 'checkout.session',
      url: checkoutUrl,
      amount,
      currency,
      description,
      status: 'open',
      expires_at: session.expiresAt,
      created: session.createdAt,
      merchant_id: merchant.id,
      metadata: metadata || null,
      client_reference_id: client_reference_id || null,
      success_url: success_url || null,
      cancel_url: cancel_url || null,
      test_mode: true
    });

  } catch (error) {
    console.error('Error creating checkout session:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// GET /api/checkout/sessions/:session_id - Retrieve checkout session
export async function GET(request: NextRequest) {
  try {
    // Extract session ID from URL
    const sessionId = request.nextUrl.pathname.split('/').pop();
    
    if (!sessionId) {
      return NextResponse.json(
        { error: 'Session ID is required' },
        { status: 400 }
      );
    }

    // Get session
    const session = checkoutSessions.get(sessionId);
    
    if (!session) {
      return NextResponse.json(
        { error: 'Checkout session not found' },
        { status: 404 }
      );
    }

    // Check if session is expired
    if (new Date() > new Date(session.expiresAt)) {
      session.status = 'expired';
      checkoutSessions.set(sessionId, session);
    }

    return NextResponse.json({
      success: true,
      id: session.id,
      object: 'checkout.session',
      amount: session.amount,
      currency: session.currency,
      description: session.description,
      status: session.status,
      expires_at: session.expiresAt,
      created: session.createdAt,
      merchant_id: session.merchantId,
      metadata: session.metadata || null,
      client_reference_id: session.clientReference || null,
      success_url: session.successUrl || null,
      cancel_url: session.cancelUrl || null,
      payment_intent_id: session.paymentIntentId || null,
      test_mode: true
    });

  } catch (error) {
    console.error('Error retrieving checkout session:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// Export session storage for use in other modules
export { checkoutSessions, type CheckoutSession };
