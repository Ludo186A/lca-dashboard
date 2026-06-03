import postgres from 'postgres'

const DATABASE_URL = process.env.DATABASE_URL || 'postgresql://ludwig:indicators2025@localhost:5432/indicators'

if (!DATABASE_URL) {
  throw new Error('DATABASE_URL environment variable is not set')
}

const client = postgres(DATABASE_URL, {
  ssl: false,
  max: 10,                    // Máximo 10 conexiones en el pool
  idle_timeout: 20,           // Cerrar conexiones idle después de 20s
  connect_timeout: 30,        // Timeout de conexión: 30s (aumentado de default 10s)
  prepare: false              // Deshabilitar prepared statements para evitar memory leaks
})

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function sql(strings: TemplateStringsArray, ...values: any[]) {
  return client(strings, ...values)
}

// Types
export interface Asset {
  id: number
  asset_id: number
  asset_name: string
  asset_category: string
  updated_at: string
}

export interface Score {
  id: number
  asset_name: string
  score_total: number
  score_cot: number
  score_valuation: number
  score_seasonality: number
  score_trend: number
  conviction: string          // legacy alias
  conviction_label: string    // DB column
  dominant_direction: string  // DB column (was: directional_bias)
  directional_bias: string    // alias kept for UI compat
  modules_aligned: number | null
  narrative: Record<string, string> | null
  score_vp: number | null
  score_oi: number | null
  score_sunday_open: number | null
  score_balance_gauge: number | null
  score_ev: number | null
  score_sd: number | null
  score_session: number | null
  cot_direction: string | null
  val_direction: string | null
  trend_direction: string | null
  seas_direction: string | null
  vp_direction: string | null
  oi_direction: string | null
  so_direction: string | null
  bg_direction: string | null
  sd_direction: string | null
  ev_direction: string | null
  session_direction: string | null
  updated_at: string
}

export interface COT {
  id: number
  asset_id: number
  date: string
  strick_index: number             // primary index (Commercial for Commodity, LevMoney for Financial)
  large_spec_index: number | null  // always LevMoney/Hedge Funds index
  small_spec_index: number | null  // always Retail index
  commercial_net: number
  lev_money_net: number
  retail_net: number
  open_interest: number
  open_interest_change_1w: number  // aliased from oi_change_1w in API
  open_interest_change_4w: number  // aliased from oi_change_4w in API
  open_interest_change_13w: number // aliased from oi_change_13w in API
  is_extreme: boolean
  extreme_type: string | null
  lev_money_flip: string | null
  lev_money_roc_1w: number | null
  lev_money_bear_divergence: boolean | null
  lev_money_crowded: boolean | null
  updated_at: string
}

export interface Valuation {
  id: number
  asset_id: number
  benchmark: string         // real DB column (was benchmark_name)
  timeframe: string
  valuation_zscore: number
  is_extreme: boolean | null
  extreme_type: string | null
  threshold_used: number | null
  updated_at: string
}

export interface ValuationStats {
  asset_id: number
  timeframe: string
  benchmark: string
  type: string
  n_events: number | null
  wr_reversal_pct: number | null
  avg_lag_periods: number | null
  avg_mfe_pct: number | null
  avg_mae_pct: number | null
  mfe_mae_ratio: number | null
}

export interface Seasonality {
  id: number
  asset_name: string
  month: number
  window_years: number
  up_frequency_pct: number
  avg_return: number
  confidence_level: string | null
  is_current_month: boolean | null
  sample_size: number | null
  updated_at: string
}

export interface SeasonalityWeekly {
  id: number
  asset_name: string
  week: number
  window_years: number
  up_frequency_pct: number
  avg_return: number
  confidence_level: string | null
  is_current_week: boolean | null
  sample_size: number | null
  updated_at: string
}

export interface SeasonalityDaily {
  id: number
  asset_name: string
  day_of_week: number
  day_name: string
  window_years: number
  up_frequency_pct: number
  avg_return: number
  confidence_level: string | null
  sample_size: number | null
  updated_at: string
}

export interface SeasonalIntelligence {
  type: string          // SR-1, MONTHLY_BULLISH, MONTHLY_BEARISH, ANNUAL_HIGH, ANNUAL_LOW
  direction: string     // UP, DOWN, NEUTRAL
  period: string        // "Jan 15 -> Feb 25"
  alert_date: string    // "Jan 08"
  win_rate: number
  avg_return: number
  vol_context: string
  confirmed_historical: boolean
}

export interface CriticalDate {
  period_type: string   // WEEKLY or MONTHLY
  period: number        // week or month number
  expected_direction: string  // UP or DOWN
  confidence_pct: number
  avg_move_pct: number
  in_seasonal_run: boolean
  pattern_strength: string
}

export interface YearClassification {
  year: number
  classification: string  // BULL, BEAR, NEUTRAL
  positive_factors: number
}

export interface Trend {
  id: number
  asset_name: string
  timeframe: string
  trend_direction: string
  trend_strength: string | null
  updated_at: string
}

export interface TrendPerformance {
  signal_type: string     // '5d', '10d', '20d', '50d'
  direction: string       // 'long' | 'short'
  signal_count: number
  hit_rate_5d: number
  hit_rate_10d: number
  hit_rate_20d: number
  baseline_wr_5d: number
  edge_5d: number
  edge_10d: number
  edge_20d: number
  avg_return_5d: number
  avg_return_20d: number
}

export interface SupplyDemandZone {
  id: number
  asset_id: number
  zone_type: string
  direction: string
  timeframe?: string
  proximal_price: number   // aliased from proximal in API query
  distal_price: number     // aliased from distal in API query
  formed_date: string
  is_active: boolean
  touched: boolean
  touch_count: number
  days_to_touch: number | null
  reaction_5d: number | null
  reaction_10d: number | null
  favorable: boolean | null
  volume_ratio: number | null
  created_at: string
  // Order Flow Scoring (Volume/ATR)
  grade?: string | null           // A++, A, B+, B, C
  score?: number | null           // Total score (0-100)
  vol_score?: number | null       // Volume intensity score (0-40)
  range_score?: number | null     // Range efficiency score (0-35)
  formation_score?: number | null // Formation/impulse ratio score (0-25)
  vol_percentile?: number | null  // Formation volume vs 40-day avg
  efficiency_ratio?: number | null // Volume per ATR vs typical
  formation_impulse_ratio?: number | null // Formation vol / impulse vol
  formation_volume?: number | null
  formation_volume_ratio?: number | null
  atr14?: number | null
  atr_ratio?: number | null
}

export interface SdPatternStats {
  total_detected: number
  touched: number
  touch_rate: number
  favorable: number
  favorable_rate: number
  avg_reaction_5d: number | null
  avg_days_to_touch: number | null
}

export interface SdStatistics {
  DBR: SdPatternStats | null
  RBD: SdPatternStats | null
  ACCUMULATION: SdPatternStats | null
}

export interface VpLevel {
  level: 'POC' | 'VAH' | 'VAL'
  weeks_ago: 1 | 2
  level_price: number
  current_price: number
  dist_pct: number
  direction: string
  price_momentum?: string
  reaction_direction?: string
  setup_type?: string
  context: string
  regime_macro: string
  regime_weekly: string
  rate_8h: number | null
  ci_lo: number | null
  ci_hi: number | null
  n_touches: number
  strength: number
  in_alert_zone: boolean
}

export interface Setup {
  setup_id: number
  detected_at: string
  asset_name: string
  playbook_id: string
  direction: 'LONG' | 'SHORT'
  entry_level: string
  entry_price: number
  stop_price: number | null
  target_t1: number | null
  target_t2: number | null
  bonus_count: number
  risk_pct: number | null
  confidence: string | null
  block_a_pass: boolean
  block_b_pass: boolean
  conditions_detail: {
    scenario_narrative?: string
    bonuses_detail?: Array<{
      id: string
      label: string
      active: boolean
      weight: number
      detail: string
    }>
    atr_context?: {
      daily_consumed?: number
      weekly_consumed?: number
      volatility_state?: string
      volatility_regime?: string
      compression_days?: number
    }
    [key: string]: unknown
  } | null
  lvn_type: string | null
  profile_shape: string | null
  rate_8h: number | null
  lvn_enhanced: boolean
  dist_pct: number | null
  rr_ratio: number | null
  status: string
  setup_stage: string | null
  invalidation_reason: string | null
  updated_at: string
}

export interface Signal {
  id: number
  asset_id: number
  signal_type: string
  direction: string | null
  strength: number | null
  value: string | null
  notes: string | null
  updated_at: string
}

export interface RORO {
  id: number
  z_roro: number
  z_spreads: number | null
  z_equities: number | null
  z_liquidity: number | null
  z_goldcurrency: number | null
  regime: string               // consensus_regime
  murphy_regime?: string | null
  date?: string                // data date (not created_at)
  updated_at: string
}

export interface AssetWithScore extends Asset, Omit<Score, 'id' | 'updated_at'> {
  active_modules?: string[]
}

export interface AtrData {
  atr_1h:                    number | null
  atr_4h:                    number | null
  atr_1d:                    number | null
  atr_1d_pct:                number | null
  vol_percentile:            number | null
  volatility_regime:         'HIGH' | 'NORMAL' | 'LOW' | null
  daily_atr_consumed_pct:    number | null
  weekly_atr_consumed_pct:   number | null
  date:                      string | null
}

export interface AtrWarning {
  warning_type:      string
  priority:          'HIGH' | 'MEDIUM' | 'LOW'
  message:           string
  action_suggestion: string | null
  probability:       number | null
  sample_size:       number | null
  pattern_matched:   string | null
  date:              string
}

export interface AssetDetail {
  asset: Asset
  score: Score | null
  cot: COT | null
  prev_cot: COT | null  // previous week's COT row for WoW delta
  valuation: Valuation[]
  valuationStats: ValuationStats[]
  seasonality: Seasonality[]
  seasonalityWeekly: SeasonalityWeekly[]
  seasonalityDaily: SeasonalityDaily[]
  seasonalityIntelligence: SeasonalIntelligence[]
  seasonalityCriticalDates: CriticalDate[]
  seasonalityYearClass: YearClassification | null
  trend: Trend[]
  trendPerformance: TrendPerformance[]
  zones: SupplyDemandZone[]
  sdStatistics: SdStatistics | null
  signals: Signal[]
  vpLevels: VpLevel[]
  atrData: AtrData | null
  atrWarnings: AtrWarning[]
  setups: Setup[]
}
