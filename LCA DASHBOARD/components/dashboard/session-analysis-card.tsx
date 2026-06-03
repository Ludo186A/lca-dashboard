'use client'

import { cn } from '@/lib/utils'
import { Clock, TrendingUp, TrendingDown, Minus, Info } from 'lucide-react'
import type { Score } from '@/lib/db'
import { MetricCard } from '@/components/dashboard/base/metric-card'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'

interface SessionSignal {
  signal_type: string
  direction: string | null
  strength: number | null
  value: string | null
  notes: string | null
  date: string | null
}

interface SessionDay {
  date?: string
  asian_class?: string | null
  asian_range?: number | null
  range_ratio?: number | null
  london_dir?: string | null
  london_range?: number | null
  london_sweeps_high?: boolean | null
  london_sweeps_low?: boolean | null
  ny_dir?: string | null
  ny_range?: number | null
  london_ny_continuation?: boolean | null
}

interface SessionStat {
  condition?: string
  stat_group?: string
  n?: number | null
  continuation_pct?: number | null
}

interface SessionAnalysisCardProps {
  sessionSignals: SessionSignal[]
  latestSessionDay?: SessionDay | null
  sessionStats?: SessionStat[]
  score?: Score | null
  assetName?: string
  className?: string
}

function safeNum(value: any): number | null {
  if (value == null) return null
  const n = Number(value)
  return isNaN(n) ? null : n
}

function dirBadge(dir: string | null | undefined) {
  const d = dir?.toUpperCase?.() || ''
  if (d === 'BULL' || d === 'UP' || d === 'LONG') {
    return <span className="text-emerald-400 text-xs font-semibold">▲ BULL</span>
  }
  if (d === 'BEAR' || d === 'DOWN' || d === 'SHORT') {
    return <span className="text-red-400 text-xs font-semibold">▼ BEAR</span>
  }
  return <span className="text-slate-500 text-xs">— NEUTRAL</span>
}

export function SessionAnalysisCard({ sessionSignals, latestSessionDay, sessionStats, score, className }: SessionAnalysisCardProps) {
  const day = latestSessionDay || null
  const stats = Array.isArray(sessionStats) ? sessionStats : []
  
  const asianClass = day?.asian_class || 'NORMAL'
  const londonDir = day?.london_dir || 'FLAT'
  const nyDir = day?.ny_dir || 'FLAT'
  
  const baseStat = stats.find(s => s?.condition === `ASIAN_${asianClass}` && s?.stat_group === 'london_sweep')
  const conditionalStat = stats.find(s => s?.condition === `ASIAN_${asianClass}_LONDON_${londonDir}` && s?.stat_group === 'continuation')
  
  const sessionDir = score?.session_direction || null
  const scoreSession = safeNum(score?.score_session)
  const isBull = sessionDir === 'BULL'
  const isBear = sessionDir === 'BEAR'

  return (
    <MetricCard className={className}>
      {/* HEADER */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-slate-500" />
          <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-400">Sesiones</h3>
        </div>
        <div className="flex items-center gap-2">
          {scoreSession != null && scoreSession > 0 && (
            <span className="text-[10px] text-slate-600 font-mono">+{scoreSession.toFixed(1)} pts</span>
          )}
          <span className={cn(
            'px-2.5 py-1 rounded-lg text-xs font-semibold border',
            isBull ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30' :
            isBear ? 'bg-red-500/10 text-red-400 border-red-500/30' :
            'bg-slate-500/10 text-slate-400 border-slate-500/30'
          )}>
            {isBull ? '▲ BULL' : isBear ? '▼ BEAR' : '—'}
          </span>
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <button className="text-slate-500 hover:text-slate-300 transition-colors">
                  <Info className="w-5 h-5" />
                </button>
              </TooltipTrigger>
              <TooltipContent side="top" className="max-w-sm">
                <p className="text-sm font-semibold mb-1">Análisis de Sesiones (Asian → London → NY)</p>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Las sesiones de trading se comportan de manera predecible. 
                  Asian establece el rango inicial. London suele barrer uno de los extremos (sweep) 
                  antes de establecer la dirección del día. NY tiende a continuar o revertir el movimiento de London.
                </p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
      </div>

      {!day ? (
        <p className="text-sm text-slate-500">Sin datos de sesión reciente.</p>
      ) : (
        <div className="space-y-3">
          {/* NARRATIVE */}
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <div className="p-3 bg-slate-800/40 rounded-lg border border-slate-700/30 cursor-help hover:bg-slate-800/60 transition-colors">
                  <p className="text-sm text-slate-300 leading-relaxed">
                    Asian {asianClass.toLowerCase()} (rango: {safeNum(day?.asian_range)?.toFixed(1) || '—'} pts
                    {safeNum(day?.range_ratio) != null ? `, ${safeNum(day?.range_ratio)?.toFixed(1)}× ATR` : ''}) → 
                    London {day?.london_sweeps_high ? 'barrió HIGH' : day?.london_sweeps_low ? 'barrió LOW' : 'sin sweep'} | 
                    {londonDir} → 
                    NY {day?.london_ny_continuation ? 'continuó' : 'revirtió'} | {nyDir}
                  </p>
                </div>
              </TooltipTrigger>
              <TooltipContent side="bottom" className="max-w-md">
                <p className="text-sm font-semibold mb-2">¿Qué está pasando?</p>
                <p className="text-sm text-slate-300 leading-relaxed">
                  El flujo de hoy: Asian ({asianClass}) → London ({londonDir}) → NY ({nyDir}). 
                  {day?.london_ny_continuation ? 
                    'NY está continuando el momentum de London, lo que sugiere convicción en la dirección establecida.' :
                    'NY está revirtiendo el movimiento de London, posible manipulación o toma de ganancias antes de continuar o cambiar dirección.'}
                </p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>

          {/* Asian */}
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <div className="cursor-help">
                  <p className="text-xs uppercase tracking-wider text-slate-500 mb-2">Asian (22:00-07:00 UTC) — <span className="text-slate-300">{asianClass}</span></p>
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="bg-slate-900/50 rounded p-2">
                      <span className="text-xs text-slate-600 block mb-1">Range</span>
                      <span className="text-sm font-mono text-slate-300">{safeNum(day?.asian_range)?.toFixed(1) || '—'} pts</span>
                    </div>
                    <div className="bg-slate-900/50 rounded p-2">
                      <span className="text-xs text-slate-600 block mb-1">vs ATR</span>
                      <span className="text-sm font-mono text-slate-300">{safeNum(day?.range_ratio)?.toFixed(1) || '—'}×</span>
                    </div>
                    <div className="bg-slate-900/50 rounded p-2">
                      <span className="text-xs text-slate-600 block mb-1">Histórico</span>
                      <span className="text-xs text-slate-400">n={baseStat?.n ?? '—'} días</span>
                    </div>
                  </div>
                </div>
              </TooltipTrigger>
              <TooltipContent side="top" className="max-w-sm">
                <p className="text-sm font-semibold mb-1">Sesión Asiática ({asianClass})</p>
                <p className="text-sm text-slate-300 leading-relaxed mb-2">
                  {asianClass === 'ACCUMULATION' ? 
                    'Rango comprimido (< 0.7× ATR). Alto potencial de breakout en London. Históricamente, cuando Asian acumula, London tiende a barrer uno de los extremos.' :
                    asianClass === 'EXPANSION' ? 
                    'Rango extendido (> 1.3× ATR). Menor probabilidad de sweep limpio. London puede consolidar o tener movimiento errático.' :
                    'Rango normal. Expectativa de comportamiento estándar: posible sweep + dirección clara.'}
                </p>
                <p className="text-xs text-slate-400">
                  Basado en {baseStat?.n ?? '—'} días históricos similares.
                </p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>

          {/* London */}
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <div className="cursor-help">
                  <p className="text-xs uppercase tracking-wider text-slate-500 mb-2">London (07:00-16:00 UTC)</p>
                  <div className="flex items-center gap-2 mb-2">
                    {day?.london_sweeps_high && <span className="text-xs px-2 py-1 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-medium">SWEEP HIGH ✓</span>}
                    {day?.london_sweeps_low && <span className="text-xs px-2 py-1 rounded bg-red-500/10 text-red-400 border border-red-500/20 font-medium">SWEEP LOW ✓</span>}
                    {dirBadge(londonDir)}
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-center">
                    <div className="bg-slate-900/50 rounded p-2">
                      <span className="text-xs text-slate-600 block mb-1">Range</span>
                      <span className="text-sm font-mono text-slate-300">{safeNum(day?.london_range)?.toFixed(1) || '—'} pts</span>
                    </div>
                    <div className="bg-slate-900/50 rounded p-2">
                      <span className="text-xs text-slate-600 block mb-1">Prob. NY Continue</span>
                      <span className="text-sm font-mono text-slate-300">{safeNum(conditionalStat?.continuation_pct)?.toFixed(0) || '—'}%</span>
                    </div>
                  </div>
                </div>
              </TooltipTrigger>
              <TooltipContent side="top" className="max-w-md">
                <p className="text-sm font-semibold mb-1">Sesión de London — {londonDir}</p>
                <p className="text-sm text-slate-300 leading-relaxed mb-2">
                  {day?.london_sweeps_high ? 
                    'London barrió el HIGH asiático. Históricamente, tras sweep HIGH, el cierre alcista ocurre aproximadamente 70-75% de las veces.' :
                    day?.london_sweeps_low ? 
                    'London barrió el LOW asiático. Históricamente, tras sweep LOW, el cierre bajista ocurre aproximadamente 70-75% de las veces.' :
                    'London no realizó sweep claro. La dirección puede ser menos definida o requerir confirmación en NY.'}
                </p>
                <p className="text-sm text-slate-300 leading-relaxed">
                  {conditionalStat?.continuation_pct != null ? 
                    `Cuando Asian fue ${asianClass} y London cerró ${londonDir}, NY continúa esa dirección ${Number(conditionalStat.continuation_pct).toFixed(0)}% del tiempo.` :
                    'No hay suficiente data histórica para esta combinación específica.'}
                </p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>

          {/* NY */}
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <div className="cursor-help">
                  <p className="text-xs uppercase tracking-wider text-slate-500 mb-2">New York (13:00-22:00 UTC)</p>
                  <div className="flex items-center gap-2">
                    {day?.london_ny_continuation != null && (
                      <span className={cn(
                        'text-xs px-2 py-1 rounded border font-medium',
                        day.london_ny_continuation ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-red-500/10 text-red-400 border-red-500/20'
                      )}>
                        {day.london_ny_continuation ? 'CONTINÚA ✓' : 'REVIRTIÓ ✗'}
                      </span>
                    )}
                    {dirBadge(nyDir)}
                  </div>
                </div>
              </TooltipTrigger>
              <TooltipContent side="top" className="max-w-sm">
                <p className="text-sm font-semibold mb-1">Sesión de NY — {nyDir}</p>
                <p className="text-sm text-slate-300 leading-relaxed">
                  {day?.london_ny_continuation ? 
                    `NY está continuando la dirección de London (${londonDir}). Esto sugiere convicción institucional en la dirección establecida.` :
                    `NY está revirtiendo contra London (${londonDir}). Esto puede indicar: (1) toma de ganancias, (2) manipulación antes de continuar, o (3) cambio real de sentimiento.`}
                </p>
                <p className="text-xs text-slate-400 mt-2">
                  La hora de overlap London-NY (13:00-16:00 UTC) es la de máxima liquidez.
                </p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
      )}
    </MetricCard>
  )
}
