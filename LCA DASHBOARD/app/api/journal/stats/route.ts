import { sql } from '@/lib/db'
import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

/**
 * GET /api/journal/stats
 * Get journal analytics and statistics
 * 
 * Query params:
 * - journal_type: 'trader' | 'agent' | 'all' (default: 'all')
 * - from_date: YYYY-MM-DD (optional)
 * - to_date: YYYY-MM-DD (optional)
 * 
 * Returns:
 * {
 *   summary: { total_trades, win_rate, avg_r, max_drawdown, best_trade, worst_trade },
 *   by_asset: [ { asset_name, trades, win_rate, avg_r } ],
 *   by_playbook: [ { playbook_name, trades, win_rate, avg_r } ],
 *   by_outcome: { win: count, loss: count, breakeven: count, open: count },
 *   equity_curve: [ { date, cumulative_r } ]
 * }
 */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const journalType = searchParams.get('journal_type') ?? 'all'
    const fromDate = searchParams.get('from_date')
    const toDate = searchParams.get('to_date')

    // Summary stats
    const summaryRows = await sql`
      SELECT
        COUNT(*) as total_trades,
        COUNT(*) FILTER (WHERE outcome = 'win') as wins,
        COUNT(*) FILTER (WHERE outcome = 'loss') as losses,
        COUNT(*) FILTER (WHERE outcome = 'breakeven') as breakevens,
        COUNT(*) FILTER (WHERE outcome = 'open') as open_trades,
        ROUND(AVG(pnl_percent) FILTER (WHERE outcome IN ('win', 'loss', 'breakeven')), 2) as avg_r,
        MAX(pnl_percent) as best_trade_r,
        MIN(pnl_percent) as worst_trade_r,
        SUM(pnl_usd) FILTER (WHERE outcome IN ('win', 'loss', 'breakeven')) as total_pnl_usd
      FROM journal_trades
      WHERE (${journalType} = 'all' OR journal_type = ${journalType})
        AND (${fromDate}::date IS NULL OR entry_date >= ${fromDate}::date)
        AND (${toDate}::date IS NULL OR entry_date <= ${toDate}::date)
    `

    const summary = summaryRows[0]
    const winRate = summary.total_trades > 0 
      ? Math.round((summary.wins / (summary.wins + summary.losses + summary.breakevens)) * 100) 
      : 0

    // By asset
    const byAssetRows = await sql`
      SELECT
        a.asset_name,
        COUNT(*) as trades,
        COUNT(*) FILTER (WHERE t.outcome = 'win') as wins,
        COUNT(*) FILTER (WHERE t.outcome = 'loss') as losses,
        ROUND(AVG(t.pnl_percent) FILTER (WHERE t.outcome IN ('win', 'loss', 'breakeven')), 2) as avg_r
      FROM journal_trades t
      JOIN dim_assets a ON a.asset_id = t.asset_id
      WHERE (${journalType} = 'all' OR t.journal_type = ${journalType})
        AND (${fromDate}::date IS NULL OR t.entry_date >= ${fromDate}::date)
        AND (${toDate}::date IS NULL OR t.entry_date <= ${toDate}::date)
        AND t.outcome IN ('win', 'loss', 'breakeven')
      GROUP BY a.asset_name
      ORDER BY trades DESC
    `

    const byAsset = byAssetRows.map(row => ({
      ...row,
      win_rate: row.trades > 0 ? Math.round((row.wins / (row.wins + row.losses)) * 100) : 0
    }))

    // By playbook
    const byPlaybookRows = await sql`
      SELECT
        playbook_name,
        COUNT(*) as trades,
        COUNT(*) FILTER (WHERE outcome = 'win') as wins,
        COUNT(*) FILTER (WHERE outcome = 'loss') as losses,
        ROUND(AVG(pnl_percent) FILTER (WHERE outcome IN ('win', 'loss', 'breakeven')), 2) as avg_r
      FROM journal_trades
      WHERE (${journalType} = 'all' OR journal_type = ${journalType})
        AND (${fromDate}::date IS NULL OR entry_date >= ${fromDate}::date)
        AND (${toDate}::date IS NULL OR entry_date <= ${toDate}::date)
        AND outcome IN ('win', 'loss', 'breakeven')
        AND playbook_name IS NOT NULL
      GROUP BY playbook_name
      ORDER BY trades DESC
    `

    const byPlaybook = byPlaybookRows.map(row => ({
      ...row,
      win_rate: row.trades > 0 ? Math.round((row.wins / (row.wins + row.losses)) * 100) : 0
    }))

    // By outcome
    const byOutcome = {
      win: summary.wins,
      loss: summary.losses,
      breakeven: summary.breakevens,
      open: summary.open_trades
    }

    // Equity curve (cumulative R)
    const equityCurveRows = await sql`
      SELECT
        entry_date as date,
        SUM(pnl_percent) OVER (ORDER BY entry_date, trade_id) as cumulative_r
      FROM journal_trades
      WHERE (${journalType} = 'all' OR journal_type = ${journalType})
        AND (${fromDate}::date IS NULL OR entry_date >= ${fromDate}::date)
        AND (${toDate}::date IS NULL OR entry_date <= ${toDate}::date)
        AND outcome IN ('win', 'loss', 'breakeven')
      ORDER BY entry_date, trade_id
    `

    // Helper to convert potential string numbers to actual numbers
    const toNum = (val: any) => val != null ? Number(val) : 0

    return NextResponse.json({
      summary: {
        total_trades: summary.total_trades,
        win_rate: winRate,
        avg_r: toNum(summary.avg_r),
        best_trade_r: toNum(summary.best_trade_r),
        worst_trade_r: toNum(summary.worst_trade_r),
        total_pnl_usd: toNum(summary.total_pnl_usd)
      },
      by_asset: byAsset.map((row: any) => ({
        ...row,
        avg_r: toNum(row.avg_r)
      })),
      by_playbook: byPlaybook.map((row: any) => ({
        ...row,
        avg_r: toNum(row.avg_r)
      })),
      by_outcome: byOutcome,
      equity_curve: equityCurveRows.map(row => ({
        ...row,
        cumulative_r: toNum(row.cumulative_r)
      }))
    })
  } catch (err) {
    console.error('[/api/journal/stats GET]', err)
    return NextResponse.json({ error: 'Failed to load stats' }, { status: 500 })
  }
}
