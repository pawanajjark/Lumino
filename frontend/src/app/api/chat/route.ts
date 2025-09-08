import { NextRequest, NextResponse } from 'next/server';

const CLAUDE_API_KEY = 'sk-';
const CLAUDE_API_URL = 'https://api.anthropic.com/v1/messages';

interface Message {
  id: string;
  content: string;
  role: 'user' | 'assistant';
  timestamp: Date;
}

interface PaymentContext {
  userAddress: string;
  totalPayments: number;
  totalVolumeSTX: string;
  successfulPayments: number;
  pendingPayments: number;
  failedPayments: number;
  recentPayments: Array<{
    id: number;
    description: string;
    amount: string;
    status: string;
    customer: string;
    merchant: string;
    createdAt: string;
  }>;
  paymentsByStatus: {
    succeeded: number;
    created: number;
    failed: number;
  };
}

interface ChatRequest {
  message: string;
  context: PaymentContext;
  conversationHistory: Message[];
}

export async function POST(request: NextRequest) {
  try {
    const { message, context, conversationHistory }: ChatRequest = await request.json();

    // Create system prompt with context
    const systemPrompt = `You are an AI assistant for Lumino, a Stacks-based payment platform. You help users analyze their payment data and answer questions about their dashboard.

Current user context:
- Wallet Address: ${context.userAddress}
- Total Payments: ${context.totalPayments}
- Total Volume: ${context.totalVolumeSTX} STX
- Successful Payments: ${context.successfulPayments}
- Pending Payments: ${context.pendingPayments}
- Failed Payments: ${context.failedPayments}

Recent Payments:
${context.recentPayments.map(p => 
  `- Payment #${p.id}: ${p.description} - ${p.amount} STX (${p.status}) - ${p.createdAt}`
).join('\n')}

Payment Status Breakdown:
- Succeeded: ${context.paymentsByStatus.succeeded}
- Pending: ${context.paymentsByStatus.created}
- Failed: ${context.paymentsByStatus.failed}

Guidelines:
1. Be helpful and conversational
2. Provide specific insights based on the user's actual data
3. Use emojis appropriately to make responses engaging
4. Keep responses concise but informative
5. If asked about trends, calculate percentages and provide analysis
6. Always reference actual numbers from their data
7. Suggest actionable insights when relevant
8. If you don't have enough data to answer a question, say so clearly

Remember: This is real payment data from their Lumino dashboard. Provide accurate analysis based on the numbers provided.`;

    // Prepare conversation history for Claude
    const messages = [
      ...conversationHistory.slice(-4).map(msg => ({
        role: msg.role === 'user' ? 'user' as const : 'assistant' as const,
        content: msg.content
      })),
      {
        role: 'user' as const,
        content: message
      }
    ];

    // Call Claude API
    const response = await fetch(CLAUDE_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': CLAUDE_API_KEY,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-3-7-sonnet-20250219',
        max_tokens: 1000,
        system: systemPrompt,
        messages: messages
      })
    });

    if (!response.ok) {
      const errorData = await response.text();
      console.error('Claude API error:', response.status, errorData);
      throw new Error(`Claude API error: ${response.status}`);
    }

    const data = await response.json();
    
    return NextResponse.json({
      response: data.content[0].text
    });

  } catch (error) {
    console.error('Chat API error:', error);
    
    // Fallback response based on context
    const { context } = await request.json();
    const fallbackResponse = generateFallbackResponse(context);
    
    return NextResponse.json({
      response: fallbackResponse
    });
  }
}

function generateFallbackResponse(context: PaymentContext): string {
  const successRate = context.totalPayments > 0 
    ? ((context.successfulPayments / context.totalPayments) * 100).toFixed(1)
    : '0';

  return `I'm currently experiencing connectivity issues, but I can still help with your payment data! 📊

Here's a quick overview:
• Total Volume: ${context.totalVolumeSTX} STX
• Success Rate: ${successRate}%
• Recent Activity: ${context.totalPayments} total payments

${context.pendingPayments > 0 ? `⏳ You have ${context.pendingPayments} pending payments that need attention.` : ''}
${context.failedPayments > 0 ? `⚠️ ${context.failedPayments} payments have failed - you might want to investigate these.` : ''}

Please try your question again, or ask me about specific aspects of your payment data!`;
}
