import { sql } from '@/lib/db'
import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

/**
 * GET /api/journal/prefill?asset={asset_name}
 * Returns pre-fill data for new trade: score, setups, current context
 */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const assetName = searchParams.get('asset')

    if (!assetName) {
      return NextResponse.json(
        { error: 'asset parameter required' },
        { status: 400 }
      )
    }

    // Get asset info with latest score
    const assetResult = await sql`
      SELECT
        a.asset_id,
        a.asset_name,
        a.asset_class,
        s.score_total,
        s.conviction_label,
        s.dominant_direction,
        s.date as score_date
      FROM dim_assets a
      LEFT JOIN (
        SELECT DISTINCT ON (asset_id)
          asset_id, score_total, conviction_label, dominant_direction, date
        FROM fact_scores
        ORDER BY asset_id, date DESC, updated_at DESC
      ) s ON s.asset_id = a.asset_id
      WHERE a.asset_name = ${assetName}
    `

    if (assetResult.length === 0) {
      return NextResponse.json(
        { error: 'Asset not found' },
        { status: 404 }
      )
    }

    const asset = assetResult[0]

    // Get active modules for this asset (optional)
    let active_modules: string[] = []
    try {
      const modulesResult = await sql`
        SELECT
          CASE
            WHEN signal_type LIKE 'edge_cot%' THEN 'cot'
            WHEN signal_type LIKE 'edge_valuation%' THEN 'val'
            WHEN signal_type LIKE 'edge_trend%' THEN 'trend'
            WHEN signal_type LIKE 'edge_vp%' THEN 'vp'
            WHEN signal_type LIKE 'edge_sd%' THEN 'sd'
            WHEN signal_type LIKE 'edge_seasonality%' THEN 'seas'
            WHEN signal_type LIKE 'edge_sunday_open%' THEN 'so'
            WHEN signal_type LIKE 'edge_oi%' THEN 'oi'
            WHEN signal_type LIKE 'edge_events%' THEN 'ev'
            WHEN signal_type LIKE 'edge_balance%' THEN 'bg'
          END as module
        FROM fact_signals
        WHERE asset_id = ${asset.asset_id}
          AND date = (SELECT MAX(date) FROM fact_signals)
          AND signal_type LIKE 'edge_%'
        GROUP BY 1
        HAVING 1 IS NOT NULL
      `
      active_modules = modulesResult.map(r => r.module).filter(Boolean)
    } catch (modulesErr) {
      console.log('Modules data not available:', modulesErr)
    }

    // Get active setups for this asset
    const setupsResult = await sql`
      SELECT
        s.setup_id,
        s.playbook_id,
        s.direction,
        s.entry_level,
        s.entry_price,
        s.stop_price,
        s.target_t1,
        s.target_t2,
        s.risk_pct,
        s.confidence,
        s.bonus_count,
        s.conditions_detail,
        s.lvn_type,
        s.profile_shape,
        s.rate_8h,
        s.detected_at
      FROM fact_setups s
      WHERE s.asset_id = ${asset.asset_id}
        AND s.status = 'ACTIVE'
        AND s.detected_at >= CURRENT_DATE - 7
      ORDER BY s.confidence DESC, s.detected_at DESC
    `

    // Get latest price (optional - table may not exist)
    let current_price = null
    try {
      const priceResult = await sql`
        SELECT close as current_price
        FROM fact_ohlcv_continuous_1h
        WHERE asset_id = ${asset.asset_id}
        ORDER BY timestamp DESC
        LIMIT 1
      `
      current_price = priceResult[0]?.current_price || null
    } catch (priceErr) {
      // Table may not exist, skip price
      console.log('Price data not available:', priceErr)
    }

    return NextResponse.json({
      asset_name: asset.asset_name,
      asset_class: asset.asset_class,
      score_at_entry: asset.score_total,
      conviction: asset.conviction_label,
      dominant_direction: asset.dominant_direction,
      score_date: asset.score_date,
      active_modules,
      current_price,
      active_setups: setupsResult.map(s => ({
        setup_id: s.setup_id,
        playbook_id: s.playbook_id,
        playbook_name: s.playbook_id,
        direction: s.direction,
        entry_level: s.entry_level,
        entry_price: s.entry_price,
        stop_price: s.stop_price,
        target_price: s.target_t1,
        target_t2: s.target_t2,
        risk_pct: s.risk_pct,
        confidence: s.confidence,
        bonus_count: s.bonus_count,
        lvn_type: s.lvn_type,
        profile_shape: s.profile_shape,
        rate_8h: s.rate_8h,
        detected_at: s.detected_at,
        conditions_detail: s.conditions_detail
      }))
    })
  } catch (err) {
    console.error('[/api/journal/prefill] ERROR:', err)
    return NextResponse.json(
      { error: 'Failed to load prefill data', details: String(err) },
      { status: 500 }
    )
  }
}
