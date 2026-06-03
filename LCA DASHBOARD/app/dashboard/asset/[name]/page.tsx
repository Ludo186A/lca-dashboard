'use client'

import { use } from 'react'
import useSWR from 'swr'
import Link from 'next/link'
import { ArrowLeft, TrendingUp, TrendingDown, Minus } from 'lucide-react'
import { cn } from '@/lib/utils'
import { SectionDivider } from '@/components/ui/section-divider'
import { VerdictCard } from '@/components/dashboard/verdict-card'
import { COTCard } from '@/components/dashboard/cot-card'
import { ValuationMetricCard } from '@/components/dashboard/valuation-metric-card'
import { SeasonalityMetricCard } from '@/components/dashboard/seasonality-metric-card'
import { TrendMetricCard } from '@/components/dashboard/trend-metric-card'
import { ZonesMetricCard } from '@/components/dashboard/zones-metric-card'
import { VolumeProfileCard } from '@/components/dashboard/volume-profile-card'
import { BalanceGaugeCard } from '@/components/dashboard/balance-gauge-card'
import { EconomicCalendar } from '@/components/dashboard/economic-calendar'
import { ScoreBar } from '@/components/dashboard/score-bar'
import { ActiveSetupsCard, SetupActiveBadge } from '@/components/dashboard/active-setups-card'
import { AtrCard } from '@/components/dashboard/atr-card'
import { AssetProfileCard } from '@/components/dashboard/asset-profile-card'
import { SessionAnalysisCard } from '@/components/dashboard/session-analysis-card'
import type { AssetDetail } from '@/lib/db'

const fetcher = (url: string) => fetch(url).then(res => res.json())

export default function AssetDetailPage({ params }: { params: Promise<{ name: string }> }) {
  const { name } = use(params)
  const assetName = decodeURIComponent(name)
  
  const { data, error, isLoading } = useSWR<AssetDetail>(
    `/api/asset/${encodeURIComponent(assetName)}`,
    fetcher,
    { refreshInterval: 300000, revalidateOnMount: true, revalidateOnFocus: true }
  )

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background px-6 py-8">
        <div className="max-w-4xl mx-auto space-y-6">
          <div className="animate-pulse space-y-4">
            <div className="h-8 w-32 bg-slate-900/50 rounded" />
            <div className="h-32 bg-slate-900/50 rounded-xl" />
            <div className="h-48 bg-slate-900/50 rounded-xl" />
            <div className="h-48 bg-slate-900/50 rounded-xl" />
          </div>
        </div>
      </div>
    )
  }

  if (error || !data || !data.asset) {
    return (
      <div className="min-h-screen bg-background px-6 py-8">
        <div className="max-w-4xl mx-auto">
          <Link href="/dashboard/overview" className="inline-flex items-center gap-2 text-slate-400 hover:text-foreground mb-6 transition-colors">
            <ArrowLeft className="w-4 h-4" />
            Back to Overview
          </Link>
          <div className="rounded-xl bg-red-500/10 border border-red-500/30 p-6 text-red-400">
            Failed to load asset data. Please try again later.
          </div>
        </div>
      </div>
    )
  }

  const { asset, score, cot, valuation, seasonality, seasonalityWeekly, seasonalityDaily, trend, zones, signals } = data
  const prevCot = (data as any).prev_cot ?? null
  const seasonalityIntelligence = (data as any).seasonalityIntelligence ?? []
  const seasonalityCriticalDates = (data as any).seasonalityCriticalDates ?? []
  const seasonalityYearClass = (data as any).seasonalityYearClass ?? null
  const seasonalityWeeklyArray = Array.isArray(seasonalityWeekly) ? seasonalityWeekly : []
  const seasonalityDailyArray = Array.isArray(seasonalityDaily) ? seasonalityDaily : []
  const currentPrice: number | null = (data as any).currentPrice ?? null
  const zoneWinRates: Record<string, number> = (data as any).zoneWinRates ?? {}
  const trendPerformance = (data as any).trendPerformance ?? []
  const scoreTotal = Number(score?.score_total) || 0

  // Safe score with defaults (score can be null if no scoring data yet)
  const safeScore = score ?? {
    score_total: 0, conviction_label: 'NO_EDGE', conviction: 'NO_EDGE',
    dominant_direction: 'NEUTRAL', directional_bias: 'NEUTRAL',
    modules_aligned: 0, narrative: null,
    score_cot: 0, score_valuation: 0, score_trend: 0, score_seasonality: 0,
    score_vp: null, score_oi: null, score_sunday_open: null, score_balance_gauge: null, score_ev: null,
    score_sd: null, score_session: null,
    cot_direction: null, val_direction: null, trend_direction: null, seas_direction: null,
    vp_direction: null, oi_direction: null, so_direction: null, bg_direction: null,
    sd_direction: null, ev_direction: null, session_direction: null,
    id: 0, asset_name: asset.asset_name, updated_at: ''
  }

  // Ensure arrays are arrays
  const oiSignals = Array.isArray((data as any).oiSignals) ? (data as any).oiSignals : []
  const trendArray = Array.isArray(trend) ? trend : []
  const trendPerfArray = Array.isArray(trendPerformance) ? trendPerformance : []
  const zonesArray = Array.isArray(zones) ? zones : []
  const seasonalityArray = Array.isArray(seasonality) ? seasonality : []
  const valuationArray = Array.isArray(valuation) ? valuation : []
  const signalsArray = Array.isArray(signals) ? signals : []

  const getDirectionConfig = () => {
    const dir = safeScore.directional_bias || 'NEUTRAL'
    if (dir === 'BULL') return { icon: TrendingUp, color: 'text-emerald-400', label: 'BULLISH' }
    if (dir === 'BEAR') return { icon: TrendingDown, color: 'text-red-400', label: 'BEARISH' }
    return { icon: Minus, color: 'text-amber-400', label: 'NEUTRAL' }
  }

  const dirConfig = getDirectionConfig()
  const DirIcon = dirConfig.icon

  // Use real modules_aligned from DB scoring engine
  const alignedCount = Number(safeScore.modules_aligned) || 0
  const totalModules = 8 // COT, Valuation, Trend, Seasonality, VP, OI, Sunday Open, Balance Gauge

  return (
    <div className="min-h-screen bg-background px-6 py-8">
      <div className="max-w-4xl mx-auto space-y-6">
        
        {/* Back link */}
        <Link href="/dashboard/overview" className="inline-flex items-center gap-2 text-slate-400 hover:text-foreground transition-colors">
          <ArrowLeft className="w-4 h-4" />
          Back to Overview
        </Link>

        {/* ============ HEADER ============ */}
        <div className={cn(
          'rounded-xl bg-slate-900/50 backdrop-blur-md border border-slate-800/50',
          'shadow-lg shadow-slate-950/50 p-6'
        )}>
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold text-foreground">
                {asset.asset_name.replace(/_/g, ' ')}
              </h1>
              <p className="text-sm text-slate-500 capitalize">{asset.asset_category}</p>
            </div>
            <div className="flex items-center gap-4">
              {/* Score */}
              <div className="text-center">
                <span className="text-xs text-slate-500 block">Score Total</span>
                <span className={cn(
                  'text-4xl font-mono font-bold',
                  scoreTotal >= 70 ? 'text-emerald-400' : 
                  scoreTotal >= 50 ? 'text-amber-400' : 'text-slate-400'
                )}>
                  {scoreTotal.toFixed(0)}
                </span>
                <span className="text-sm text-slate-500">/100</span>
              </div>
              {/* Conviction */}
              <div className={cn(
                'px-4 py-2 rounded-lg border text-sm font-semibold',
                safeScore.conviction === 'HIGH_CONVICTION' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30' :
                safeScore.conviction === 'MODERATE' ? 'bg-amber-500/10 text-amber-400 border-amber-500/30' :
                'bg-slate-500/10 text-slate-400 border-slate-500/30'
              )}>
                {(safeScore.conviction || 'NONE').replace('_', ' ')}
              </div>
              {/* Direction */}
              <div className={cn('flex items-center gap-2', dirConfig.color)}>
                <DirIcon className="w-7 h-7" />
                <span className="font-bold text-lg">{dirConfig.label}</span>
              </div>
              {/* Setup badge */}
              <SetupActiveBadge assetName={asset.asset_name} />
            </div>
          </div>
          
          {/* Score bar */}
          <div className="mt-4">
            <ScoreBar score={scoreTotal} label="" showValue={false} size="lg" />
          </div>

          {/* Modules aligned */}
          <p className="mt-3 text-sm text-slate-400">
            {alignedCount} de {totalModules} modulos alineados {safeScore.directional_bias === 'BULL' ? 'alcistas' : safeScore.directional_bias === 'BEAR' ? 'bajistas' : ''}
          </p>
        </div>

        {/* ============ PERFIL ESTRUCTURAL ============ */}
        <AssetProfileCard assetProfile={(data as any).assetProfile ?? null} />

        {/* ============ VEREDICTO ============ */}
        <VerdictCard
          assetName={asset.asset_name}
          score={safeScore}
        />

        {/* ============ MACRO ============ */}
        <SectionDivider label="Analisis Macro" />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <COTCard cot={cot} prevCot={prevCot} score={safeScore} assetCategory={asset.asset_category} />
          <ValuationMetricCard valuation={valuationArray} valuationStats={data?.valuationStats ?? []} score={safeScore} />
          <SeasonalityMetricCard
            seasonality={seasonalityArray}
            seasonalityWeekly={seasonalityWeeklyArray}
            seasonalityDaily={seasonalityDailyArray}
            score={safeScore}
            intelligence={seasonalityIntelligence}
            criticalDates={seasonalityCriticalDates}
            yearClass={seasonalityYearClass}
            assetName={asset.asset_name}
          />
          <BalanceGaugeCard signals={signalsArray} score={safeScore} />
        </div>

        {/* ============ TIMING ============ */}
        <SectionDivider label="Timing y Estructura" />

        <EconomicCalendar compact />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <TrendMetricCard trend={trendArray} score={safeScore} trendPerformance={trendPerfArray} oiSignals={oiSignals} />
          <ZonesMetricCard
            zones={zonesArray}
            nearestSupply={(data as any).nearestSupply ?? null}
            nearestDemand={(data as any).nearestDemand ?? null}
            validSupplyZones={(data as any).validSupplyZones ?? []}
            validDemandZones={(data as any).validDemandZones ?? []}
            sdStatistics={(data as any).sdStatistics ?? null}
            currentPrice={currentPrice}
            zoneWinRates={zoneWinRates}
            assetName={asset.asset_name}
          />
          <VolumeProfileCard vpLevels={(data as any).vpLevels ?? []} assetName={asset.asset_name} />
          <SessionAnalysisCard 
            sessionSignals={(data as any).sessionSignals ?? []} 
            latestSessionDay={(data as any).latestSessionDay ?? null}
            sessionStats={(data as any).sessionStats ?? []}
            score={safeScore} 
            assetName={asset.asset_name}
          />
        </div>

        {/* ============ VOLATILIDAD & RIESGO ============ */}
        <SectionDivider label="Volatilidad y Riesgo" />
        <AtrCard 
          atrData={(data as any).atrData ?? null} 
          atrWarnings={(data as any).atrWarnings ?? []}
          signals={(data as any).signals ?? []}
          assetName={asset.asset_name} 
        />

        {/* ============ PLAYBOOKS ============ */}
        <SectionDivider label="Playbook Setups" />
        <ActiveSetupsCard assetName={asset.asset_name} />

      </div>
    </div>
  )
}
