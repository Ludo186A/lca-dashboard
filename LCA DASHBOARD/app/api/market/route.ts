import { sql, type AssetWithScore, type RORO } from '@/lib/db'
import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'
export const revalidate = 0

export async function GET() {
  try {
    // Get all assets with their latest scores using DISTINCT ON
    const assets = await sql`
      SELECT 
        a.asset_id,
        a.asset_name,
        a.asset_class as asset_category,
        COALESCE(s.score_total, 0) as score_total,
        COALESCE(s.conviction_label, 'NO_EDGE') as conviction_label,
        COALESCE(s.conviction_label, 'NO_EDGE') as conviction,
        COALESCE(s.dominant_direction, 'MIXED') as dominant_direction,
        COALESCE(s.dominant_direction, 'MIXED') as directional_bias
      FROM dim_assets a
      LEFT JOIN (
        SELECT DISTINCT ON (asset_id) 
          asset_id, score_total, conviction_label, dominant_direction
        FROM fact_scores 
        ORDER BY asset_id, date DESC, updated_at DESC
      ) s ON a.asset_id = s.asset_id
      ORDER BY s.score_total DESC NULLS LAST
    ` as unknown as AssetWithScore[]

    // Get active modules per asset from edge signals (filter by latest date)
    const activeModulesResult = await sql`
      SELECT asset_id,
        ARRAY_AGG(DISTINCT
          CASE
            WHEN signal_type LIKE 'edge_cot%' THEN 'cot'
            WHEN signal_type LIKE 'edge_valuation%' THEN 'val'
            WHEN signal_type LIKE 'edge_trend%' THEN 'trend'
            WHEN signal_type LIKE 'edge_vp%' THEN 'vp'
            WHEN signal_type LIKE 'edge_sd%' THEN 'sd'
            WHEN signal_type LIKE 'edge_seasonality%' THEN 'seas'
          END
        ) FILTER (WHERE signal_type LIKE 'edge_%') AS active_modules
      FROM fact_signals
      WHERE date = (SELECT MAX(date) FROM fact_signals)
      GROUP BY asset_id
    ` as unknown as { asset_id: number; active_modules: string[] | null }[]

    // Merge active modules into assets
    const activeModulesMap = new Map(
      activeModulesResult.map(r => [r.asset_id, r.active_modules?.filter(Boolean) || []])
    )
    
    const assetsWithModules = assets.map(asset => ({
      ...asset,
      active_modules: activeModulesMap.get(asset.asset_id) || []
    }))

    // Get latest RORO data
    const roroResult = await sql`
      SELECT roro_id as id, z_roro, z_spreads, z_equities, z_liquidity, z_goldcurrency,
             consensus_regime as regime, murphy_regime, date, created_at
      FROM fact_roro
      ORDER BY date DESC
      LIMIT 1
    ` as unknown as RORO[]

    const roro = roroResult[0] || { id: 0, z_roro: 0, regime: 'NEUTRAL', murphy_regime: null, date: new Date().toISOString(), created_at: new Date().toISOString() }

    return NextResponse.json({
      assets: assetsWithModules,
      roro,
      timestamp: new Date().toISOString()
    })
  } catch (error) {
    console.error('Error fetching market data:', error)
    return NextResponse.json(
      { error: 'Failed to fetch market data' },
      { status: 500 }
    )
  }
}
