'use client'

import { TrendingDown, TrendingUp, Activity, Info, ArrowRightLeft, Zap } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { SrLevel } from '@/lib/db'
import { MetricCard } from '@/components/dashboard/base/metric-card'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { fmtPrice } from '@/lib/utils/formatters'

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

interface SrMetricCardProps {
  srLevels: SrLevel[]
  currentPrice?: number | null
  assetName: string
  className?: string
}

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

function distColor(d: number): string {
  if (d < 1)  return 'text-red-400 font-bold'
  if (d < 3)  return 'text-orange-400 font-semibold'
  if (d < 6)  return 'text-yellow-500'
  return 'text-slate-500'
}

function strengthStyle(s: SrLevel['level_strength']): { label: string; color: string; bg: string; border: string; tooltip: string } {
  switch (s) {
    case 'fresh':    return { label: 'Fresco',     color: 'text-sky-300',     bg: 'bg-sky-500/10',     border: 'border-sky-500/25',     tooltip: '1-2 toques — nivel nuevo, alta probabilidad de respeto.' }
    case 'moderate': return { label: 'Moderado',   color: 'text-blue-300',    bg: 'bg-blue-500/10',    border: 'border-blue-500/25',    tooltip: '3-4 toques — nivel fiable con primeras señales de desgaste.' }
    case 'weakened': return { label: 'Debilitado', color: 'text-orange-300',  bg: 'bg-orange-500/10',  border: 'border-orange-500/25',  tooltip: '5-6 toques — zona perdiendo fuerza, probabilidad de ruptura creciente.' }
    case 'exhausted': return { label: 'Agotado',   color: 'text-slate-500',   bg: 'bg-slate-700/20',   border: 'border-slate-600/30',   tooltip: '7+ toques — zona probablemente rota o con ruido arquitectónico.' }
    default:         return { label: 'Fresco',     color: 'text-sky-300',     bg: 'bg-sky-500/10',     border: 'border-sky-500/25',     tooltip: 'Estado desconocido.' }
  }
}

function rangeScaleLabel(scale: string | null): string {
  if (scale === 'intra-month')  return 'Intra-mes'
  if (scale === 'multi-month')  return 'Multi-mes'
  if (scale === 'intra-year')   return 'Intra-año'
  return 'Rango'
}

function buildNarrative(
  rangeActive: boolean,
  rangeInfo: Pick<SrLevel, 'range_high' | 'range_low' | 'range_width_pct' | 'range_days' | 'range_scale'> | null,
  nearestR: SrLevel | null,
  nearestS: SrLevel | null,
  currentPrice: number | null,
  assetName: string
): string {
  if (rangeActive && rangeInfo?.range_high && rangeInfo?.range_low) {
    const parts: string[] = []
    const scale = rangeScaleLabel(rangeInfo.range_scale)
    parts.push(
      `RANGO ACTIVO (${scale}, ${rangeInfo.range_days ?? '?'} días). El precio oscila entre soporte en ${fmtPrice(rangeInfo.range_low, assetName)} y resistencia en ${fmtPrice(rangeInfo.range_high, assetName)} — ancho ${(rangeInfo.range_width_pct ?? 0).toFixed(1)}%.`
    )
    if (nearestR && nearestR.distance_pct < 3) {
      const str = strengthStyle(nearestR.level_strength)
      parts.push(`El precio se aproxima a resistencia en ${fmtPrice(nearestR.level_price, assetName)} (${nearestR.distance_pct.toFixed(1)}% arriba, ${str.label.toLowerCase()}). ${nearestR.sd_confluence ? 'Confluencia con zona Supply/Demand — señal reforzada.' : ''}`)
    }
    if (nearestS && nearestS.distance_pct < 3) {
      const str = strengthStyle(nearestS.level_strength)
      parts.push(`El precio se aproxima a soporte en ${fmtPrice(nearestS.level_price, assetName)} (${nearestS.distance_pct.toFixed(1)}% abajo, ${str.label.toLowerCase()}). ${nearestS.sd_confluence ? 'Confluencia con zona Supply/Demand — señal reforzada.' : ''}`)
    }
    return parts.join(' ')
  }

  // No range — asset is trending or no S&D zones defined
  if (!nearestR && !nearestS) return 'Sin datos de niveles S&R disponibles para este asset.'
  const parts: string[] = []
  parts.push('Sin rango activo detectado — el asset no presenta Supply/Demand zones válidas que delimiten un rango operativo. Probable tendencia activa.')
  if (nearestR) parts.push(`Resistencia estructural más cercana: ${fmtPrice(nearestR.level_price, assetName)} (${nearestR.distance_pct.toFixed(1)}% arriba, ${nearestR.n_touches} toques).`)
  if (nearestS) parts.push(`Soporte estructural más cercano: ${fmtPrice(nearestS.level_price, assetName)} (${nearestS.distance_pct.toFixed(1)}% abajo, ${nearestS.n_touches} toques).`)
  return parts.join(' ')
}

// ─────────────────────────────────────────────────────────────────────────────
// Sub-component: compact level row
// ─────────────────────────────────────────────────────────────────────────────

function LevelRow({ level, isNearest, assetName }: { level: SrLevel; isNearest?: boolean; assetName: string }) {
  const isR = level.level_type === 'resistance'
  const str = strengthStyle(level.level_strength ?? 'fresh')
  return (
    <div className={cn(
      'flex items-center justify-between px-3 py-1.5 rounded-lg border transition-colors',
      isR ? 'bg-red-950/20 border-red-800/25' : 'bg-emerald-950/20 border-emerald-800/25',
      isNearest && 'ring-1 ring-offset-0',
      isNearest && isR && 'ring-red-600/50',
      isNearest && !isR && 'ring-emerald-600/50',
    )}>
      <div className="flex items-center gap-2 min-w-0">
        {isR
          ? <TrendingDown className="w-3 h-3 text-red-400 flex-shrink-0" />
          : <TrendingUp   className="w-3 h-3 text-emerald-400 flex-shrink-0" />
        }
        <span className="text-sm font-mono font-semibold text-slate-100">
          {fmtPrice(level.level_price, assetName)}
        </span>
        {level.sd_confluence && (
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <span className="text-amber-400 cursor-help" title="">
                  <Zap className="w-3 h-3" />
                </span>
              </TooltipTrigger>
              <TooltipContent side="top" className="max-w-xs">
                <p className="text-xs font-semibold text-amber-300">Confluencia S&amp;D</p>
                <p className="text-xs text-slate-400">Este nivel S&amp;R coincide con una zona Supply/Demand institucional (±1.5%). Mayor probabilidad de reacción del precio.</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        )}
        {isNearest && (
          <span className="text-[10px] text-slate-500 uppercase tracking-wide">más cercano</span>
        )}
      </div>
      <div className="flex items-center gap-2 text-xs flex-shrink-0">
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <span className={cn('px-1.5 py-0.5 rounded border text-[10px] font-medium cursor-help', str.bg, str.border, str.color)}>
                {level.n_touches}× {str.label}
              </span>
            </TooltipTrigger>
            <TooltipContent side="left" className="max-w-xs">
              <p className="text-xs font-semibold mb-1">Re-visitas: {level.n_touches}×</p>
              <p className="text-xs text-slate-400">{str.tooltip}</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <span className={cn('w-12 text-right text-xs cursor-help', distColor(level.distance_pct))}>
                {level.distance_pct.toFixed(2)}%
              </span>
            </TooltipTrigger>
            <TooltipContent side="left" className="max-w-xs">
              <p className="text-xs">Distancia al precio actual: {level.distance_pct.toFixed(2)}%. {level.distance_pct < 1 ? 'ZONA ACTIVA — precio muy cerca del nivel.' : level.distance_pct < 3 ? 'Proximidad alta — monitorear.' : 'Lejos del precio actual.'}</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// Main component
// ─────────────────────────────────────────────────────────────────────────────

export function SrMetricCard({ srLevels, currentPrice, assetName, className }: SrMetricCardProps) {
  if (!srLevels || srLevels.length === 0) {
    return (
      <div className={cn(
        'rounded-xl bg-slate-900/50 backdrop-blur-md border border-slate-800/50 shadow-lg shadow-slate-950/50 p-6',
        className
      )}>
        <div className="flex items-center gap-2.5 mb-4">
          <Activity className="w-4 h-4 text-slate-400" />
          <h3 className="text-sm font-semibold text-slate-200 uppercase tracking-wider">Soporte &amp; Resistencia</h3>
        </div>
        <p className="text-sm text-slate-500">Sin datos S&R disponibles.</p>
      </div>
    )
  }

  const price = currentPrice ?? srLevels[0]?.current_price ?? null

  // Range info from first row (all rows share the same range context)
  const first = srLevels[0]
  const rangeActive     = first.range_active ?? false
  const rangeHigh       = first.range_high ?? null
  const rangeLow        = first.range_low ?? null
  const rangeHighDistal = first.range_high_distal ?? null
  const rangeLowDistal  = first.range_low_distal ?? null
  const rangeWidthPct   = first.range_width_pct ?? null
  const rangeDays       = first.range_days ?? null
  const rangeScale      = first.range_scale ?? null

  // Re-classify by actual position relative to current price
  const classified = srLevels.map(l => ({
    ...l,
    level_type: (price !== null
      ? (l.level_price > price ? 'resistance' : 'support')
      : l.level_type) as 'support' | 'resistance',
  }))

  const resistances = classified
    .filter(l => l.level_type === 'resistance')
    .sort((a, b) => a.distance_pct - b.distance_pct)

  const supports = classified
    .filter(l => l.level_type === 'support')
    .sort((a, b) => a.distance_pct - b.distance_pct)

  const nearestR = resistances[0] ?? null
  const nearestS = supports[0] ?? null

  const narrative = buildNarrative(
    rangeActive,
    { range_high: rangeHigh, range_low: rangeLow, range_width_pct: rangeWidthPct, range_days: rangeDays, range_scale: rangeScale },
    nearestR, nearestS, price, assetName
  )

  return (
    <MetricCard className={className}>

      {/* ── Header ─────────────────────────────────────── */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2.5">
          <Activity className="w-4 h-4 text-slate-400" />
          <h3 className="text-sm font-semibold text-slate-200 uppercase tracking-wider">
            Soporte &amp; Resistencia
          </h3>
        </div>
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <button className="text-slate-500 hover:text-slate-300 transition-colors">
                <Info className="w-4 h-4" />
              </button>
            </TooltipTrigger>
            <TooltipContent side="top" className="max-w-xs">
              <p className="text-xs font-semibold mb-1">S&amp;R — Detección basada en rango activo</p>
              <p className="text-xs text-slate-400">El rango activo se detecta usando zonas Supply/Demand ya testeadas que delimitan el movimiento del precio. Los niveles S&amp;R dentro del rango son los accionables. Toques: 1-2 fresco, 3-4 moderado, 5-6 debilitado, 7+ excluido.</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>

      {/* ── Section A: Range State Banner ──────────────── */}
      {rangeActive && rangeHigh && rangeLow ? (
        <div className="mb-4 rounded-lg border border-blue-500/25 bg-blue-500/5 px-3 py-2.5">
          <div className="flex items-center justify-between mb-1.5">
            <div className="flex items-center gap-1.5">
              <ArrowRightLeft className="w-3.5 h-3.5 text-blue-400" />
              <span className="text-xs font-semibold text-blue-300 uppercase tracking-wide">
                Rango activo — {rangeScaleLabel(rangeScale)}
              </span>
            </div>
            <span className="text-[10px] text-slate-400">{rangeDays ?? '?'} días</span>
          </div>
          {/* Range bar: price position between low and high */}
          {price && (
            (() => {
              const clampedPrice = Math.max(rangeLow, Math.min(rangeHigh, price))
              const pct = ((clampedPrice - rangeLow) / (rangeHigh - rangeLow)) * 100
              return (
                <div className="mt-1.5">
                  <div className="relative h-4 rounded-full bg-slate-800/60 border border-slate-700/40 overflow-hidden">
                    <div className="absolute left-0 top-0 h-full w-5 bg-emerald-900/40 rounded-l-full" />
                    <div className="absolute right-0 top-0 h-full w-5 bg-red-900/40 rounded-r-full" />
                    <div
                      className="absolute top-0.5 bottom-0.5 w-1 rounded-full bg-white shadow-[0_0_4px_white]"
                      style={{ left: `calc(${pct}% - 2px)` }}
                    />
                  </div>
                  <div className="flex justify-between text-[10px] text-slate-500 mt-1">
                    <span className="text-emerald-400/80">{fmtPrice(rangeLow, assetName)}</span>
                    <span className="text-slate-500">{rangeWidthPct?.toFixed(1)}% ancho</span>
                    <span className="text-red-400/80">{fmtPrice(rangeHigh, assetName)}</span>
                  </div>
                </div>
              )
            })()
          )}
          {/* Distal levels (break invalidation) */}
          {(rangeHighDistal || rangeLowDistal) && (
            <div className="flex justify-between text-[10px] text-slate-600 mt-1 px-0.5">
              <span>Invalidación demanda: {rangeLowDistal ? fmtPrice(rangeLowDistal, assetName) : '—'}</span>
              <span>Invalidación supply: {rangeHighDistal ? fmtPrice(rangeHighDistal, assetName) : '—'}</span>
            </div>
          )}
        </div>
      ) : (
        <div className="mb-4 rounded-lg border border-amber-500/25 bg-amber-500/5 px-3 py-2.5">
          <div className="flex items-center gap-1.5">
            <Zap className="w-3.5 h-3.5 text-amber-400" />
            <span className="text-xs font-semibold text-amber-300 uppercase tracking-wide">
              S&amp;R no aplica — Asset en tendencia
            </span>
          </div>
          <p className="text-[10px] text-amber-500/70 mt-1">
            Sin rango activo detectado. La metodología S&amp;R requiere precio contenido entre zonas Supply/Demand. Los niveles abajo son estructurales históricos de referencia — usar con cautela.
          </p>
        </div>
      )}

      {/* ── Section B: Nearest S and R side by side ────── */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        <div className={cn(
          'rounded-lg border p-3',
          nearestR ? 'bg-red-950/25 border-red-700/40' : 'bg-slate-800/20 border-slate-700/30'
        )}>
          <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 mb-1.5">▲ Resistencia</p>
          {nearestR ? (
            <>
              <p className="text-xl font-bold font-mono text-red-200">{fmtPrice(nearestR.level_price, assetName)}</p>
              <div className="flex items-center justify-between mt-1.5 text-xs gap-1">
                <span className={distColor(nearestR.distance_pct)}>{nearestR.distance_pct.toFixed(2)}% arriba</span>
                <div className="flex items-center gap-1">
                  {nearestR.sd_confluence && <Zap className="w-3 h-3 text-amber-400" />}
                  <span className={cn('text-[10px] px-1 rounded', strengthStyle(nearestR.level_strength ?? 'fresh').color)}>
                    {strengthStyle(nearestR.level_strength ?? 'fresh').label}
                  </span>
                </div>
              </div>
            </>
          ) : (
            <p className="text-sm text-slate-500 italic">Sin datos</p>
          )}
        </div>

        <div className={cn(
          'rounded-lg border p-3',
          nearestS ? 'bg-emerald-950/25 border-emerald-700/40' : 'bg-slate-800/20 border-slate-700/30'
        )}>
          <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 mb-1.5">▼ Soporte</p>
          {nearestS ? (
            <>
              <p className="text-xl font-bold font-mono text-emerald-200">{fmtPrice(nearestS.level_price, assetName)}</p>
              <div className="flex items-center justify-between mt-1.5 text-xs gap-1">
                <span className={distColor(nearestS.distance_pct)}>{nearestS.distance_pct.toFixed(2)}% abajo</span>
                <div className="flex items-center gap-1">
                  {nearestS.sd_confluence && <Zap className="w-3 h-3 text-amber-400" />}
                  <span className={cn('text-[10px] px-1 rounded', strengthStyle(nearestS.level_strength ?? 'fresh').color)}>
                    {strengthStyle(nearestS.level_strength ?? 'fresh').label}
                  </span>
                </div>
              </div>
            </>
          ) : (
            <p className="text-sm text-slate-500 italic">Sin datos</p>
          )}
        </div>
      </div>

      {/* ── Section C: Levels list ────────────────────────── */}
      <div className="space-y-3 mb-4">
        {resistances.length > 0 && (
          <div>
            <p className="text-[10px] text-red-400/70 uppercase tracking-wide mb-1.5">
              Resistencias ({resistances.length})
            </p>
            <div className="space-y-1">
              {resistances.map((l, i) => (
                <LevelRow key={i} level={l} isNearest={i === 0} assetName={assetName} />
              ))}
            </div>
          </div>
        )}
        {supports.length > 0 && (
          <div>
            <p className="text-[10px] text-emerald-400/70 uppercase tracking-wide mb-1.5">
              Soportes ({supports.length})
            </p>
            <div className="space-y-1">
              {supports.map((l, i) => (
                <LevelRow key={i} level={l} isNearest={i === 0} assetName={assetName} />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* ── Section D: Narrative ──────────────────────────── */}
      <div className="border-t border-slate-700/30 pt-4">
        <p className="text-[10px] text-slate-500 uppercase tracking-wide mb-2">Análisis</p>
        <p className="text-xs text-slate-400 leading-relaxed">{narrative}</p>
      </div>

    </MetricCard>
  )
}
