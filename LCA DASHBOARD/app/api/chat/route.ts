import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  try {
    const { message, asset } = await request.json()

    if (!message) {
      return NextResponse.json(
        { error: 'Message is required' },
        { status: 400 }
      )
    }

    // Simple response logic - in production this would connect to an LLM
    let reply = ''

    const lowerMessage = message.toLowerCase()

    if (lowerMessage.includes('hello') || lowerMessage.includes('hi')) {
      reply = `Hello! I'm your LCA trading assistant. ${asset ? `I see you're looking at ${asset.replace(/_/g, ' ')}. ` : ''}How can I help you with your analysis today?`
    } else if (lowerMessage.includes('bullish') || lowerMessage.includes('buy')) {
      reply = `For bullish setups, look for:\n• High conviction score (70+)\n• Positive COT positioning from commercials\n• Favorable seasonality in current month\n• Price near demand zones\n• Trend alignment across timeframes`
    } else if (lowerMessage.includes('bearish') || lowerMessage.includes('sell')) {
      reply = `For bearish setups, look for:\n• Low conviction score (<30)\n• Negative COT positioning\n• Unfavorable seasonality\n• Price near supply zones\n• Trend alignment to the downside`
    } else if (lowerMessage.includes('cot') || lowerMessage.includes('commitment')) {
      reply = `COT (Commitment of Traders) analysis:\n• Watch commercial positioning - they're often right at extremes\n• Strick Index above 80 = bullish extreme\n• Strick Index below 20 = bearish extreme\n• Look for divergence between price and positioning`
    } else if (lowerMessage.includes('seasonality')) {
      reply = `Seasonality patterns:\n• Green bars = >50% historical probability of up move\n• Red bars = <50% historical probability\n• 15-year patterns tend to be more reliable\n• Combine with other confluence factors`
    } else if (lowerMessage.includes('zone') || lowerMessage.includes('supply') || lowerMessage.includes('demand')) {
      reply = `Supply & Demand zones:\n• Demand zones (green) = potential support\n• Supply zones (red) = potential resistance\n• Proximal price = nearest edge of zone\n• Look for price reaction at these levels`
    } else if (asset) {
      reply = `I can help you analyze ${asset.replace(/_/g, ' ')}. You can ask about:\n• Overall market bias\n• COT positioning analysis\n• Seasonality patterns\n• Key supply/demand zones\n• Entry/exit strategies`
    } else {
      reply = `I can help you with:\n• Market analysis and bias\n• COT positioning interpretation\n• Seasonality pattern analysis\n• Supply/demand zone identification\n• Trading strategy suggestions\n\nWhat would you like to know?`
    }

    return NextResponse.json({ reply })
  } catch (error) {
    console.error('Chat API error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
