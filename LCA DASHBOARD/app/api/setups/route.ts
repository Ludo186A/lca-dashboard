import { sql } from '@/lib/db'
import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const assetName = searchParams.get('asset')
    const status = searchParams.get('status') ?? 'ACTIVE'

    if (assetName) {
      // Single asset — for Asset Detail page
      const rows = await sql`
        SELECT DISTINCT ON (s.playbook_id, s.direction)
          s.setup_id,
          s.detected_at,
          a.asset_name,
          s.playbook_id,
          s.direction,
          s.entry_level,
          s.entry_price,
          s.stop_price,
          s.target_t1,
          s.target_t2,
          s.bonus_count,
          s.risk_pct,
          s.confidence,
          s.block_a_pass,
          s.block_b_pass,
          s.conditions_detail,
          s.lvn_type,
          s.profile_shape,
          s.rate_8h,
          s.lvn_enhanced,
          s.dist_pct,
          s.rr_ratio,
          s.status,
          s.setup_stage,
          s.invalidation_reason,
          s.updated_at
        FROM fact_setups s
        JOIN dim_assets a ON a.asset_id = s.asset_id
        WHERE a.asset_name = ${assetName}
          AND s.status = ${status}
        ORDER BY s.playbook_id, s.direction, s.detected_at DESC, s.confidence DESC
      `
      return NextResponse.json({ setups: rows })
    }

    // All assets — for Overview page
    const rows = await sql`
      SELECT
        s.setup_id,
        s.detected_at,
        a.asset_name,
        a.asset_class,
        s.playbook_id,
        s.direction,
        s.entry_level,
        s.entry_price,
        s.target_t1,
        s.target_t2,
        s.bonus_count,
        s.risk_pct,
        s.confidence,
        s.block_a_pass,
        s.block_b_pass,
        s.lvn_type,
        s.profile_shape,
        s.rate_8h,
        s.lvn_enhanced,
        s.dist_pct,
        s.rr_ratio,
        s.status,
        s.setup_stage,
        s.updated_at
      FROM fact_setups s
      JOIN dim_assets a ON a.asset_id = s.asset_id
      WHERE s.status = ${status}
      ORDER BY
        s.detected_at DESC,
        s.confidence DESC,
        s.rate_8h DESC NULLS LAST
    `
    return NextResponse.json({ setups: rows, count: rows.length })
  } catch (err) {
    console.error('[/api/setups]', err)
    return NextResponse.json({ error: 'Failed to load setups' }, { status: 500 })
  }
}
