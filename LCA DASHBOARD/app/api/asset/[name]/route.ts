import { sql, type Asset, type Score, type COT, type Valuation, type ValuationStats, type Seasonality, type SeasonalityWeekly, type SeasonalityDaily, type SeasonalIntelligence, type CriticalDate, type YearClassification, type Trend, type TrendPerformance, type SupplyDemandZone, type SdStatistics, type Signal, type VpLevel, type Setup } from '@/lib/db'
import { NextResponse } from 'next/server'
import * as fs from 'fs'
import * as path from 'path'

export const dynamic = 'force-dynamic'

export async function GET(
  request: Request,
  { params }: { params: Promise<{ name: string }> }
) {
  try {
    const { name } = await params
    const assetName = decodeURIComponent(name)

    // Get asset
    const assetResult = await sql`
      SELECT asset_id, asset_name, asset_class as asset_category, created_at
      FROM dim_assets
      WHERE asset_name = ${assetName}
      LIMIT 1
    ` as unknown as Asset[]

    if (assetResult.length === 0) {
      return NextResponse.json(
        { error: 'Asset not found' },
        { status: 404 }
      )
    }

    const asset = assetResult[0]
    const assetId = asset.asset_id

    // Fetch all related data in parallel
    const [scoreResult, cotResult, valuationResult, valuationStatsResult, seasonalityResult, seasonalityWeeklyResult, seasonalityDailyResult, trendResult, zonesResult, signalsResult, vpLevelsResult, atrResult, atrWarningsResult, trendPerfResult, oiResult, assetProfileResult, setupsResult, sessionSignalsResult, latestSessionDayResult, sessionStatsResult] = await Promise.all([
      // Score query - order by updated_at DESC
      sql`
        SELECT score_id as id, asset_id, score_total,
               conviction_label, conviction_label as conviction,
               dominant_direction, dominant_direction as directional_bias,
               narrative, modules_aligned,
               score_cot, score_valuation, score_trend, score_seasonality,
               score_vp, score_oi, score_sunday_open, score_balance_gauge,
               score_ev, score_session,
               cot_direction, val_direction, trend_direction, seas_direction,
               vp_direction, oi_direction, so_direction, bg_direction, session_direction,
               updated_at
        FROM fact_scores
        WHERE asset_id = ${assetId}
        ORDER BY date DESC
        LIMIT 1
      ` as unknown as Promise<Score[]>,
      
      // COT query - 2 rows to enable WoW delta calculation
      sql`
        SELECT cot_id as id, asset_id, strick_index, commercial_net, lev_money_net, retail_net,
               open_interest,
               oi_change_1w as open_interest_change_1w,
               oi_change_4w as open_interest_change_4w,
               oi_change_13w as open_interest_change_13w,
               is_extreme, extreme_type,
               lev_money_flip, lev_money_roc_1w,
               lev_money_bear_divergence, lev_money_crowded,
               large_spec_index, small_spec_index,
               date,
               created_at as updated_at
        FROM fact_cot
        WHERE asset_id = ${assetId}
        ORDER BY date DESC
        LIMIT 2
      ` as unknown as Promise<COT[]>,
      
      // Valuation query - return ALL rows for multiple benchmarks and timeframes
      sql`
        SELECT valuation_id as id, asset_id, valuation_zscore, extreme_type, is_extreme, threshold_used, benchmark, timeframe, created_at as updated_at
        FROM fact_valuation
        WHERE asset_id = ${assetId}
        ORDER BY date DESC, timeframe DESC, benchmark ASC
        LIMIT 12
      ` as unknown as Promise<Valuation[]>,
      
      // Valuation stats — WR/lag/MFE/MAE per (timeframe, benchmark, type)
      sql`
        SELECT asset_id, timeframe, benchmark, type, n_events,
               wr_reversal_pct, avg_lag_periods, avg_mfe_pct, avg_mae_pct, mfe_mae_ratio
        FROM fact_valuation_stats
        WHERE asset_id = ${assetId}
        ORDER BY timeframe, benchmark, type
      ` as unknown as Promise<ValuationStats[]>,

      // Seasonality query — all months × all windows, no LIMIT
      sql`
        SELECT seasonality_id as id, asset_id, month, up_frequency_pct, avg_return,
               confidence_level, window_years, is_current_month, sample_size
        FROM fact_seasonality
        WHERE asset_id = ${assetId}
        ORDER BY window_years DESC, month ASC
      ` as unknown as Promise<Seasonality[]>,
      
      // Seasonality Weekly query — all weeks × all windows, no LIMIT
      sql`
        SELECT id, asset_id, week, up_frequency_pct, avg_return,
               confidence_level, window_years, is_current_week, sample_size
        FROM fact_seasonality_weekly
        WHERE asset_id = ${assetId}
        ORDER BY window_years DESC, week ASC
      ` as unknown as Promise<SeasonalityWeekly[]>,
      
      // Seasonality Daily query — all days × all windows, no LIMIT
      sql`
        SELECT id, asset_id, day_of_week, day_name, up_frequency_pct, avg_return,
               confidence_level, window_years, sample_size
        FROM fact_seasonality_daily
        WHERE asset_id = ${assetId}
        ORDER BY window_years DESC, day_of_week ASC
      ` as unknown as Promise<SeasonalityDaily[]>,
      
      // Trend query
      sql`
        SELECT trend_id as id, asset_id, signal_5d, signal_10d, signal_20d, signal_50d, signal_100d, created_at as updated_at
        FROM fact_trend
        WHERE asset_id = ${assetId}
        ORDER BY date DESC
        LIMIT 1
      ` as unknown as Promise<Trend[]>,
      
      // Zones query — pre-classified by extractor (valid_for_price / nearest_supply / nearest_demand)
      // No business logic here — all classification done in extract_supply_demand.py
      sql`
        SELECT zone_id as id, asset_id, zone_type, direction,
               proximal as proximal_price, distal as distal_price,
               formed_date, is_active, touched, touch_count, days_to_touch,
               reaction_5d, reaction_10d, favorable, volume_ratio,
               valid_for_price, nearest_supply, nearest_demand,
               grade, score, vol_score, range_score, formation_score,
               vol_percentile, efficiency_ratio, formation_impulse_ratio,
               formation_volume, formation_volume_ratio, atr14, atr_ratio,
               created_at
        FROM fact_supply_demand_zones
        WHERE asset_id = ${assetId}
          AND is_active = true
        ORDER BY proximal DESC
      ` as unknown as Promise<SupplyDemandZone[]>,
      
      // Signals query - VP, edge, macro and other signal types
      sql`
        SELECT signal_id as id, asset_id, signal_type, direction, strength, value, notes, created_at as updated_at
        FROM fact_signals
        WHERE asset_id = ${assetId}
          AND (signal_type LIKE 'VP_%'
            OR signal_type LIKE 'edge_%'
            OR signal_type LIKE 'SD_%'
            OR signal_type LIKE 'BG_%'
            OR signal_type LIKE 'SO_%'
            OR signal_type LIKE 'OI_%'
            OR signal_type LIKE 'ATR_SESSION_%'
            OR signal_type = 'DXY_REGIME'
            OR signal_type = 'YIELD_CURVE_REGIME'
            OR signal_type = 'FIB_PULLBACK')
          AND date >= CURRENT_DATE - INTERVAL '7 days'
        ORDER BY date DESC, value DESC NULLS LAST
      ` as unknown as Promise<Signal[]>,

      // VP levels query - all 6 levels from PostgreSQL (use latest available date)
      sql`
        SELECT level, weeks_ago, level_price, current_price, dist_pct,
               direction, price_momentum, reaction_direction, setup_type,
               context, regime_macro, regime_weekly,
               rate_8h, ci_lo, ci_hi, n_touches, strength, in_alert_zone
        FROM fact_vp_levels
        WHERE asset_id = ${assetId}
          AND date = (SELECT MAX(date) FROM fact_vp_levels WHERE asset_id = ${assetId})
        ORDER BY weeks_ago, level
      ` as unknown as Promise<VpLevel[]>,

      // ATR / Volatility regime
      sql`
        SELECT atr_1h, atr_4h, atr_1d, atr_1d_pct, vol_percentile, volatility_regime, 
               daily_atr_consumed_pct, weekly_atr_consumed_pct, date
        FROM fact_atr
        WHERE asset_id = ${assetId}
        ORDER BY date DESC
        LIMIT 1
      ` as unknown as Promise<any[]>,

      // ATR Warnings
      sql`
        SELECT warning_type, priority, message, action_suggestion, 
               probability, sample_size, pattern_matched, date
        FROM fact_atr_warnings
        WHERE asset_id = ${assetId}
          AND date = (SELECT MAX(date) FROM fact_atr_warnings WHERE asset_id = ${assetId})
        ORDER BY 
          CASE priority 
            WHEN 'HIGH' THEN 1 
            WHEN 'MEDIUM' THEN 2 
            WHEN 'LOW' THEN 3 
          END
      ` as unknown as Promise<any[]>,

      // Trend performance — win rates and edges by signal type/direction
      sql`
        SELECT signal_type, direction, signal_count,
               hit_rate_5d, hit_rate_10d, hit_rate_20d, baseline_wr_5d,
               edge_5d, edge_10d, edge_20d, avg_return_5d, avg_return_20d
        FROM fact_trend_performance
        WHERE asset_id = ${assetId}
        ORDER BY signal_type, direction
      ` as unknown as Promise<TrendPerformance[]>,

      // OI signals from dedicated PostgreSQL table (source of truth)
      sql`
        SELECT signal_type, direction, strength, trend_health,
               oi_mom_13w, oi_mom_4w, oi_roc_4w, notes, date
        FROM fact_oi_signals
        WHERE asset_id = ${assetId}
          AND date = (SELECT MAX(date) FROM fact_oi_signals WHERE asset_id = ${assetId})
        ORDER BY signal_type
      ` as unknown as Promise<any[]>,

      // Asset profile — structural behavioral standards (quarterly)
      sql`
        SELECT asset_name, computed_at, lookback_years, regime_summary, profile_text, profile_json
        FROM fact_asset_profiles
        WHERE asset_name = ${assetName}
        LIMIT 1
      ` as unknown as Promise<any[]>,

      // Active setups for this asset
      sql`
        SELECT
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
          AND s.status = 'ACTIVE'
        ORDER BY s.detected_at DESC, s.confidence DESC
      ` as unknown as Promise<any[]>,

      // Session Analysis signals — most recent for each signal type (may have different dates)
      sql`
        SELECT signal_type, direction, strength, value, notes, date
        FROM fact_signals
        WHERE asset_id = ${assetId}
          AND signal_type = 'SESSION_ASIAN_CLASS'
          AND date = (SELECT MAX(date) FROM fact_signals WHERE asset_id = ${assetId} AND signal_type = 'SESSION_ASIAN_CLASS')
        UNION ALL
        SELECT signal_type, direction, strength, value, notes, date
        FROM fact_signals
        WHERE asset_id = ${assetId}
          AND signal_type = 'SESSION_SWEEP_BIAS'
          AND date = (SELECT MAX(date) FROM fact_signals WHERE asset_id = ${assetId} AND signal_type = 'SESSION_SWEEP_BIAS')
        UNION ALL
        SELECT signal_type, direction, strength, value, notes, date
        FROM fact_signals
        WHERE asset_id = ${assetId}
          AND signal_type = 'SESSION_CONTINUATION_EDGE'
          AND date = (SELECT MAX(date) FROM fact_signals WHERE asset_id = ${assetId} AND signal_type = 'SESSION_CONTINUATION_EDGE')
        ORDER BY signal_type ASC
      ` as unknown as Promise<any[]>,

      // Latest session day — raw OHLC + derived features for narrative
      sql`
        SELECT date, asian_open, asian_high, asian_low, asian_close, asian_range,
               london_open, london_high, london_low, london_close, london_range,
               ny_open, ny_high, ny_low, ny_close, ny_range,
               atr14, range_ratio, asian_class,
               london_sweeps_high, london_sweeps_low, london_sweeps_both,
               london_dir, ny_dir, day_close_dir, london_ny_continuation
        FROM fact_session_days
        WHERE asset_id = ${assetId}
        ORDER BY date DESC
        LIMIT 1
      ` as unknown as Promise<any[]>,

      // Session stats — conditional probabilities based on asian_class
      sql`
        SELECT asset_id, condition, stat_group, n,
               sweep_high_pct, sweep_low_pct, sweep_both_pct, sweep_neither_pct,
               close_up_after_sweep_high_pct, close_dn_after_sweep_low_pct,
               continuation_pct, edge_vs_50
        FROM fact_session_stats
        WHERE asset_id = ${assetId}
          AND condition IN ('ASIAN_ACCUMULATION', 'ASIAN_NORMAL', 'ASIAN_EXPANSION',
                           'ASIAN_ACCUMULATION_LONDON_UP', 'ASIAN_ACCUMULATION_LONDON_DOWN',
                           'ASIAN_NORMAL_LONDON_UP', 'ASIAN_NORMAL_LONDON_DOWN',
                           'ALL_DAYS')
        ORDER BY condition, stat_group
      ` as unknown as Promise<any[]>
    ])

    // Read seasonality CSVs from template outputs
    const projectRoot = process.cwd()
    const seasonalityDir = path.join(projectRoot, '..', 'research', 'seasonality', 'outputs', assetName)
    const trendDir = path.join(projectRoot, '..', 'research', 'trend', 'outputs', assetName)

    const readCsv = (filename: string): string[][] => {
      try {
        const filePath = path.join(seasonalityDir, filename)
        if (!fs.existsSync(filePath)) return []
        const content = fs.readFileSync(filePath, 'utf-8')
        const lines = content.trim().split('\n').filter(l => l.trim())
        return lines.map(l => l.split(','))
      } catch { return [] }
    }

    // Parse Seasonal_Intelligence.csv
    const siRows = readCsv('Seasonal_Intelligence.csv')
    const seasonalityIntelligence: SeasonalIntelligence[] = siRows.slice(1).map(cols => ({
      type: cols[0]?.trim() || '',
      direction: cols[1]?.trim() || '',
      period: cols[2]?.trim().replace(' -> ', ' → ') || '',
      alert_date: cols[3]?.trim() || '',
      win_rate: parseFloat(cols[4]) || 0,
      avg_return: parseFloat(cols[5]) || 0,
      vol_context: cols[6]?.trim() || '',
      confirmed_historical: cols[7]?.trim().toLowerCase() === 'true',
    })).filter(r => r.type && r.direction !== 'NEUTRAL')

    // Parse Critical_Dates.csv — HIGH confidence only
    const cdRows = readCsv('Critical_Dates.csv')
    const seasonalityCriticalDates: CriticalDate[] = cdRows.slice(1)
      .filter(cols => (cols[7]?.trim() || '') === 'HIGH')
      .map(cols => ({
        period_type: cols[1]?.trim() || '',
        period: parseFloat(cols[2]) || 0,
        expected_direction: cols[3]?.trim() || '',
        confidence_pct: parseFloat(cols[4]) || 0,
        avg_move_pct: parseFloat(cols[5]) || 0,
        in_seasonal_run: cols[6]?.trim().toLowerCase() === 'true',
        pattern_strength: cols[7]?.trim() || '',
      }))

    // Parse Bull_Bear_Classification.csv — current year row
    const currentYear = new Date().getFullYear()
    const bbRows = readCsv('Bull_Bear_Classification.csv')
    const bbThisYear = bbRows.slice(1).find(cols => parseInt(cols[0]) === currentYear)
    const seasonalityYearClass: YearClassification | null = bbThisYear ? {
      year: parseInt(bbThisYear[0]) || currentYear,
      classification: bbThisYear[1]?.trim() || 'NEUTRAL',
      positive_factors: parseInt(bbThisYear[2]) || 0,
    } : null

    // Trend performance from PostgreSQL (trendPerfResult)
    const trendPerformance = (trendPerfResult as unknown as any[]).map(tp => ({
      ...tp,
      hit_rate_5d: Number(tp.hit_rate_5d),
      hit_rate_10d: Number(tp.hit_rate_10d),
      hit_rate_20d: Number(tp.hit_rate_20d),
      baseline_wr_5d: Number(tp.baseline_wr_5d),
      edge_5d: Number(tp.edge_5d),
      edge_10d: Number(tp.edge_10d),
      edge_20d: Number(tp.edge_20d),
      avg_return_5d: Number(tp.avg_return_5d),
      avg_return_20d: Number(tp.avg_return_20d),
    })) as TrendPerformance[]

    // OI signals from dedicated PostgreSQL table
    const oiSignals = (oiResult as unknown as any[]).map(oi => ({
      ...oi,
      strength:   oi.strength   != null ? Number(oi.strength)   : null,
      oi_mom_13w: oi.oi_mom_13w != null ? Number(oi.oi_mom_13w) : null,
      oi_mom_4w:  oi.oi_mom_4w  != null ? Number(oi.oi_mom_4w)  : null,
      oi_roc_4w:  oi.oi_roc_4w  != null ? Number(oi.oi_roc_4w)  : null,
    }))

    // VP levels come from PostgreSQL (vpLevelsResult)

    // Read _sd_statistics.json from template outputs
    const sdStatsPath = path.join(projectRoot, '..', 'research', 'supply_demand', 'outputs', assetName, `${assetName}_sd_statistics.json`)
    let sdStatistics: SdStatistics | null = null
    try {
      if (fs.existsSync(sdStatsPath)) {
        const raw = JSON.parse(fs.readFileSync(sdStatsPath, 'utf-8'))
        sdStatistics = {
          DBR: raw.DBR ?? null,
          RBD: raw.RBD ?? null,
          ACCUMULATION: raw.ACCUMULATION ?? null,
        }
      }
    } catch { /* stats file missing is not fatal */ }

    // VP levels come from PostgreSQL
    // Convert numeric fields (PostgreSQL NUMERIC comes as string)
    const vpLevels: VpLevel[] = (vpLevelsResult as unknown as any[]).map(vp => ({
      ...vp,
      level_price: Number(vp.level_price),
      current_price: Number(vp.current_price),
      dist_pct: Number(vp.dist_pct),
      rate_8h: vp.rate_8h !== null ? Number(vp.rate_8h) : null,
      ci_lo: vp.ci_lo !== null ? Number(vp.ci_lo) : null,
      ci_hi: vp.ci_hi !== null ? Number(vp.ci_hi) : null,
      n_touches: Number(vp.n_touches),
      strength: Number(vp.strength),
    }))

    // Extract current price from VP levels or SD proximity signal
    const vpCurrentPrice = vpLevels[0]?.current_price ?? null
    const proximitySignal = (signalsResult as unknown as { signal_type: string; value: string }[])
      .find(s => s.signal_type === 'SD_DBR_PROXIMITY' || s.signal_type === 'SD_RBD_PROXIMITY')
    const currentPrice = (vpCurrentPrice && vpCurrentPrice > 0)
      ? vpCurrentPrice
      : (proximitySignal ? Number(proximitySignal.value) : null)

    // ── S&D zone classification — pre-computed by extract_supply_demand.py ──
    // All logic lives in the extractor. route.ts only reads what the DB provides.
    const allZones = zonesResult as unknown as SupplyDemandZone[]
    const sdZones = {
      nearestSupply:    allZones.find(z => (z as any).nearest_supply)  ?? null,
      nearestDemand:    allZones.find(z => (z as any).nearest_demand)  ?? null,
      validSupplyZones: allZones.filter(z => z.direction === 'supply' && (z as any).valid_for_price).slice(0, 5),
      validDemandZones: allZones.filter(z => z.direction === 'demand' && (z as any).valid_for_price).slice(0, 5),
    }

    // Build zone win-rate map from edge_sd signals
    const sdEdgeSignals = (signalsResult as unknown as { signal_type: string; value: string; notes: string }[])
      .filter(s => s.signal_type.startsWith('edge_sd_'))
    const zoneWinRates: Record<string, number> = {}
    sdEdgeSignals.forEach(s => {
      const wr = Number(s.value)
      if (!isNaN(wr)) zoneWinRates[s.signal_type] = wr
    })

    // Transform trend: convert single row {signal_5d, signal_10d...} → Trend[] array
    // DB stores numeric signals: 1 = LONG, -1 = SHORT, 0 = NEUTRAL (or string 'LONG'/'SHORT')
    const rawTrend = trendResult[0] as any
    const toDir = (v: unknown): string => {
      if (v === 1 || v === '1' || v === 'LONG' || v === 'BULL') return 'LONG'
      if (v === -1 || v === '-1' || v === 'SHORT' || v === 'BEAR') return 'SHORT'
      return 'NEUTRAL'
    }
    const trendArray = rawTrend ? [
      { id: rawTrend.id, asset_id: rawTrend.asset_id, timeframe: '5D',   trend_direction: toDir(rawTrend.signal_5d),   trend_strength: null, updated_at: rawTrend.updated_at },
      { id: rawTrend.id, asset_id: rawTrend.asset_id, timeframe: '10D',  trend_direction: toDir(rawTrend.signal_10d),  trend_strength: null, updated_at: rawTrend.updated_at },
      { id: rawTrend.id, asset_id: rawTrend.asset_id, timeframe: '20D',  trend_direction: toDir(rawTrend.signal_20d),  trend_strength: null, updated_at: rawTrend.updated_at },
      { id: rawTrend.id, asset_id: rawTrend.asset_id, timeframe: '50D',  trend_direction: toDir(rawTrend.signal_50d),  trend_strength: null, updated_at: rawTrend.updated_at },
      { id: rawTrend.id, asset_id: rawTrend.asset_id, timeframe: '100D', trend_direction: toDir(rawTrend.signal_100d), trend_strength: null, updated_at: rawTrend.updated_at },
    ] : []

    const rawAtr = (atrResult as any[])[0] ?? null
    const atrData = rawAtr ? {
      atr_1h:                   rawAtr.atr_1h                  != null ? Number(rawAtr.atr_1h)                  : null,
      atr_4h:                   rawAtr.atr_4h                  != null ? Number(rawAtr.atr_4h)                  : null,
      atr_1d:                   rawAtr.atr_1d                  != null ? Number(rawAtr.atr_1d)                  : null,
      atr_1d_pct:               rawAtr.atr_1d_pct              != null ? Number(rawAtr.atr_1d_pct)              : null,
      vol_percentile:           rawAtr.vol_percentile          != null ? Number(rawAtr.vol_percentile)          : null,
      volatility_regime:        rawAtr.volatility_regime       ?? null,
      daily_atr_consumed_pct:   rawAtr.daily_atr_consumed_pct  != null ? Number(rawAtr.daily_atr_consumed_pct)  : null,
      weekly_atr_consumed_pct:  rawAtr.weekly_atr_consumed_pct != null ? Number(rawAtr.weekly_atr_consumed_pct) : null,
      date:                     rawAtr.date                    != null ? String(rawAtr.date)                    : null,
    } : null

    const atrWarnings = (atrWarningsResult as any[]).map(w => ({
      warning_type:      w.warning_type,
      priority:          w.priority,
      message:           w.message,
      action_suggestion: w.action_suggestion,
      probability:       w.probability != null ? Number(w.probability) : null,
      sample_size:       w.sample_size != null ? Number(w.sample_size) : null,
      pattern_matched:   w.pattern_matched,
      date:              String(w.date),
    }))

    // Parse conditions_detail from JSON string to object
    const parsedSetups = (setupsResult as any[]).map(setup => ({
      ...setup,
      conditions_detail: typeof setup.conditions_detail === 'string' 
        ? JSON.parse(setup.conditions_detail) 
        : setup.conditions_detail
    }))

    return NextResponse.json({
      asset,
      score: scoreResult[0] || null,
      cot: cotResult[0] || null,
      prev_cot: cotResult[1] || null,
      valuation: valuationResult,
      valuationStats: valuationStatsResult,
      seasonality: seasonalityResult,
      seasonalityWeekly: seasonalityWeeklyResult,
      seasonalityDaily: seasonalityDailyResult,
      seasonalityIntelligence,
      seasonalityCriticalDates,
      seasonalityYearClass,
      trend: trendArray,
      trendPerformance,
      zones: zonesResult,
      nearestSupply: sdZones.nearestSupply,
      nearestDemand: sdZones.nearestDemand,
      validSupplyZones: sdZones.validSupplyZones,
      validDemandZones: sdZones.validDemandZones,
      sdStatistics,
      signals: signalsResult,
      vpLevels,
      currentPrice,
      zoneWinRates,
      atrData,
      atrWarnings,
      oiSignals,
      assetProfile: (assetProfileResult as any[])[0] ?? null,
      setups: parsedSetups,
      sessionSignals: sessionSignalsResult ?? [],
      latestSessionDay: latestSessionDayResult[0] ?? null,
      sessionStats: sessionStatsResult ?? [],
    })
  } catch (error) {
    console.error('Error fetching asset data:', error)
    return NextResponse.json(
      { error: 'Failed to fetch asset data' },
      { status: 500 }
    )
  }
}
