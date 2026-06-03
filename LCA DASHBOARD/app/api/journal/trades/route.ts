import { sql } from '@/lib/db'
import { NextResponse } from 'next/server'
import { calculatePnL, validateTradeData } from '@/lib/utils/journal'
import { exec } from 'child_process'
import { promisify } from 'util'
import path from 'path'

const execAsync = promisify(exec)

export const dynamic = 'force-dynamic'

/**
 * GET /api/journal/trades
 * List trades with optional filters
 * 
 * Query params:
 * - journal_type: 'trader' | 'agent' | 'all' (default: 'all')
 * - asset: asset_name filter (optional)
 * - playbook: playbook_name filter (optional)
 * - outcome: 'win' | 'loss' | 'breakeven' | 'open' (optional)
 * - from_date: YYYY-MM-DD (optional)
 * - to_date: YYYY-MM-DD (optional)
 * - limit: number of results (default: 50)
 */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const journalType = searchParams.get('journal_type') ?? 'all'
    const assetName = searchParams.get('asset')
    const playbook = searchParams.get('playbook')
    const outcome = searchParams.get('outcome')
    const fromDate = searchParams.get('from_date')
    const toDate = searchParams.get('to_date')
    const limit = parseInt(searchParams.get('limit') ?? '50')

    // Query with optional filters using OR conditions
    const rows = await sql`
      SELECT
        t.trade_id,
        t.journal_type,
        t.entry_date,
        t.entry_time,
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
        t.notes,
        t.created_at,
        t.updated_at
      FROM journal_trades t
      JOIN dim_assets a ON a.asset_id = t.asset_id
      WHERE (${journalType} = 'all' OR t.journal_type = ${journalType})
        AND (${assetName}::text IS NULL OR a.asset_name = ${assetName})
        AND (${playbook}::text IS NULL OR t.playbook_name = ${playbook})
        AND (${outcome}::text IS NULL OR t.outcome = ${outcome})
        AND (${fromDate}::date IS NULL OR t.entry_date >= ${fromDate}::date)
        AND (${toDate}::date IS NULL OR t.entry_date <= ${toDate}::date)
      ORDER BY t.entry_date DESC, t.created_at DESC
      LIMIT ${limit}
    `

    // Convert NUMERIC fields (returned as strings by postgres.js) to numbers
    const numericFields = [
      'score_at_entry', 'entry_price', 'stop_price', 'target_price', 
      'position_size', 'exit_price', 'pnl_points', 'pnl_percent', 'pnl_usd'
    ]
    
    const trades = rows.map(row => {
      const converted = {
        ...row,
        ...Object.fromEntries(
          numericFields.map(field => [
            field, 
            row[field] != null ? Number(row[field]) : null
          ])
        )
      }
      // Parse market_context JSON if it's a string
      if (row.market_context && typeof row.market_context === 'string') {
        try {
          converted.market_context = JSON.parse(row.market_context)
        } catch {
          converted.market_context = row.market_context
        }
      }
      return converted
    })

    return NextResponse.json({ 
      trades, 
      count: trades.length,
      filters: { journalType, assetName, playbook, outcome, fromDate, toDate }
    })
  } catch (err) {
    console.error('[/api/journal/trades GET]', err)
    return NextResponse.json({ error: 'Failed to load trades' }, { status: 500 })
  }
}

/**
 * POST /api/journal/trades
 * Create a new trade (log entry)
 * 
 * Body:
 * {
 *   journal_type: 'trader' | 'agent',
 *   entry_date: 'YYYY-MM-DD',
 *   entry_time?: 'HH:MM:SS',
 *   asset_name: string,  // Will be resolved to asset_id
 *   playbook_name?: string,
 *   direction: 'LONG' | 'SHORT',
 *   score_at_entry?: number,
 *   entry_price: number,
 *   stop_price: number,
 *   target_price?: number,
 *   position_size?: number,
 *   conditions_snapshot?: object,
 *   notes?: string
 * }
 * 
 * Chart snapshot is generated automatically after trade creation.
 */
export async function POST(request: Request) {
  try {
    const body = await request.json()

    // Validate required fields
    const validation = validateTradeData(body)
    if (!validation.valid) {
      return NextResponse.json({ 
        error: 'Validation failed', 
        details: validation.errors 
      }, { status: 400 })
    }

    // Resolve asset_name to asset_id
    const assetResult = await sql`
      SELECT asset_id FROM dim_assets WHERE asset_name = ${body.asset_name}
    `
    if (assetResult.length === 0) {
      return NextResponse.json({ 
        error: 'Asset not found', 
        details: `No asset found with name: ${body.asset_name}`
      }, { status: 404 })
    }
    const asset_id = assetResult[0].asset_id

    // Fetch market context for this asset
    let marketContext = null
    try {
      // Get score data
      const scoreResult = await sql`
        SELECT 
          score_total,
          conviction_label,
          dominant_direction,
          score_cot,
          score_val,
          score_trend,
          score_vp
        FROM fact_scores
        WHERE asset_id = ${asset_id}
        ORDER BY date DESC, updated_at DESC
        LIMIT 1
      `
      
      // Get active signals
      const signalsResult = await sql`
        SELECT 
          signal_type,
          signal_value
        FROM fact_signals
        WHERE asset_id = ${asset_id}
          AND date = (SELECT MAX(date) FROM fact_signals WHERE asset_id = ${asset_id})
          AND (signal_type LIKE 'edge_cot%' 
            OR signal_type LIKE 'edge_valuation%'
            OR signal_type LIKE 'edge_trend%'
            OR signal_type LIKE 'edge_vp%'
            OR signal_type LIKE 'edge_sd%')
      `
      
      // Build market context
      marketContext = {
        score_at_entry: scoreResult[0]?.score_total || null,
        conviction: scoreResult[0]?.conviction_label || null,
        dominant_direction: scoreResult[0]?.dominant_direction || null,
        score_breakdown: {
          cot: scoreResult[0]?.score_cot || null,
          valuation: scoreResult[0]?.score_val || null,
          trend: scoreResult[0]?.score_trend || null,
          vp: scoreResult[0]?.score_vp || null
        },
        active_signals: signalsResult.map(s => ({
          type: s.signal_type,
          value: s.signal_value
        })),
        captured_at: new Date().toISOString()
      }
    } catch (ctxErr) {
      console.error('[Market context fetch failed]', ctxErr)
      // Continue without market context if fetch fails
    }

    // Insert trade with outcome = 'open'
    const result = await sql`
      INSERT INTO journal_trades (
        journal_type,
        entry_date,
        entry_time,
        asset_id,
        playbook_name,
        direction,
        score_at_entry,
        entry_price,
        stop_price,
        target_price,
        position_size,
        chart_snapshot_path,
        conditions_snapshot,
        market_context,
        notes,
        outcome
      ) VALUES (
        ${body.journal_type},
        ${body.entry_date},
        ${body.entry_time || null},
        ${asset_id},
        ${body.playbook_name || null},
        ${body.direction},
        ${body.score_at_entry || null},
        ${body.entry_price},
        ${body.stop_price},
        ${body.target_price || null},
        ${body.position_size || null},
        ${null},  -- chart_snapshot_path will be updated after generation
        ${body.conditions_snapshot ? JSON.stringify(body.conditions_snapshot) : null},
        ${marketContext ? JSON.stringify(marketContext) : null},
        ${body.notes || null},
        'open'
      )
      RETURNING trade_id, created_at
    `

    const trade_id = result[0].trade_id
    let chart_path = null

    // Generate chart snapshot asynchronously (don't block response)
    try {
      const scriptPath = path.join(process.cwd(), '..', 'etl', 'generate_journal_chart.py')
      const { stdout } = await execAsync(
        `python "${scriptPath}" --asset "${body.asset_name}" --trade-id ${trade_id}`,
        { timeout: 60000 }  // 60 second timeout
      )
      
      // Extract path from output
      const match = stdout.match(/Journal chart saved: (.+)/)
      if (match) {
        chart_path = match[1].trim()
        
        // Update trade with chart path
        await sql`
          UPDATE journal_trades 
          SET chart_snapshot_path = ${chart_path}
          WHERE trade_id = ${trade_id}
        `
      }
    } catch (chartErr) {
      console.error('[Chart generation failed]', chartErr)
      // Don't fail the trade creation if chart fails
    }

    return NextResponse.json({ 
      success: true, 
      trade: {
        trade_id,
        created_at: result[0].created_at,
        chart_snapshot_path: chart_path
      }
    }, { status: 201 })
  } catch (err: any) {
    console.error('[/api/journal/trades POST]', err)
    
    // Handle unique constraint violation
    if (err.code === '23505') {
      return NextResponse.json({ 
        error: 'Duplicate trade entry',
        details: 'A trade with this combination already exists'
      }, { status: 409 })
    }

    return NextResponse.json({ error: 'Failed to create trade' }, { status: 500 })
  }
}
