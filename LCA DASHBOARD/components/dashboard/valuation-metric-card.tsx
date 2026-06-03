'use client'

import { cn } from '@/lib/utils'
import { ArrowUp, ArrowDown, Info, AlertTriangle } from 'lucide-react'
import type { Valuation, ValuationStats, Score } from '@/lib/db'
import { MetricCard } from '@/components/dashboard/base/metric-card'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'

interface ValuationMetricCardProps {
  valuation: Valuation[]
  valuationStats?: ValuationStats[]
  score?: Score | null
  className?: string
}

const BENCHMARK_LABELS: Record<string, { label: string; desc: string }> = {
  dxy:      { label: 'vs DXY',      desc: 'Comparación relativa del precio vs el Índice del Dólar (DXY). Z-score histórico: qué tan barato o caro está el asset en términos de dólares.' },
  bonds:    { label: 'vs Bonos',    desc: 'Comparación relativa vs rendimiento de bonos del Tesoro. Capta la valuación en contexto de tasas de interés — especialmente relevante para metales y commodities.' },
  combined: { label: 'Combinado',   desc: 'Promedio ponderado de DXY + Bonos. La señal más robusta — filtra ruido de cada benchmark individual.' },
}

function getBenchmarkInfo(b: string) {
  const key = b?.toLowerCase()
  return BENCHMARK_LABELS[key] ?? { label: `vs ${b}`, desc: `Benchmark: ${b}` }
}

function getStatus(extremeType: string | null, valDir: string, zscore: number) {
  if (extremeType) {
    const et = extremeType.toUpperCase()
    if (et.includes('VERY') && (et.includes('UNDER') || et.includes('LOW'))) return { label: 'MUY SUBVALUADO', color: 'emerald' }
    if (et.includes('UNDER') || et.includes('LOW')) return { label: 'SUBVALUADO', color: 'emerald' }
    if (et.includes('VERY') && (et.includes('OVER') || et.includes('HIGH'))) return { label: 'MUY SOBREVALUADO', color: 'red' }
    if (et.includes('OVER') || et.includes('HIGH')) return { label: 'SOBREVALUADO', color: 'red' }
  }
  if (valDir === 'BULL') return { label: 'SUBVALUADO', color: 'emerald' }
  if (valDir === 'BEAR') return { label: 'SOBREVALUADO', color: 'red' }
  if (zscore < -20) return { label: 'SUBVALUADO', color: 'emerald' }
  if (zscore > 20) return { label: 'SOBREVALUADO', color: 'red' }
  return { label: 'NEUTRAL', color: 'slate' }
}

function ValuationPanel({ rows, valDir, stats }: { rows: Valuation[]; valDir: string; stats: ValuationStats[] }) {
  const primary = rows.find(v => v.benchmark?.toLowerCase().includes('dxy')) || rows[0] || null
  if (!primary) return <p className="text-center text-slate-500 text-sm py-4">Sin datos</p>

  const zscore = Number(primary.valuation_zscore) || 0
  const clampedZ = Math.max(-100, Math.min(100, zscore))
  const thermPos = ((clampedZ + 100) / 200) * 100
  const status = getStatus(primary.extreme_type ?? null, valDir, zscore)
  const isBullish = status.color === 'emerald'
  const isBearish = status.color === 'red'
  const isExtreme = primary.is_extreme === true
  const threshold = primary.threshold_used

  const secondaries = rows.filter(v => v.id !== primary.id).slice(0, 2)

  const tf = primary.timeframe?.toLowerCase() === 'd' || primary.timeframe?.toLowerCase() === 'daily' ? '1d' : primary.timeframe?.toLowerCase()
  const extremeTypeKey = primary.extreme_type?.includes('Under') || primary.extreme_type?.includes('under') ? 'Undervalued' : 'Overvalued'
  const stat = isExtreme ? stats.find(s =>
    s.timeframe === tf &&
    s.benchmark?.toLowerCase() === primary.benchmark?.toLowerCase() &&
    s.type === extremeTypeKey
  ) : null

  return (
    <div>
      {/* Main z-score */}
      <div className="flex items-center justify-center gap-2 mb-1">
        <span className={cn(
          'text-4xl font-bold font-mono',
          isBullish ? 'text-emerald-400' : isBearish ? 'text-red-400' : 'text-slate-400'
        )}>
          {zscore > 0 ? '+' : ''}{zscore.toFixed(1)}
        </span>
        {isBullish ? <ArrowDown className="w-6 h-6 text-emerald-400" /> :
         isBearish ? <ArrowUp className="w-6 h-6 text-red-400" /> : null}
        {isExtreme && (
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <AlertTriangle className="w-4 h-4 text-amber-400 cursor-help" />
              </TooltipTrigger>
              <TooltipContent side="top" className="max-w-xs">
                <p className="text-xs font-semibold mb-1">Zona Extrema Activa</p>
                <p className="text-xs text-slate-400">
                  El z-score superó el umbral histórico{threshold ? ` de ${threshold}º percentil` : ''}.
                  Señales en zonas extremas tienen mayor probabilidad de reversión hacia la media.
                </p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        )}
      </div>

      <p className="text-center text-xs text-slate-500 mb-3">
        {getBenchmarkInfo(primary.benchmark).label}
      </p>

      {/* Thermometer */}
      <div className="relative mb-3">
        <div className="flex justify-between text-[10px] text-slate-600 mb-1">
          <span className="text-emerald-500">SUBVALUADO</span>
          <span>NEUTRAL</span>
          <span className="text-red-500">SOBREVALUADO</span>
        </div>
        <div className={cn(
          'relative h-5 rounded-full overflow-hidden',
          isExtreme ? 'ring-2 ring-amber-400/60' : ''
        )}>
          <div className="absolute inset-0" style={{ background: 'linear-gradient(to right, #10b981 0%, #10b981 25%, #fbbf24 50%, #ef4444 75%, #ef4444 100%)' }} />
          <div className="absolute left-1/2 top-0 bottom-0 w-0.5 bg-slate-200/40 transform -translate-x-1/2" />
          <div className="absolute top-0 bottom-0 w-1 bg-white shadow-lg transform -translate-x-1/2 transition-all duration-500" style={{ left: `${thermPos}%` }}>
            <div className="absolute -top-1.5 left-1/2 transform -translate-x-1/2">
              <div className="w-0 h-0 border-l-[5px] border-l-transparent border-r-[5px] border-r-transparent border-t-[6px] border-t-white" />
            </div>
          </div>
        </div>
        <div className="flex justify-between text-[10px] text-slate-700 mt-0.5">
          <span>-100</span><span>-50</span><span>0</span><span>+50</span><span>+100</span>
        </div>
      </div>

      {/* Status badge */}
      <div className="flex justify-center mb-3">
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <span className={cn(
                'px-2.5 py-0.5 rounded text-xs font-semibold border cursor-help',
                status.color === 'emerald' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30' :
                status.color === 'red' ? 'bg-red-500/10 text-red-400 border-red-500/30' :
                'bg-slate-500/10 text-slate-400 border-slate-500/30'
              )}>
                {status.label}
              </span>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="max-w-xs">
              <p className="text-xs font-semibold mb-1">¿Cómo se determina el estado?</p>
              <p className="text-xs text-slate-400">{getBenchmarkInfo(primary.benchmark).desc}</p>
              {threshold && <p className="text-xs text-slate-500 mt-1">Umbral de extremo: percentil {threshold}</p>}
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>

      {/* Threshold context — always visible */}
      {!isExtreme && threshold && (
        <div className="mt-2 mb-2 px-2.5 py-1.5 rounded-lg bg-slate-800/30 border border-slate-700/20">
          <p className="text-[10px] text-slate-500 text-center">
            Umbral extremo: percentil <span className="text-slate-400 font-mono">{threshold}</span>
            {' '}· Z actual: <span className={cn('font-mono font-semibold', isBullish ? 'text-emerald-400' : isBearish ? 'text-red-400' : 'text-slate-400')}>{zscore > 0 ? '+' : ''}{zscore.toFixed(1)}</span>
            {' '}· Sin señal extrema activa
          </p>
        </div>
      )}

      {/* Historical stats — shown only when extreme is active */}
      {stat && (
        <div className="mt-3 mb-2 px-2.5 py-2 rounded-lg bg-slate-800/50 border border-slate-700/30">
          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Histórico — {stat.n_events} casos</p>
          <div className="flex justify-between gap-2">
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <div className="flex-1 text-center cursor-help">
                    <p className={cn('text-sm font-bold font-mono', (stat.wr_reversal_pct ?? 0) >= 65 ? 'text-emerald-400' : (stat.wr_reversal_pct ?? 0) >= 55 ? 'text-amber-400' : 'text-slate-400')}>
                      {stat.wr_reversal_pct != null ? `${stat.wr_reversal_pct}%` : '—'}
                    </p>
                    <p className="text-[10px] text-slate-600">WR reversión</p>
                  </div>
                </TooltipTrigger>
                <TooltipContent side="bottom" className="max-w-xs">
                  <p className="text-xs">De {stat.n_events} veces que el asset llegó a esta zona, {stat.wr_reversal_pct}% resultó en una reversión hacia la media.</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <div className="flex-1 text-center cursor-help">
                    <p className="text-sm font-bold font-mono text-slate-300">
                      {stat.avg_lag_periods != null ? `~${stat.avg_lag_periods}d` : '—'}
                    </p>
                    <p className="text-[10px] text-slate-600">Lag promedio</p>
                  </div>
                </TooltipTrigger>
                <TooltipContent side="bottom" className="max-w-xs">
                  <p className="text-xs">Días promedio que tarda la reversión en materializarse cuando ocurre.</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <div className="flex-1 text-center cursor-help">
                    <p className={cn('text-sm font-bold font-mono', (stat.mfe_mae_ratio ?? 0) >= 1.2 ? 'text-emerald-400' : (stat.mfe_mae_ratio ?? 0) >= 0.8 ? 'text-amber-400' : 'text-red-400')}>
                      {stat.mfe_mae_ratio != null ? `${stat.mfe_mae_ratio}x` : '—'}
                    </p>
                    <p className="text-[10px] text-slate-600">MFE/MAE</p>
                  </div>
                </TooltipTrigger>
                <TooltipContent side="bottom" className="max-w-xs">
                  <p className="text-xs">Ratio recompensa/riesgo histórico. &gt;1x = la ganancia media supera la pérdida media. MFE avg: {stat.avg_mfe_pct}% | MAE avg: {stat.avg_mae_pct}%</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
        </div>
      )}

      {/* Secondary benchmarks */}
      {secondaries.length > 0 && (
        <div className="space-y-1">
          {secondaries.map((v, i) => {
            const z = Number(v.valuation_zscore)
            const info = getBenchmarkInfo(v.benchmark)
            return (
              <TooltipProvider key={i}>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <div className="flex justify-between items-center py-1.5 px-2.5 rounded-lg bg-slate-800/30 cursor-help">
                      <span className="text-xs text-slate-500">{info.label}</span>
                      <span className={cn('font-mono text-xs font-medium', z < -10 ? 'text-emerald-400' : z > 10 ? 'text-red-400' : 'text-slate-400')}>
                        {z > 0 ? '+' : ''}{z.toFixed(1)}
                        {v.is_extreme && <span className="ml-1 text-amber-400">●</span>}
                      </span>
                    </div>
                  </TooltipTrigger>
                  <TooltipContent side="left" className="max-w-xs">
                    <p className="text-xs">{info.desc}</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            )
          })}
        </div>
      )}
    </div>
  )
}

export function ValuationMetricCard({ valuation, valuationStats = [], score, className }: ValuationMetricCardProps) {
  const normalize = (tf: string) => {
    const t = (tf ?? '').toLowerCase()
    if (t === 'd' || t === 'daily' || t === '1d') return '1d'
    if (t === '4h') return '4h'
    return t
  }

  const rows1d = valuation.filter(v => normalize(v.timeframe) === '1d')
  const rows4h = valuation.filter(v => normalize(v.timeframe) === '4h')

  const has1d = rows1d.length > 0
  const has4h = rows4h.length > 0
  const hasBoth = has1d && has4h

  const valDir = (score?.val_direction ?? '').toUpperCase()

  const getPrimaryStatus = (rows: Valuation[]) => {
    const p = rows.find(v => v.benchmark?.toLowerCase().includes('dxy')) || rows[0]
    if (!p) return null
    return getStatus(p.extreme_type ?? null, valDir, Number(p.valuation_zscore) || 0)
  }

  const status1d = has1d ? getPrimaryStatus(rows1d) : null
  const status4h = has4h ? getPrimaryStatus(rows4h) : null
  const hasDivergence = hasBoth && status1d && status4h &&
    status1d.color !== status4h.color &&
    status1d.color !== 'slate' && status4h.color !== 'slate'

  return (
    <MetricCard className={className}>
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-400">Valuación</h3>
          {hasDivergence && (
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-500/10 text-amber-400 border border-amber-500/30 cursor-help">
                    ⚠ DIVERGENCIA
                  </span>
                </TooltipTrigger>
                <TooltipContent side="top" className="max-w-xs">
                  <p className="text-xs font-semibold mb-1">Divergencia entre timeframes</p>
                  <p className="text-xs text-slate-400">
                    1D y 4H apuntan en direcciones opuestas. Puede indicar un pullback dentro de la tendencia mayor, o una transición de régimen. Esperar confirmación antes de operar.
                  </p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          )}
        </div>
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <button className="text-slate-500 hover:text-slate-300 transition-colors">
                <Info className="w-4 h-4" />
              </button>
            </TooltipTrigger>
            <TooltipContent side="top" className="max-w-sm">
              <p className="text-xs font-semibold mb-1">Valuación Relativa Histórica</p>
              <ul className="text-xs text-slate-400 space-y-1">
                <li><span className="text-white">Escala:</span> -100 (mínimo histórico) → +100 (máximo histórico)</li>
                <li><span className="text-white">DXY:</span> precio del asset vs el dólar históricamente</li>
                <li><span className="text-white">Bonos:</span> relativo a tasas de interés — clave para metales</li>
                <li><span className="text-white">Combinado:</span> promedio ponderado DXY + Bonos — señal más robusta</li>
                <li><span className="text-white">1D vs 4H:</span> si van en sentidos opuestos = DIVERGENCIA</li>
              </ul>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>

      {/* Two thermometers stacked */}
      {!has1d && !has4h ? (
        <div className="flex flex-col items-center justify-center py-8 text-slate-500">
          <span className="text-3xl font-mono font-bold mb-2">—</span>
          <p className="text-sm">Sin datos de valuación</p>
        </div>
      ) : (
        <div className={cn('space-y-5', hasBoth && 'divide-y divide-slate-800/50')}>
          {has1d && (
            <div className={hasBoth ? 'pb-5' : ''}>
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2">Diario — 1D</p>
              <ValuationPanel rows={rows1d} valDir={valDir} stats={valuationStats} />
            </div>
          )}
          {has4h && (
            <div className={hasBoth ? 'pt-5' : ''}>
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2">Intraday — 4H</p>
              <ValuationPanel rows={rows4h} valDir={valDir} stats={valuationStats} />
            </div>
          )}
        </div>
      )}

      {/* Narrative */}
      <p className="mt-4 pt-4 border-t border-slate-800/50 text-sm text-slate-500 leading-relaxed italic">
        {(score?.narrative as Record<string, string> | null)?.valuation
          ?? 'Sin narrativa de valuación disponible. Correr extract_scores.py para generar.'}
      </p>
    </MetricCard>
  )
}
