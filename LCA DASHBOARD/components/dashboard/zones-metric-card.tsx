'use client'

import { cn } from '@/lib/utils'
import { ArrowDown, ArrowUp, Info, TrendingUp, TrendingDown, Clock } from 'lucide-react'
import type { SupplyDemandZone, SdStatistics } from '@/lib/db'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { fmtPrice, daysAgo } from '@/lib/utils/formatters'

interface ZonesMetricCardProps {
  zones: SupplyDemandZone[]            // raw zones (unused for filtering)
  nearestSupply?: SupplyDemandZone | null
  nearestDemand?: SupplyDemandZone | null
  validSupplyZones?: SupplyDemandZone[]
  validDemandZones?: SupplyDemandZone[]
  sdStatistics?: SdStatistics | null
  currentPrice?: number | null
  zoneWinRates?: Record<string, number>
  assetName: string  // NEW: required for intelligent formatting
  className?: string
}

function EdgeBadge({ rate, n }: { rate: number; n: number }) {
  const pct = Math.round(rate * 100)
  const color = pct >= 75 ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30'
    : pct >= 60 ? 'text-amber-400 bg-amber-500/10 border-amber-500/30'
    : 'text-slate-400 bg-slate-700/30 border-slate-600/30'
  return (
    <span className={cn('text-xs font-mono font-semibold px-1.5 py-0.5 rounded border', color)}>
      {pct}% <span className="font-normal opacity-70">n={n}</span>
    </span>
  )
}

function GradeBadge({ grade, score }: { grade?: string | null; score?: number | null }) {
  if (!grade) return null
  const color = grade === 'A++' ? 'text-purple-400 bg-purple-500/10 border-purple-500/30'
    : grade === 'A' ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30'
    : grade === 'B+' ? 'text-cyan-400 bg-cyan-500/10 border-cyan-500/30'
    : grade === 'B' ? 'text-blue-400 bg-blue-500/10 border-blue-500/30'
    : 'text-slate-400 bg-slate-700/30 border-slate-600/30'
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <span className={cn('text-[10px] font-bold px-1 py-0.5 rounded border whitespace-nowrap', color)}>
            {grade}
          </span>
        </TooltipTrigger>
        <TooltipContent side="top" className="max-w-xs">
          <p className="text-xs">Order Flow Score: {score != null ? Number(score).toFixed(1) : 'N/A'}/100</p>
          <p className="text-[10px] text-slate-400 mt-1">
            A++=Premium (≥86) · A=Strong (≥72) · B+=Good (≥60) · B=Ok (≥48) · C=Weak
          </p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}

export function ZonesMetricCard({ nearestSupply = null, nearestDemand = null, validSupplyZones = [], validDemandZones = [], sdStatistics, currentPrice, zoneWinRates = {}, assetName, className }: ZonesMetricCardProps) {

  // All zone data comes pre-computed from the backend — zero filtering here
  const supplyZones = validSupplyZones.slice(0, 3)
  const demandZones = validDemandZones.slice(0, 3)

  // Distance to nearest edge of a zone (0 if price is inside the zone)
  const distToZone = (z: SupplyDemandZone, price: number): number => {
    const lo = Math.min(Number(z.proximal_price), Number(z.distal_price))
    const hi = Math.max(Number(z.proximal_price), Number(z.distal_price))
    if (price < lo) return lo - price
    if (price > hi) return price - hi
    return 0
  }

  // Nearest zone: whichever of supply/demand has the smallest distance to nearest edge
  let nearestZone: SupplyDemandZone | null = null
  if (currentPrice && currentPrice > 0) {
    const distS = nearestSupply ? distToZone(nearestSupply, currentPrice) : Infinity
    const distD = nearestDemand ? distToZone(nearestDemand, currentPrice) : Infinity
    nearestZone = distS <= distD ? (nearestSupply ?? nearestDemand) : (nearestDemand ?? nearestSupply)
  } else {
    nearestZone = nearestSupply ?? nearestDemand
  }

  const isNearDemand = nearestZone?.direction === 'demand'
  const nearestDistPct = (nearestZone && currentPrice && currentPrice > 0)
    ? distToZone(nearestZone, currentPrice) / currentPrice * 100
    : null

  // Edge summary from statistics JSON (the real historical edge, always available)
  const dbrStats = sdStatistics?.DBR
  const rbdStats = sdStatistics?.RBD

  // Build narrative — explains what is happening, not just the numbers
  const buildNarrative = (): string => {
    const parts: string[] = []

    if (!nearestZone) {
      parts.push('No active zones for this asset.')
      return parts.join(' ')
    }

    const stats = isNearDemand ? dbrStats : rbdStats
    const patternLabel = nearestZone.zone_type === 'DBR'
      ? 'Drop-Base-Rally (DBR): price dropped, consolidated in a base, then rallied strongly'
      : nearestZone.zone_type === 'RBD'
      ? 'Rally-Base-Drop (RBD): price rallied strongly, consolidated in a base, then dropped'
      : 'accumulation / lateral consolidation zone'

    // What is this zone
    parts.push(`${isNearDemand ? 'Demand' : 'Supply'} zone formed ${daysAgo(nearestZone.formed_date)} days ago (${patternLabel}).`)

    // Where price is relative to zone
    if (nearestDistPct != null) {
      if (nearestDistPct < 0.5) {
        parts.push(`Price is at the zone edge (${nearestDistPct.toFixed(1)}% away) — zone active now.`)
      } else if (nearestDistPct < 2) {
        parts.push(`Price is approaching the zone (${nearestDistPct.toFixed(1)}% away) — monitor closely.`)
      } else if (nearestDistPct < 5) {
        parts.push(`Price is ${nearestDistPct.toFixed(1)}% from the zone — no urgency but keep on radar.`)
      } else {
        parts.push(`Price is far from the zone (${nearestDistPct.toFixed(1)}%) — not actionable short term.`)
      }
    }

    // What the edge means
    if (stats && stats.touched >= 5) {
      const pct = Math.round(stats.favorable_rate * 100)
      const avgRx = stats.avg_reaction_5d
      const avgDays = stats.avg_days_to_touch != null ? Math.round(stats.avg_days_to_touch) : null
      const edgeQuality = pct >= 75 ? 'strong statistical edge' : pct >= 60 ? 'moderate edge' : 'weak edge'

      parts.push(
        `Historically, ${pct}% of the ${stats.touched} times price touched a ${nearestZone.zone_type} zone on this asset, the reaction was favorable` +
        (avgRx != null ? ` (avg 5d return: ${avgRx > 0 ? '+' : ''}${(avgRx * 100).toFixed(1)}%)` : '') +
        `. ${edgeQuality.charAt(0).toUpperCase() + edgeQuality.slice(1)}.` +
        (avgDays != null ? ` First touch occurs on average ${avgDays} days after formation.` : '')
      )
    }

    // Actionable guidance
    if (stats && stats.favorable_rate >= 0.65 && nearestDistPct != null && nearestDistPct < 5) {
      parts.push(
        isNearDemand
          ? `Look for bullish confirmation (rejection candle, close above proximal) before long entry. Reference stop below distal (${fmtPrice(nearestZone.distal_price, assetName)}).`
          : `Look for bearish confirmation (rejection candle, close below proximal) before short entry. Reference stop above distal (${fmtPrice(nearestZone.distal_price, assetName)}).`
      )
    }

    return parts.join(' ')
  }

  const hasEdge = (dbrStats && dbrStats.favorable_rate >= 0.6 && dbrStats.touched >= 5) ||
    (rbdStats && rbdStats.favorable_rate >= 0.6 && rbdStats.touched >= 5)

  const hasZones = nearestSupply !== null || nearestDemand !== null

  return (
    <div className={cn(
      'rounded-xl bg-slate-900/50 backdrop-blur-md border border-slate-800/50',
      'shadow-lg shadow-slate-950/50 p-6 transition-all duration-200',
      'hover:bg-slate-800/50 hover:border-slate-700/50 hover:translate-y-[-2px]',
      className
    )}>
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-400">
            Supply & Demand
          </h3>
          {hasEdge && (
            <span className="text-xs font-semibold px-1.5 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/30 text-emerald-400">
              EDGE
            </span>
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
              <p className="text-sm">Institutional DBR (Drop-Base-Rally) and RBD (Rally-Base-Drop) zones detected on 10 years of historical data.</p>
              <p className="text-xs text-slate-400 mt-2">
                <strong>Order Flow Score:</strong> Volume/ATR-based grading system measuring institutional participation. 
                A++ (≥86) = Premium zones with high volume concentration.
              </p>
              <p className="text-xs text-slate-400 mt-1">
                The edge shows what % of zones generated a favorable reaction when first touched.
              </p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>

      {/* ── SECTION A: Nearest Supply + Nearest Demand — side by side ── */}
      {(nearestSupply || nearestDemand) ? (
        <div className="grid grid-cols-2 gap-3 mb-4">
          {(['supply', 'demand'] as const).map(side => {
            const z = side === 'supply' ? nearestSupply : nearestDemand
            if (!z) return (
              <div key={side} className="rounded-lg border border-slate-800/40 bg-slate-800/20 p-3 flex items-center justify-center">
                <span className="text-xs text-slate-600">No {side} zone</span>
              </div>
            )
            const isDemand = side === 'demand'
            const lo = Math.min(Number(z.proximal_price), Number(z.distal_price))
            const hi = Math.max(Number(z.proximal_price), Number(z.distal_price))
            const entryPrice = isDemand ? lo : hi   // demand: bottom of zone; supply: top of zone
            const stopPrice  = isDemand ? hi : lo   // demand: top edge; supply: bottom edge
            const distPct = currentPrice && currentPrice > 0 ? distToZone(z, currentPrice) / currentPrice * 100 : null
            const isNearest = nearestZone?.formed_date === z.formed_date
            return (
              <div key={side} className={cn(
                'rounded-lg border p-3',
                isDemand ? 'bg-emerald-500/5 border-emerald-500/30' : 'bg-red-500/5 border-red-500/30'
              )}>
                {/* Label */}
                <div className="flex items-center justify-between mb-2 min-w-0">
                  <span className={cn('text-xs font-bold tracking-wider truncate', isDemand ? 'text-emerald-400' : 'text-red-400')}>
                    {isDemand ? '▲ DEMAND' : '▼ SUPPLY'}
                    {isNearest && <span className="ml-1 text-amber-400">★</span>}
                  </span>
                  <span className="text-[10px] text-slate-500 flex items-center gap-0.5 whitespace-nowrap">
                    <Clock className="w-3 h-3" />{new Date(z.formed_date).toISOString().slice(0,10)}
                  </span>
                </div>
                {/* Entry price */}
                <p className={cn('text-lg font-bold font-mono mb-1 truncate', isDemand ? 'text-emerald-400' : 'text-red-400')}>
                  {fmtPrice(entryPrice, assetName)}
                </p>
                {/* Stop */}
                <p className="text-[10px] font-mono text-slate-500 mb-2 truncate">stop {fmtPrice(stopPrice, assetName)}</p>
                {/* Distance badge + Grade */}
                <div className="flex items-center gap-1 flex-wrap min-w-0">
                  {distPct != null && (
                    <span className={cn(
                      'text-[10px] font-mono px-1 py-0.5 rounded border whitespace-nowrap',
                      distPct < 0.1 ? 'text-amber-400 bg-amber-500/10 border-amber-500/30'
                        : distPct < 1 ? 'text-amber-400 bg-amber-500/10 border-amber-500/30'
                        : distPct < 3 ? 'text-slate-300 bg-slate-700/30 border-slate-600/30'
                        : 'text-slate-500 bg-slate-800/30 border-slate-700/20'
                    )}>
                      {distPct < 0.1 ? 'in' : `${distPct.toFixed(1)}%`}
                    </span>
                  )}
                  <GradeBadge grade={z.grade} score={z.score} />
                  <span className="text-[10px] text-slate-600 font-mono whitespace-nowrap">{z.zone_type}</span>
                  {z.touch_count > 0 && (
                    <span className="text-[10px] text-slate-600 font-mono whitespace-nowrap">{z.touch_count}t</span>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        <p className="text-sm text-slate-500 text-center py-4 mb-4">No active zones</p>
      )}

      {/* ── SECTION B: Other active zones grid ── */}
      {hasZones && (
        <div className="grid grid-cols-2 gap-4 mb-4">
          <div>
            <span className="text-xs text-emerald-400 font-semibold block mb-2">
              DEMAND ({validDemandZones.length})
            </span>
            {demandZones.length > 0 ? demandZones.map((z, i) => {
              const lo = Math.min(Number(z.proximal_price), Number(z.distal_price))
              return (
              <div key={i} className="flex justify-between items-center py-1.5 border-b border-slate-800/50 last:border-0 gap-2 min-w-0">
                <div className="flex items-center gap-1 min-w-0 flex-1">
                  <GradeBadge grade={z.grade} score={z.score} />
                  <span className="text-[10px] text-slate-500 whitespace-nowrap">{z.zone_type}</span>
                  <span className="text-[10px] text-slate-600 whitespace-nowrap">{daysAgo(z.formed_date)}d</span>
                  {z.reaction_5d != null && (
                    <span className={cn(
                      'text-[10px] font-mono whitespace-nowrap',
                      z.reaction_5d > 0 ? 'text-emerald-400/70' : 'text-red-400/70'
                    )}>
                      {z.reaction_5d > 0 ? '+' : ''}{(z.reaction_5d * 100).toFixed(1)}%
                    </span>
                  )}
                </div>
                <span className="font-mono text-[10px] text-emerald-400 whitespace-nowrap">{fmtPrice(lo, assetName)}</span>
              </div>
            )}) : <span className="text-xs text-slate-600">—</span>}
          </div>
          <div>
            <span className="text-xs text-red-400 font-semibold block mb-2">
              SUPPLY ({validSupplyZones.length})
            </span>
            {supplyZones.length > 0 ? supplyZones.map((z, i) => {
              const hi = Math.max(Number(z.proximal_price), Number(z.distal_price))
              return (
              <div key={i} className="flex justify-between items-center py-1.5 border-b border-slate-800/50 last:border-0 gap-2 min-w-0">
                <div className="flex items-center gap-1 min-w-0 flex-1">
                  <GradeBadge grade={z.grade} score={z.score} />
                  <span className="text-[10px] text-slate-500 whitespace-nowrap">{z.zone_type}</span>
                  <span className="text-[10px] text-slate-600 whitespace-nowrap">{daysAgo(z.formed_date)}d</span>
                  {z.reaction_5d != null && (
                    <span className={cn(
                      'text-[10px] font-mono whitespace-nowrap',
                      z.reaction_5d < 0 ? 'text-emerald-400/70' : 'text-red-400/70'
                    )}>
                      {z.reaction_5d > 0 ? '+' : ''}{(z.reaction_5d * 100).toFixed(1)}%
                    </span>
                  )}
                </div>
                <span className="font-mono text-[10px] text-red-400 whitespace-nowrap">{fmtPrice(hi, assetName)}</span>
              </div>
            )}) : <span className="text-xs text-slate-600">—</span>}
          </div>
        </div>
      )}

      {/* ── SECTION C: Historical edge summary (collapsed, footnote style) ── */}
      {(dbrStats || rbdStats) && (
        <div className="flex flex-wrap gap-x-4 gap-y-1 mb-3 pt-3 border-t border-slate-800/50">
          {dbrStats && dbrStats.touched >= 5 && (
            <span className="text-xs text-slate-500">
              <span className="text-emerald-400 font-semibold">DBR</span>
              {' '}WR {Math.round(dbrStats.favorable_rate * 100)}%
              {dbrStats.avg_reaction_5d != null ? ` · avg5d +${(dbrStats.avg_reaction_5d * 100).toFixed(1)}%` : ''}
              {` · ${dbrStats.touched} touches`}
            </span>
          )}
          {rbdStats && rbdStats.touched >= 5 && (
            <span className="text-xs text-slate-500">
              <span className="text-red-400 font-semibold">RBD</span>
              {' '}WR {Math.round(rbdStats.favorable_rate * 100)}%
              {rbdStats.avg_reaction_5d != null ? ` · avg5d ${(rbdStats.avg_reaction_5d * 100).toFixed(1)}%` : ''}
              {` · ${rbdStats.touched} touches`}
            </span>
          )}
        </div>
      )}

      {/* ── SECTION D: Narrative ── */}
      <p className="text-xs text-slate-500 leading-relaxed">
        {buildNarrative()}
      </p>
    </div>
  )
}
