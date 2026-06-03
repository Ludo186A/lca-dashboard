'use client'

import { cn } from '@/lib/utils'
import { Info, AlertTriangle, Activity } from 'lucide-react'
import type { Signal, Score } from '@/lib/db'
import { MetricCard } from '@/components/dashboard/base/metric-card'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'

interface BalanceGaugeCardProps {
  signals: Signal[]
  score?: Score | null
  className?: string
}

// Parse the notes field from the extractor:
// "Level: OVEREXTENDED_SHORT | Ratio: 0.50 vs Norm: 1.50 | OptThr: 20%"
function parseNotes(notes: string | null): {
  level: string
  ratio: number | null
  norm: number | null
  optThr: number | null
} {
  if (!notes) return { level: '', ratio: null, norm: null, optThr: null }
  const levelMatch = notes.match(/Level:\s*([^\|]+)/)
  const ratioMatch = notes.match(/Ratio:\s*([\d.]+)/)
  const normMatch = notes.match(/Norm:\s*([\d.]+)/)
  const optThrMatch = notes.match(/OptThr:\s*([\d.]+)/)
  return {
    level: levelMatch ? levelMatch[1].trim() : '',
    ratio: ratioMatch ? parseFloat(ratioMatch[1]) : null,
    norm: normMatch ? parseFloat(normMatch[1]) : null,
    optThr: optThrMatch ? parseFloat(optThrMatch[1]) : null,
  }
}

function parseConfluenceNotes(notes: string | null): {
  events: number | null
  wr: number | null
  lift: number | null
} {
  if (!notes) return { events: null, wr: null, lift: null }
  const evMatch = notes.match(/Confluence events:\s*(\d+)/)
  const wrMatch = notes.match(/WR:\s*([\d.]+)/)
  const liftMatch = notes.match(/Lift:\s*([\d.]+)/)
  return {
    events: evMatch ? parseInt(evMatch[1]) : null,
    wr: wrMatch ? parseFloat(wrMatch[1]) : null,
    lift: liftMatch ? parseFloat(liftMatch[1]) : null,
  }
}

// Centered deviation bar: 0 in the middle, extends left (SHORT_EXT) or right (LONG_EXT)
// CONTRARIAN logic: LONG_EXT (market overextended up) → correction DOWN expected → red
//                   SHORT_EXT (market overextended down) → bounce UP expected → green
function DeviationBar({
  label,
  timeframeLabel,
  deviationPct,
  direction,
  strength,
  notes,
  tooltip,
}: {
  label: string
  timeframeLabel: string
  deviationPct: number | null
  direction: string | null
  strength: number | null
  notes: string | null
  tooltip: string
}) {
  const { level, ratio, norm, optThr } = parseNotes(notes)
  const dev = deviationPct ?? 0
  const absDev = Math.abs(dev)

  // Cap display at 150% for bar width
  const barPct = Math.min((absDev / 150) * 50, 50) // max 50% of half-bar

  const isLongExt = direction === 'LONG_EXT'
  const isShortExt = direction === 'SHORT_EXT'

  // CONTRARIAN: LONG_EXT = market overextended up = correction down expected = RED signal
  //             SHORT_EXT = market overextended down = bounce expected = GREEN signal
  const barColor = isLongExt
    ? 'bg-red-500'
    : isShortExt
    ? 'bg-emerald-500'
    : 'bg-slate-500'

  const devTextColor = isLongExt
    ? 'text-red-400'
    : isShortExt
    ? 'text-emerald-400'
    : 'text-slate-400'

  const strengthLabel =
    strength === 3 ? 'EXTREME' : strength === 2 ? 'MODERATE' : strength === 1 ? 'LOW' : 'NONE'

  const strengthColor =
    strength === 3
      ? 'text-amber-400'
      : strength === 2
      ? 'text-orange-400/80'
      : 'text-slate-500'

  const levelDisplay = level.replace(/_/g, ' ')

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <div className="bg-slate-800/40 border border-slate-700/30 rounded-lg p-3 cursor-default">
            <div className="flex items-center justify-between mb-2">
              <div>
                <span className="text-xs font-medium text-slate-300">{label}</span>
                <span className="text-[9px] text-slate-600 ml-1.5">{timeframeLabel}</span>
              </div>
              <div className="flex items-center gap-1.5">
                {strength !== null && strength > 0 && (
                  <span className={cn('text-[9px] font-semibold', strengthColor)}>
                    {strengthLabel}
                  </span>
                )}
                <span className={cn('text-sm font-mono font-bold', devTextColor)}>
                  {dev > 0 ? '+' : ''}{dev.toFixed(1)}%
                </span>
              </div>
            </div>

            {/* Centered bar */}
            <div className="relative w-full h-2.5 bg-slate-900 rounded-full overflow-hidden">
              {/* Center divider */}
              <div className="absolute left-1/2 top-0 bottom-0 w-px bg-slate-600 z-10" />
              {/* Bar extends from center */}
              {isLongExt && (
                <div
                  className={cn('absolute top-0 bottom-0 rounded-full', barColor)}
                  style={{ left: '50%', width: `${barPct}%` }}
                />
              )}
              {isShortExt && (
                <div
                  className={cn('absolute top-0 bottom-0 rounded-full', barColor)}
                  style={{ right: '50%', width: `${barPct}%` }}
                />
              )}
            </div>

            <div className="flex justify-between mt-1">
              <span className="text-[9px] text-emerald-500/50">← REBOTE</span>
              <span className="text-[9px] text-slate-700">NORMAL</span>
              <span className="text-[9px] text-red-500/50">CORRECCIÓN →</span>
            </div>

            {/* Level + ratio */}
            {level && (
              <div className="mt-2 flex items-center justify-between">
                <span className={cn(
                  'text-[10px] font-medium',
                  isLongExt ? 'text-red-400/70' : isShortExt ? 'text-emerald-400/70' : 'text-slate-500'
                )}>
                  {levelDisplay}
                </span>
                {ratio !== null && norm !== null && (
                  <span className="text-[10px] text-slate-600 font-mono">
                    {ratio.toFixed(2)} / {norm.toFixed(2)}
                  </span>
                )}
              </div>
            )}
            {optThr !== null && (
              <p className="text-[9px] text-slate-600 mt-0.5">Umbral óptimo: {optThr}%</p>
            )}
          </div>
        </TooltipTrigger>
        <TooltipContent side="top" className="max-w-xs">
          <p className="text-xs">{tooltip}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}

const COMBINED_SIGNAL_LABELS: Record<string, { label: string; color: string; description: string }> = {
  IMMINENT_CORRECTION_HIGH_PROBABILITY: {
    label: 'CORRECCIÓN INMINENTE',
    color: 'bg-red-500/15 text-red-400 border-red-500/40',
    description: 'Weekly Y Daily sobrecargados en la misma dirección. Alta probabilidad de corrección.',
  },
  IMMINENT_REVERSAL_HIGH_PROBABILITY: {
    label: 'REVERSIÓN INMINENTE',
    color: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/40',
    description: 'Weekly Y Daily sobrevendidos en la misma dirección. Alta probabilidad de rebote.',
  },
  PREPARE_FOR_MAJOR_CORRECTION: {
    label: 'PREPARAR CORRECCIÓN',
    color: 'bg-orange-500/15 text-orange-400 border-orange-500/40',
    description: 'Weekly sobrecargado, Daily neutral. Corrección mayor en preparación.',
  },
  PREPARE_FOR_MAJOR_REVERSAL: {
    label: 'PREPARAR REVERSIÓN',
    color: 'bg-teal-500/15 text-teal-400 border-teal-500/40',
    description: 'Weekly sobrevendido, Daily neutral. Reversión mayor en preparación.',
  },
  MODERATE_CORRECTION_SIGNAL: {
    label: 'SEÑAL MODERADA BAJA',
    color: 'bg-rose-500/10 text-rose-400 border-rose-500/30',
    description: 'Weekly sobrecargado, Daily en construcción. Señal moderada de corrección.',
  },
  MODERATE_REVERSAL_SIGNAL: {
    label: 'SEÑAL MODERADA ALZA',
    color: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/30',
    description: 'Weekly sobrevendido, Daily en construcción. Señal moderada de reversión.',
  },
  MONITOR_ONLY: {
    label: 'MONITOREAR',
    color: 'bg-slate-500/10 text-slate-400 border-slate-500/30',
    description: 'Sin desequilibrio significativo en ningún timeframe. Mercado en balance normal.',
  },
}

export function BalanceGaugeCard({ signals, score, className }: BalanceGaugeCardProps) {
  // Extract BG signals from the signals array
  const bgDevWeekly = signals.find(s => s.signal_type === 'BG_DEV_WEEKLY')
  const bgDevDaily = signals.find(s => s.signal_type === 'BG_DEV_DAILY')
  const bgCombined = signals.find(s => s.signal_type === 'BG_COMBINED_SIGNAL')
  const bgConfluence = signals.find(s => s.signal_type === 'BG_VALUATION_CONFLUENCE')

  const noData = !bgDevWeekly && !bgDevDaily && !bgCombined

  // Combined signal info
  const combinedSignalKey = bgCombined?.notes?.replace('Combined signal: ', '') ?? 'MONITOR_ONLY'
  const combinedInfo = COMBINED_SIGNAL_LABELS[combinedSignalKey] ?? COMBINED_SIGNAL_LABELS['MONITOR_ONLY']

  // bg_direction from score (BULL/BEAR/NEUTRAL → LONG/SHORT from BG_COMBINED_SIGNAL)
  const bgDir = (score?.bg_direction ?? '').toUpperCase()
  const isBullish = bgDir === 'LONG' || bgDir === 'BULL'
  const isBearish = bgDir === 'SHORT' || bgDir === 'BEAR'

  // Score points
  const scoreBG = score?.score_balance_gauge != null ? Number(score.score_balance_gauge) : null

  // Confluence data
  const confluenceNotes = parseConfluenceNotes(bgConfluence?.notes ?? null)
  const hasConfluence = bgConfluence != null && confluenceNotes.events != null && (confluenceNotes.events ?? 0) >= 10
  const confluenceLift = confluenceNotes.lift ?? 0
  const liftStrong = confluenceLift >= 1.1

  return (
    <MetricCard className={className}>
      {/* ── HEADER ── */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Activity className="w-4 h-4 text-slate-500" />
          <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-400">
            Balance Gauge
          </h3>
        </div>
        <div className="flex items-center gap-2">
          {scoreBG != null && (
            <span className="text-[10px] text-slate-600 font-mono">
              +{Number(scoreBG).toFixed(1)} pts
            </span>
          )}
          <span className={cn(
            'px-2.5 py-1 rounded-lg text-xs font-semibold border',
            isBullish
              ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
              : isBearish
              ? 'bg-red-500/10 text-red-400 border-red-500/30'
              : 'bg-slate-500/10 text-slate-400 border-slate-500/30'
          )}>
            {isBullish ? '▲ BULL' : isBearish ? '▼ BEAR' : '— NEUTRAL'}
          </span>
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <button className="text-slate-500 hover:text-slate-300 transition-colors">
                  <Info className="w-4 h-4" />
                </button>
              </TooltipTrigger>
              <TooltipContent side="top" className="max-w-xs">
                <p className="text-xs">
                  Balance Gauge mide la desviación del ratio UP/DOWN actual vs su norma histórica.
                  Es una señal CONTRARIAN: si el mercado subió más de lo normal (LONG_EXT), anticipa corrección.
                  Si bajó más de lo normal (SHORT_EXT), anticipa rebote.
                </p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
      </div>

      {noData ? (
        <p className="text-sm text-slate-500">No Balance Gauge data available</p>
      ) : (
        <>
          {/* ── SECCIÓN A: SEÑAL COMBINADA ── */}
          <div className="mb-4">
            <p className="text-[10px] uppercase tracking-wider text-slate-600 mb-2">A. Señal Combinada</p>
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <div className={cn(
                    'flex items-center gap-2 px-3 py-2.5 rounded-lg border cursor-default',
                    combinedInfo.color
                  )}>
                    {combinedSignalKey !== 'MONITOR_ONLY' && (
                      <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0" />
                    )}
                    <span className="text-xs font-semibold">{combinedInfo.label}</span>
                  </div>
                </TooltipTrigger>
                <TooltipContent side="top" className="max-w-xs">
                  <p className="text-xs">{combinedInfo.description}</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>

          {/* ── SECCIÓN B: DEVIATION GAUGES ── */}
          <div className="mb-4">
            <p className="text-[10px] uppercase tracking-wider text-slate-600 mb-2">B. Desequilibrio por Timeframe</p>
            <div className="space-y-2">
              {bgDevWeekly && (
                <DeviationBar
                  label="Semanal"
                  timeframeLabel="1W"
                  deviationPct={bgDevWeekly.value != null ? parseFloat(String(bgDevWeekly.value)) : null}
                  direction={bgDevWeekly.direction}
                  strength={bgDevWeekly.strength}
                  notes={bgDevWeekly.notes}
                  tooltip="Desequilibrio semanal: compara el ratio UP/DOWN de las últimas 5 semanas vs la norma histórica del asset. CONTRARIAN — LONG_EXT anticipa corrección, SHORT_EXT anticipa rebote."
                />
              )}
              {bgDevDaily && (
                <DeviationBar
                  label="Diario"
                  timeframeLabel="1D"
                  deviationPct={bgDevDaily.value != null ? parseFloat(String(bgDevDaily.value)) : null}
                  direction={bgDevDaily.direction}
                  strength={bgDevDaily.strength}
                  notes={bgDevDaily.notes}
                  tooltip="Desequilibrio diario: ventana de 5 días recientes vs norma histórica. Cuando diario y semanal se alinean, la señal combinada sube a HIGH PROBABILITY."
                />
              )}
            </div>
          </div>

          {/* ── SECCIÓN C: CONFLUENCE ── */}
          {hasConfluence && (
            <div className="mb-4">
              <p className="text-[10px] uppercase tracking-wider text-slate-600 mb-2">C. Confluencia con Valuación</p>
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <div className="bg-slate-800/30 rounded-lg p-3 cursor-default">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs text-slate-400">Lift sobre baseline</span>
                        <span className={cn(
                          'text-sm font-mono font-bold',
                          liftStrong ? 'text-amber-400' : 'text-slate-400'
                        )}>
                          {confluenceLift != null ? Number(confluenceLift).toFixed(2) : 'N/A'}x
                          {liftStrong && <AlertTriangle className="inline w-3 h-3 ml-1 text-amber-400" />}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-2 mt-2">
                        <div className="text-center p-1.5 rounded bg-slate-800/40">
                          <span className="text-[10px] text-slate-600 block">Eventos</span>
                          <span className="text-xs font-mono text-slate-300">{confluenceNotes.events}</span>
                        </div>
                        <div className="text-center p-1.5 rounded bg-slate-800/40">
                          <span className="text-[10px] text-slate-600 block">WR 10d</span>
                          <span className={cn(
                            'text-xs font-mono',
                            (confluenceNotes.wr ?? 0) > 55 ? 'text-emerald-400' : 'text-slate-400'
                          )}>
                            {confluenceNotes.wr != null ? Number(confluenceNotes.wr).toFixed(1) : 'N/A'}%
                          </span>
                        </div>
                      </div>
                    </div>
                  </TooltipTrigger>
                  <TooltipContent side="top" className="max-w-xs">
                    <p className="text-xs">
                      Cuando BG extremo coincide con Valuación extrema en el mismo período,
                      la probabilidad de corrección se amplifica por el Lift factor.
                      Lift &gt;1.1x = amplificación estadísticamente significativa.
                    </p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
          )}

          {/* ── NOTA METODOLÓGICA ── */}
          <p className="text-[10px] text-slate-600 leading-relaxed">
            Señal contrarian de estructura de precio. Desequilibrio ≥50% = EXTREME.
            {' '}No predice timing exacto — indica cuándo el mercado está estadísticamente sobreextendido.
          </p>
        </>
      )}

      {/* Narrative — from backend (fact_scores.narrative.balance_gauge) */}
      {score?.narrative?.balance_gauge && (
        <p className="mt-4 pt-4 border-t border-slate-800/50 text-sm text-slate-500 leading-relaxed italic">
          {score.narrative.balance_gauge}
        </p>
      )}
    </MetricCard>
  )
}
