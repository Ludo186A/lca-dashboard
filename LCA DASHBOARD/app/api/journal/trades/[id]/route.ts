import { sql } from '@/lib/db'
import { NextResponse } from 'next/server'
import { calculatePnL, validateTradeData } from '@/lib/utils/journal'

export const dynamic = 'force-dynamic'

/**
 * GET /api/journal/trades/[id]
 * Get single trade detail
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const tradeId = parseInt(id)

    if (isNaN(tradeId)) {
      return NextResponse.json({ error: 'Invalid trade ID' }, { status: 400 })
    }

    const rows = await sql`
      SELECT
        t.trade_id,
        t.journal_type,
        t.entry_date,
        t.entry_time,
        t.asset_id,
        a.asset_name,
        a.asset_class,
        t.playbook_name,
        t.direction,
        t.score_at_entry,
        t.entry_price,
        t.stop_price,
        t.target_price,
        t.position_size,
        t.exit_date,
        t.exit_time,
        t.exit_price,
        t.exit_reason,
        t.outcome,
        t.pnl_points,
        t.pnl_percent,
        t.pnl_usd,
        t.chart_snapshot_path,
        t.conditions_snapshot,
        t.market_context,
        t.notes,
        t.created_at,
        t.updated_at
      FROM journal_trades t
      JOIN dim_assets a ON a.asset_id = t.asset_id
      WHERE t.trade_id = ${tradeId}
    `

    if (rows.length === 0) {
      return NextResponse.json({ error: 'Trade not found' }, { status: 404 })
    }

    // Convert NUMERIC fields (returned as strings by postgres.js) to numbers
    const numericFields = [
      'score_at_entry', 'entry_price', 'stop_price', 'target_price', 
      'position_size', 'exit_price', 'pnl_points', 'pnl_percent', 'pnl_usd'
    ]
    
    let trade = {
      ...rows[0],
      ...Object.fromEntries(
        numericFields.map(field => [
          field, 
          rows[0][field] != null ? Number(rows[0][field]) : null
        ])
      )
    }
    
    // Parse market_context JSON if it's a string
    if (trade.market_context && typeof trade.market_context === 'string') {
      try {
        trade.market_context = JSON.parse(trade.market_context)
      } catch {
        // Keep as is if parsing fails
      }
    }

    return NextResponse.json({ trade })
  } catch (err) {
    console.error('[/api/journal/trades/[id] GET]', err)
    return NextResponse.json({ error: 'Failed to load trade' }, { status: 500 })
  }
}

/**
 * PATCH /api/journal/trades/[id]
 * Update trade (close trade, edit notes, etc.)
 * 
 * Body (all optional):
 * {
 *   exit_date?: 'YYYY-MM-DD',
 *   exit_time?: 'HH:MM:SS',
 *   exit_price?: number,
 *   exit_reason?: string,
 *   notes?: string,
 *   position_size?: number,
 *   // Manual P&L (optional - if provided, uses these instead of calculating)
 *   pnl_points?: number,
 *   pnl_percent?: number,
 *   pnl_usd?: number,
 *   outcome?: 'win' | 'loss' | 'breakeven'
 * }
 */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const tradeId = parseInt(id)
    const body = await request.json()

    if (isNaN(tradeId)) {
      return NextResponse.json({ error: 'Invalid trade ID' }, { status: 400 })
    }

    // Get existing trade
    const existing = await sql`
      SELECT * FROM journal_trades WHERE trade_id = ${tradeId}
    `

    if (existing.length === 0) {
      return NextResponse.json({ error: 'Trade not found' }, { status: 404 })
    }

    const trade = existing[0]

    // Determine P&L data - use manual values if provided, otherwise calculate
    let pnlData = null
    
    // If manual P&L provided, use it directly
    if (body.pnl_points !== undefined || body.pnl_percent !== undefined || body.pnl_usd !== undefined || body.outcome) {
      pnlData = {
        pnl_points: body.pnl_points ?? null,
        pnl_percent: body.pnl_percent ?? null,
        pnl_usd: body.pnl_usd ?? null,
        outcome: body.outcome || null
      }
    } 
    // Otherwise, if closing trade with exit_price, calculate automatically
    else if (body.exit_price && !trade.exit_price) {
      try {
        pnlData = calculatePnL({
          entry_price: trade.entry_price,
          exit_price: body.exit_price,
          stop_price: trade.stop_price,
          direction: trade.direction,
          position_size: body.position_size || trade.position_size,
          contract_multiplier: 1
        })
      } catch (err: any) {
        return NextResponse.json({ 
          error: 'P&L calculation failed', 
          details: err.message 
        }, { status: 400 })
      }
    }

    // Update trade
    const result = await sql`
      UPDATE journal_trades
      SET
        exit_date = COALESCE(${body.exit_date || null}, exit_date),
        exit_time = COALESCE(${body.exit_time || null}, exit_time),
        exit_price = COALESCE(${body.exit_price || null}, exit_price),
        exit_reason = COALESCE(${body.exit_reason || null}, exit_reason),
        outcome = COALESCE(${pnlData?.outcome || null}, outcome),
        pnl_points = COALESCE(${pnlData?.pnl_points || null}, pnl_points),
        pnl_percent = COALESCE(${pnlData?.pnl_percent || null}, pnl_percent),
        pnl_usd = COALESCE(${pnlData?.pnl_usd || null}, pnl_usd),
        notes = COALESCE(${body.notes || null}, notes),
        position_size = COALESCE(${body.position_size || null}, position_size),
        updated_at = CURRENT_TIMESTAMP
      WHERE trade_id = ${tradeId}
      RETURNING *
    `

    return NextResponse.json({ 
      success: true, 
      trade: result[0],
      pnl: pnlData
    })
  } catch (err) {
    console.error('[/api/journal/trades/[id] PATCH]', err)
    return NextResponse.json({ error: 'Failed to update trade' }, { status: 500 })
  }
}

/**
 * DELETE /api/journal/trades/[id]
 * Delete trade (soft delete recommended, but this is hard delete)
 */
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const tradeId = parseInt(id)

    if (isNaN(tradeId)) {
      return NextResponse.json({ error: 'Invalid trade ID' }, { status: 400 })
    }

    // Check if trade exists
    const existing = await sql`
      SELECT trade_id FROM journal_trades WHERE trade_id = ${tradeId}
    `

    if (existing.length === 0) {
      return NextResponse.json({ error: 'Trade not found' }, { status: 404 })
    }

    // Delete trade (CASCADE will delete related journal_analysis rows)
    await sql`
      DELETE FROM journal_trades WHERE trade_id = ${tradeId}
    `

    return NextResponse.json({ 
      success: true, 
      message: 'Trade deleted successfully' 
    })
  } catch (err) {
    console.error('[/api/journal/trades/[id] DELETE]', err)
    return NextResponse.json({ error: 'Failed to delete trade' }, { status: 500 })
  }
}
