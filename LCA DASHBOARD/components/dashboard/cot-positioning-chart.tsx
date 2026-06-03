'use client'

import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import type { COT, Signal } from '@/lib/db'

interface COTPositioningChartProps {
  cot: COT
  signals: Signal[]
  scoreCot: number
}

// Lollipop/dot chart row component
function LollipopRow({ name, value, maxAbs }: { name: string; value: number; maxAbs: number }) {
  const percentage = (value / maxAbs) * 50 // -50% to +50% range on chart
  const isPositive = value >= 0
  const dotColor = isPositive ? '#10b981' : '#ef4444'
  
  return (
    <div className="flex items-center gap-3 h-8">
      <span className="w-20 text-xs text-muted-foreground text-right shrink-0">{name}</span>
      <div className="flex-1 relative h-full flex items-center">
        {/* Center line */}
        <div className="absolute left-1/2 top-0 bottom-0 w-px bg-border" />
        
        {/* Stem line */}
        <div 
          className="absolute h-0.5 top-1/2 -translate-y-1/2"
          style={{
            left: isPositive ? '50%' : `${50 + percentage}%`,
            width: `${Math.abs(percentage)}%`,
            backgroundColor: dotColor,
          }}
        />
        
        {/* Dot */}
        <div 
          className="absolute w-3 h-3 rounded-full top-1/2 -translate-y-1/2 -translate-x-1/2"
          style={{
            left: `${50 + percentage}%`,
            backgroundColor: dotColor,
          }}
        />
      </div>
      <span className={cn(
        'w-16 text-xs font-mono text-right shrink-0',
        isPositive ? 'text-emerald-500' : 'text-red-500'
      )}>
        {value >= 0 ? '+' : ''}{value.toFixed(1)}%
      </span>
    </div>
  )
}

export function COTPositioningChart({ cot, signals, scoreCot }: COTPositioningChartProps) {
  const openInterest = Number(cot.open_interest) || 1
  const commercialNet = Number(cot.commercial_net)
  const levMoneyNet = Number(cot.lev_money_net)
  const retailNet = Number(cot.retail_net)
  
  // Normalize to percentage of open interest
  const commercialPct = (commercialNet / openInterest) * 100
  const levMoneyPct = (levMoneyNet / openInterest) * 100
  const retailPct = (retailNet / openInterest) * 100
  
  // Find max absolute value for scaling
  const maxAbs = Math.max(
    Math.abs(commercialPct), 
    Math.abs(levMoneyPct), 
    Math.abs(retailPct),
    30 // minimum scale of 30%
  )
  
  const oi1w = Number(cot.open_interest_change_1w)
  const oi4w = Number(cot.open_interest_change_4w)
  const oi13w = Number(cot.open_interest_change_13w)
  
  // Get COT edge signal if exists
  const cotEdge = signals.find(s => s.signal_type.startsWith('edge_cot'))
  
  // Generate interpretation
  const getInterpretation = () => {
    const absCommercial = Math.abs(commercialNet)
    const absLevMoney = Math.abs(levMoneyNet)
    const absRetail = Math.abs(retailNet)
    const maxPosition = Math.max(absCommercial, absLevMoney, absRetail)
    
    if (oi4w > 10 && maxPosition === absCommercial) {
      return 'OI expanding with smart money dominant — trend continuation signal'
    }
    if (oi4w < -10 && levMoneyNet > 0) {
      return 'OI contracting while speculators long — distribution risk'
    }
    if (cot.is_extreme && cot.extreme_type) {
      return `Extreme positioning detected: ${cot.extreme_type}`
    }
    return 'No significant positioning divergence detected'
  }

  return (
    <div className="space-y-4">
      {/* Lollipop chart */}
      <div className="space-y-1 py-2">
        {/* Scale labels */}
        <div className="flex items-center gap-3 mb-2">
          <span className="w-20 shrink-0" />
          <div className="flex-1 flex justify-between text-[10px] text-muted-foreground px-1">
            <span>-{maxAbs.toFixed(0)}%</span>
            <span>0</span>
            <span>+{maxAbs.toFixed(0)}%</span>
          </div>
          <span className="w-16 shrink-0" />
        </div>
        
        <LollipopRow name="Commercial" value={commercialPct} maxAbs={maxAbs} />
        <LollipopRow name="Lev Money" value={levMoneyPct} maxAbs={maxAbs} />
        <LollipopRow name="Retail" value={retailPct} maxAbs={maxAbs} />
      </div>
      
      {/* Open Interest */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">Open Interest</span>
          <span className="font-mono font-semibold">
            {(openInterest / 1000).toLocaleString(undefined, { maximumFractionDigits: 1 })}k
          </span>
        </div>
        
        <div className="flex items-center gap-2">
          <Badge variant="outline" className={cn(
            'font-mono text-xs',
            oi1w > 0 ? 'border-emerald-500/30 text-emerald-500' : 'border-red-500/30 text-red-500'
          )}>
            1W: {oi1w > 0 ? '+' : ''}{oi1w.toFixed(1)}%
          </Badge>
          <Badge variant="outline" className={cn(
            'font-mono text-xs',
            oi4w > 0 ? 'border-emerald-500/30 text-emerald-500' : 'border-red-500/30 text-red-500'
          )}>
            4W: {oi4w > 0 ? '+' : ''}{oi4w.toFixed(1)}%
          </Badge>
          <Badge variant="outline" className={cn(
            'font-mono text-xs',
            oi13w > 0 ? 'border-emerald-500/30 text-emerald-500' : 'border-red-500/30 text-red-500'
          )}>
            13W: {oi13w > 0 ? '+' : ''}{oi13w.toFixed(1)}%
          </Badge>
        </div>
      </div>
      
      {/* Interpretation */}
      <p className="text-xs text-muted-foreground">{getInterpretation()}</p>
      
      {/* Edge box */}
      {cot.is_extreme && cotEdge && (
        <div className={cn(
          'rounded-lg border p-3',
          cot.extreme_type === 'BULLISH' 
            ? 'bg-emerald-500/10 border-emerald-500/30' 
            : 'bg-red-500/10 border-red-500/30'
        )}>
          <div className="flex items-center justify-between">
            <span className={cn(
              'text-sm font-semibold',
              cot.extreme_type === 'BULLISH' ? 'text-emerald-500' : 'text-red-500'
            )}>
              COT Edge: {cot.extreme_type}
            </span>
            <Badge variant="secondary" className="font-mono">
              {Number(cotEdge.value).toFixed(0)}% WR
            </Badge>
          </div>
        </div>
      )}
      
      {/* Score bar */}
      <div className="pt-2 border-t border-border">
        <div className="flex items-center justify-between mb-1">
          <span className="text-xs text-muted-foreground">Score</span>
          <span className="text-sm font-mono font-semibold">{Number(scoreCot).toFixed(0)}</span>
        </div>
        <div className="h-1.5 bg-secondary rounded-full overflow-hidden">
          <div 
            className={cn(
              'h-full transition-all',
              Number(scoreCot) >= 70 ? 'bg-emerald-500' : 
              Number(scoreCot) >= 50 ? 'bg-yellow-500' : 
              Number(scoreCot) >= 30 ? 'bg-orange-500' : 'bg-zinc-500'
            )}
            style={{ width: `${Math.min(Math.max(Number(scoreCot), 0), 100)}%` }}
          />
        </div>
      </div>
    </div>
  )
}
