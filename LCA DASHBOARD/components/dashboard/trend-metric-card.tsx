'use client'

import { cn } from '@/lib/utils'
import { ArrowUp, ArrowDown, Minus, Info, TrendingUp, TrendingDown, BarChart2, AlertTriangle, Activity } from 'lucide-react'
import type { Trend, TrendPerformance, Score } from '@/lib/db'
import { MetricCard } from '@/components/dashboard/base/metric-card'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'

interface OISignal {
  signal_type: string
  direction: string
  strength: number | null
  trend_health: string | null
  oi_mom_13w: number | null
  oi_mom_4w: number | null
  oi_roc_4w: number | null
  notes: string | null
  date: string | null
}

interface TrendMetricCardProps {
  trend: Trend[]
  trendPerformance?: TrendPerformance[]
  score?: Score | null
  oiSignals?: OISignal[]
  className?: string
}

const STANDARD_TIMEFRAMES = [
  { key: '5D',   label: '5D BOS',   perfKey: '5d'   },
  { key: '10D',  label: '10D BOS',  perfKey: '10d'  },
  { key: '20D',  label: '20D BOS',  perfKey: '20d'  },
  { key: '50D',  label: '50D BOS',  perfKey: '50d'  },
  { key: '100D', label: '100D BOS', perfKey: '100d' },
] as const

// OI regime → badge color + description
const OI_REGIME_CONFIG: Record<string, { color: string; bg: string; border: string; label: string; description: string }> = {
  HEALTHY_BULL: {
    color: 'text-emerald-400',
    bg: 'bg-emerald-500/10',
    border: 'border-emerald-500/30',
    label: 'HEALTHY BULL',
    description: 'Participación institucional real — trend respaldado por nuevo dinero',
  },
  SHORT_COVER: {
    color: 'text-amber-400',
    bg: 'bg-amber-500/10',
    border: 'border-amber-500/30',
    label: 'SHORT COVER',
    description: 'Precio sube sin nueva participación — posible debilitamiento del trend',
  },
  HEALTHY_BEAR: {
    color: 'text-red-400',
    bg: 'bg-red-500/10',
    border: 'border-red-500/30',
    label: 'HEALTHY BEAR',
    description: 'Presión vendedora genuina — trend bajista confirmado por nuevo dinero',
  },
  LIQUIDATION: {
    color: 'text-orange-400',
    bg: 'bg-orange-500/10',
    border: 'border-orange-500/30',
    label: 'LIQUIDATION',
    description: 'Longs capitulando — posible reversal o zona de acumulación próxima',
  },
  NEUTRAL: {
    color: 'text-slate-400',
    bg: 'bg-slate-700/20',
    border: 'border-slate-700/30',
    label: 'NEUTRAL',
    description: 'Sin lectura direccional de OI — esperar confirmación',
  },
}

export function TrendMetricCard({ trend, trendPerformance = [], score, oiSignals = [], className }: TrendMetricCardProps) {
  const timeframeData = STANDARD_TIMEFRAMES.map(({ key, label, perfKey }) => {
    const found = trend.find(t => t.timeframe?.toUpperCase() === key)
    const raw = found?.trend_direction
    const dirStr = typeof raw === 'number'
      ? (raw === 1 ? 'LONG' : raw === -1 ? 'SHORT' : 'NEUTRAL')
      : String(raw ?? '')
    const dir = dirStr.toUpperCase()
    const direction = dir === 'LONG' || dir === 'BULL' ? 'LONG'
                    : dir === 'SHORT' || dir === 'BEAR' ? 'SHORT'
                    : 'NEUTRAL'

    const perfDir = direction === 'LONG' ? 'long' : direction === 'SHORT' ? 'short' : null
    const perf = perfDir
      ? trendPerformance.find(p => p.signal_type === perfKey && p.direction === perfDir)
      : null

    return { key, label, direction, perf }
  })

  const longCount  = timeframeData.filter(t => t.direction === 'LONG').length
  const shortCount = timeframeData.filter(t => t.direction === 'SHORT').length
  const total      = STANDARD_TIMEFRAMES.length

  // Scoring engine direction + score
  const trendDir  = (score?.trend_direction ?? '').toUpperCase()
  const isBullish = trendDir === 'BULL' || trendDir === 'LONG'
  const isBearish = trendDir === 'BEAR' || trendDir === 'SHORT'
  const scoreTrend = Number(score?.score_trend ?? 0)

  // Alignment label
  const alignedCount = longCount > shortCount ? longCount : shortCount
  const alignmentLabel =
    alignedCount === 5 ? 'Alineación máxima' :
    alignedCount === 4 ? 'Alta alineación' :
    alignedCount === 3 ? 'Alineación mayoritaria' :
    alignedCount === 2 ? 'Alineación mixta' : 'Sin consenso'
  const alignmentColor =
    alignedCount === 5 ? 'text-emerald-400' :
    alignedCount === 4 ? 'text-emerald-400' :
    alignedCount === 3 ? 'text-emerald-400/70' :
    alignedCount === 2 ? 'text-amber-400' : 'text-slate-500'

  // Best active signal for edge display — pick the one with highest edge_5d
  const activeSignals = timeframeData.filter(t => t.perf && (t.perf.edge_5d > 0 || t.perf.hit_rate_5d >= 55))
  const bestSignal = activeSignals.sort((a, b) => (b.perf?.edge_5d ?? 0) - (a.perf?.edge_5d ?? 0))[0]

  // Baseline (same for all timeframes for a given asset)
  const baseline = trendPerformance.find(p => p.signal_type === '5d')?.baseline_wr_5d ?? null

  const dirIcon = (dir: string) =>
    dir === 'LONG'  ? <ArrowUp    className="w-3.5 h-3.5 text-emerald-400" /> :
    dir === 'SHORT' ? <ArrowDown  className="w-3.5 h-3.5 text-red-400" /> :
                      <Minus      className="w-3.5 h-3.5 text-slate-600" />

  const dirBadge = (dir: string) =>
    dir === 'LONG'  ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' :
    dir === 'SHORT' ? 'bg-red-500/20 text-red-400 border border-red-500/30' :
                      'bg-slate-700/40 text-slate-500 border border-slate-700/30'

  const edgeColor = (edge: number) =>
    edge >= 3  ? 'text-emerald-400' :
    edge >= 1  ? 'text-emerald-400/70' :
    edge <= -3 ? 'text-red-400' :
    edge <= -1 ? 'text-red-400/70' : 'text-slate-500'

  return (
    <MetricCard className={className}>
      {/* ── Header ── */}
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-400">
          Trend / Market Structure
        </h3>
        <div className="flex items-center gap-2">
          {/* Score badge */}
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <span className={cn(
                  'text-xs font-mono font-bold px-2 py-0.5 rounded border cursor-help',
                  scoreTrend >= 14 ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30' :
                  scoreTrend >= 8  ? 'text-amber-400 bg-amber-500/10 border-amber-500/30' :
                  scoreTrend > 0   ? 'text-slate-400 bg-slate-500/10 border-slate-600/30' :
                                     'text-slate-600 bg-slate-800/40 border-slate-700/30'
                )}>
                  {scoreTrend.toFixed(0)}/20
                </span>
              </TooltipTrigger>
              <TooltipContent side="top" className="max-w-xs">
                <p className="text-xs font-semibold mb-1">Score Trend: {scoreTrend.toFixed(1)} / 20 pts</p>
                <p className="text-xs text-slate-400">Puntuación del scoring engine basada en el edge histórico del señal activo más fuerte (multiplier × base_score).</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <button className="text-slate-500 hover:text-slate-300 transition-colors">
                  <Info className="w-4 h-4" />
                </button>
              </TooltipTrigger>
              <TooltipContent side="top" className="max-w-xs">
                <p className="text-xs font-semibold mb-1">BOS — Break of Structure</p>
                <p className="text-xs text-slate-400">Detector estacionario de ruptura de estructura (BOS/CHoCH) por ventana de lookback. LONG = cierre sobre el máximo de los últimos N días. SHORT = cierre bajo el mínimo de los últimos N días. El estado persiste hasta que una CHoCH lo invierte.</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
      </div>

      {/* ── Sección A: Resumen de alineación ── */}
      <div className="flex items-center justify-between mb-4 px-3 py-2.5 rounded-lg bg-slate-800/40 border border-slate-700/30">
        <div className="flex items-center gap-2">
          {isBullish ? (
            <TrendingUp className="w-5 h-5 text-emerald-400" />
          ) : isBearish ? (
            <TrendingDown className="w-5 h-5 text-red-400" />
          ) : (
            <Minus className="w-5 h-5 text-slate-500" />
          )}
          <div>
            <p className={cn('text-sm font-bold font-mono', isBullish ? 'text-emerald-400' : isBearish ? 'text-red-400' : 'text-slate-400')}>
              {longCount}L · {shortCount}S · {total - longCount - shortCount}N
            </p>
            <p className={cn('text-[10px] font-medium', alignmentColor)}>{alignmentLabel}</p>
          </div>
        </div>
        <span className={cn(
          'text-xs font-semibold px-2.5 py-1 rounded-md',
          isBullish ? 'bg-emerald-500/20 text-emerald-400' :
          isBearish ? 'bg-red-500/20 text-red-400' :
                      'bg-slate-600/20 text-slate-400'
        )}>
          {isBullish ? 'BULL' : isBearish ? 'BEAR' : (longCount === 0 && shortCount === 0) ? 'RANGE' : 'NEUTRAL'}
        </span>
      </div>

      {/* ── Sección B: 4 timeframes ── */}
      <div className="space-y-1.5 mb-4">
        {timeframeData.map((t, i) => (
          <TooltipProvider key={i}>
            <Tooltip>
              <TooltipTrigger asChild>
                <div className={cn(
                  'flex justify-between items-center py-1.5 px-3 rounded-lg cursor-help',
                  t.direction === 'LONG'  ? 'bg-emerald-500/5 border border-emerald-500/15' :
                  t.direction === 'SHORT' ? 'bg-red-500/5 border border-red-500/15' :
                                            'bg-slate-800/20 border border-slate-700/20'
                )}>
                  <div className="flex items-center gap-2">
                    {dirIcon(t.direction)}
                    <span className="text-xs text-slate-300 font-medium font-mono">{t.label}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {t.perf && t.perf.edge_5d !== 0 && (
                      <span className={cn('text-[10px] font-mono', edgeColor(t.perf.edge_5d))}>
                        {t.perf.edge_5d > 0 ? '+' : ''}{t.perf.edge_5d.toFixed(1)}%edge
                      </span>
                    )}
                    <span className={cn('text-[10px] font-bold px-1.5 py-0.5 rounded', dirBadge(t.direction))}>
                      {t.direction === 'NEUTRAL' ? 'N/A' : t.direction}
                    </span>
                  </div>
                </div>
              </TooltipTrigger>
              <TooltipContent side="right" className="bg-slate-800 border-slate-700 max-w-xs">
                <p className="text-xs font-semibold mb-1">{t.label} — {t.direction}</p>
                {t.perf ? (
                  <>
                    <p className="text-xs text-slate-400">WR histórico: <span className={cn('font-mono font-semibold', t.perf.hit_rate_5d >= 55 ? 'text-emerald-400' : 'text-slate-300')}>{t.perf.hit_rate_5d.toFixed(1)}%</span> a 5d · <span className="font-mono">{t.perf.hit_rate_10d.toFixed(1)}%</span> a 10d · <span className="font-mono">{t.perf.hit_rate_20d.toFixed(1)}%</span> a 20d</p>
                    <p className="text-xs text-slate-400 mt-0.5">Baseline: <span className="font-mono">{t.perf.baseline_wr_5d.toFixed(1)}%</span> · Edge: <span className={cn('font-mono font-semibold', edgeColor(t.perf.edge_5d))}>{t.perf.edge_5d > 0 ? '+' : ''}{t.perf.edge_5d.toFixed(1)}%</span></p>
                    <p className="text-xs text-slate-500 mt-0.5">N = {t.perf.signal_count.toLocaleString()} señales históricas</p>
                  </>
                ) : (
                  <p className="text-xs text-slate-500">Sin señal activa — no hay datos de performance aplicables.</p>
                )}
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        ))}
      </div>

      {/* ── Sección C: Edge histórico del mejor señal activo ── */}
      {bestSignal?.perf && (
        <div className="border-t border-slate-800/50 pt-3 mb-3">
          <div className="flex items-center gap-1.5 mb-2">
            <BarChart2 className="w-3 h-3 text-slate-400" />
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <span className="text-xs font-semibold text-slate-400 uppercase tracking-wide cursor-help">
                    Edge Histórico — {bestSignal.label} {bestSignal.direction}
                  </span>
                </TooltipTrigger>
                <TooltipContent side="top" className="max-w-xs">
                  <p className="text-xs font-semibold mb-1">Win Rate histórico del señal activo</p>
                  <p className="text-xs text-slate-400">Calculado sobre todas las señales históricas de la misma dirección y timeframe. Edge = WR condicional − WR incondicional (baseline). N = número de ocurrencias históricas.</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
          <div className="grid grid-cols-3 gap-1.5 text-center">
            {[
              { label: '5D', wr: bestSignal.perf.hit_rate_5d,  edge: bestSignal.perf.edge_5d  },
              { label: '10D', wr: bestSignal.perf.hit_rate_10d, edge: bestSignal.perf.edge_10d },
              { label: '20D', wr: bestSignal.perf.hit_rate_20d, edge: bestSignal.perf.edge_20d },
            ].map(({ label, wr, edge }) => (
              <div key={label} className="bg-slate-800/40 rounded-lg px-2 py-1.5 border border-slate-700/30">
                <p className="text-[9px] text-slate-500 uppercase tracking-wide mb-0.5">{label} fwd</p>
                <p className={cn('text-sm font-bold font-mono', wr >= 55 ? 'text-emerald-400' : wr >= 50 ? 'text-slate-300' : 'text-red-400')}>
                  {wr.toFixed(1)}%
                </p>
                <p className={cn('text-[9px] font-mono', edgeColor(edge))}>
                  {edge > 0 ? '+' : ''}{edge.toFixed(1)}%
                </p>
              </div>
            ))}
          </div>
          {baseline !== null && (
            <p className="text-[10px] text-slate-600 mt-1.5 text-center">
              Baseline: {baseline.toFixed(1)}% · N={bestSignal.perf.signal_count.toLocaleString()} señales
            </p>
          )}
        </div>
      )}

      {/* ── Sección D: OI Context ── */}
      {(() => {
        const healthSig = oiSignals.find(s => s.signal_type === 'OI_TREND_HEALTH')
        const momSig    = oiSignals.find(s => s.signal_type === 'OI_MOMENTUM')
        const regime    = healthSig?.trend_health ?? null
        const cfg       = regime ? OI_REGIME_CONFIG[regime] ?? OI_REGIME_CONFIG['NEUTRAL'] : null
        if (!cfg) return null

        // Divergence: trend direction vs OI direction
        const oiDir = healthSig?.direction ?? 'NEUTRAL'
        const trendDirBull = longCount > shortCount
        const trendDirBear = shortCount > longCount
        const hasDivergence =
          (trendDirBull && (oiDir === 'BEARISH' || regime === 'HEALTHY_BEAR' || regime === 'LIQUIDATION')) ||
          (trendDirBear && (oiDir === 'BULLISH' || regime === 'HEALTHY_BULL'))

        const momExtreme = momSig && momSig.direction !== 'NEUTRAL'
        // mom_13w lives on the OI_MOMENTUM signal row (source of truth)
        const mom13w = momSig?.oi_mom_13w ?? healthSig?.oi_mom_13w ?? null
        const oiRoc  = healthSig?.oi_roc_4w ?? null

        // Interpretation text combining regime + momentum
        const getInterpretation = () => {
          if (momExtreme && regime === 'NEUTRAL') {
            const dir = momSig!.direction === 'BULLISH' ? 'alcistas' : 'bajistas'
            const extreme = momSig!.direction === 'BULLISH' ? 'máximos' : 'mínimos'
            return `Participación sin dirección clara — OI en ${extreme} históricos (percentil ${mom13w?.toFixed(0)}/100). Posicionamiento ${dir} extremo sin trend confirmado: zona de agotamiento o acumulación.`
          }
          return cfg.description
        }

        return (
          <div className="border-t border-slate-800/50 pt-3 mt-1">
            <div className="flex items-center gap-1.5 mb-2">
              <Activity className="w-3 h-3 text-slate-400" />
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wide">Open Interest</span>
            </div>

            {/* Row 1: Régimen del trend */}
            <div className="mb-2">
              <p className="text-[9px] text-slate-600 uppercase tracking-wide mb-1">Régimen (precio × OI)</p>
              <div className={cn('flex items-center justify-between rounded-lg px-3 py-2 border', cfg.bg, cfg.border)}>
                <span className={cn('text-[10px] font-bold font-mono tracking-wide', cfg.color)}>
                  {cfg.label}
                </span>
                {hasDivergence && (
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold font-mono tracking-wide px-1.5 py-0.5 rounded border text-amber-300 bg-amber-500/10 border-amber-500/40 cursor-help">
                          <AlertTriangle className="w-2.5 h-2.5" />
                          DIVERGENCIA
                        </span>
                      </TooltipTrigger>
                      <TooltipContent side="top" className="max-w-xs">
                        <p className="text-xs font-semibold mb-1">Divergencia Trend vs Open Interest</p>
                        <p className="text-xs text-slate-400">El trend de precio y el régimen de OI apuntan en direcciones opuestas. El trend puede estar debilitándose — considerar reducir convicción hasta confirmar.</p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                )}
              </div>
            </div>

            {/* Row 2: Posicionamiento histórico (momentum percentil) */}
            {mom13w !== null && (
              <div className="mb-2">
                <div className="flex items-center justify-between mb-1">
                  <p className="text-[9px] text-slate-600 uppercase tracking-wide">Posicionamiento histórico (13w)</p>
                  {momExtreme && (
                    <span className={cn(
                      'text-[9px] font-bold font-mono px-1.5 py-0.5 rounded border',
                      momSig!.direction === 'BULLISH'
                        ? 'text-emerald-300 bg-emerald-500/15 border-emerald-500/40'
                        : 'text-red-300 bg-red-500/15 border-red-500/40'
                    )}>
                      EXTREMO {momSig!.direction === 'BULLISH' ? 'BULL' : 'BEAR'}
                    </span>
                  )}
                </div>
                {/* Percentile bar */}
                <div className="flex items-center gap-2">
                  <div className="flex-1 h-1.5 bg-slate-700/50 rounded-full overflow-hidden">
                    <div
                      className={cn(
                        'h-full rounded-full transition-all',
                        mom13w >= 80 ? 'bg-emerald-400' :
                        mom13w <= 20 ? 'bg-red-400' : 'bg-slate-400'
                      )}
                      style={{ width: `${Math.max(2, mom13w)}%` }}
                    />
                  </div>
                  <span className={cn(
                    'text-xs font-bold font-mono w-10 text-right',
                    mom13w >= 80 ? 'text-emerald-400' :
                    mom13w <= 20 ? 'text-red-400' : 'text-slate-300'
                  )}>
                    {mom13w.toFixed(0)}<span className="text-[9px] text-slate-600">/100</span>
                  </span>
                </div>
              </div>
            )}

            {/* Row 3: RoC 4w + interpretación */}
            <div className="flex items-center justify-between text-[10px] mb-2">
              <span className="text-slate-500">Cambio OI (4 semanas)</span>
              {oiRoc !== null ? (
                <span className={cn(
                  'font-mono font-semibold',
                  oiRoc > 2  ? 'text-emerald-400' :
                  oiRoc < -2 ? 'text-red-400' : 'text-slate-400'
                )}>
                  {oiRoc > 0 ? '+' : ''}{oiRoc.toFixed(1)}%
                </span>
              ) : <span className="text-slate-600">—</span>}
            </div>

            {/* Interpretación síntesis */}
            <p className="text-[10px] text-slate-500 leading-relaxed italic border-t border-slate-800/40 pt-2">
              {getInterpretation()}
            </p>
          </div>
        )
      })()}

      {/* ── Narrativa ── */}
      <p className="mt-3 pt-3 border-t border-slate-800/50 text-xs text-slate-500 leading-relaxed italic">
        {(score?.narrative as Record<string, string> | null)?.trend
          ?? (isBullish
            ? `${longCount} de ${total} timeframes alcistas. BOS confirmado en estructura de mercado.`
            : isBearish
            ? `${shortCount} de ${total} timeframes bajistas. Estructura de mercado con sesgo bajista.`
            : `Timeframes mixtos sin direccion clara. Esperar confirmacion de estructura.`)}
      </p>
    </MetricCard>
  )
}
