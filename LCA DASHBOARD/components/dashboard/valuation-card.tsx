'use client'

import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import type { Valuation } from '@/lib/db'

interface ValuationCardProps {
  valuations: Valuation[]
  scoreValuation: number
}

export function ValuationCard({ valuations, scoreValuation }: ValuationCardProps) {
  if (!valuations || valuations.length === 0) {
    return <p className="text-sm text-muted-foreground">No valuation data</p>
  }

  // Group by timeframe
  const byTimeframe = valuations.reduce<Record<string, Valuation[]>>((acc, val) => {
    const tf = val.timeframe || '1d'
    if (!acc[tf]) acc[tf] = []
    acc[tf].push(val)
    return acc
  }, {})
  
  const timeframes = ['1d', '4h'].filter(tf => byTimeframe[tf]?.length > 0)
  
  const getZscoreColor = (zscore: number) => {
    const z = Number(zscore)
    if (z > 50) return 'text-red-500'
    if (z < -50) return 'text-emerald-500'
    return 'text-yellow-500'
  }
  
  const getExtremeStyle = (type: string | null) => {
    if (!type) return ''
    if (type === 'OVERVALUED') return 'border-red-500/30 text-red-500'
    return 'border-emerald-500/30 text-emerald-500'
  }
  
  // Check alignment - only based on "combined" benchmark
  const combined1d = byTimeframe['1d']?.find(v => v.benchmark === 'combined')
  const combined4h = byTimeframe['4h']?.find(v => v.benchmark === 'combined')
  
  const hasAlignment = combined1d && combined4h
  const sameDirection = hasAlignment && (
    (Number(combined1d.valuation_zscore) > 0 && Number(combined4h.valuation_zscore) > 0) ||
    (Number(combined1d.valuation_zscore) < 0 && Number(combined4h.valuation_zscore) < 0)
  )

  return (
    <div className="space-y-3">
      {timeframes.map(tf => (
        <div key={tf} className="space-y-1">
          <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
            {tf.toUpperCase()}
          </div>
          <div className="space-y-0.5 pl-2 border-l-2 border-border">
            {byTimeframe[tf].map((val, idx) => {
              const zscore = Number(val.valuation_zscore)
              return (
                <div key={idx} className="flex items-center justify-between py-1">
                  <span className="text-xs text-muted-foreground">{val.benchmark}</span>
                  <div className="flex items-center gap-2">
                    <span className={cn('font-mono text-sm font-semibold', getZscoreColor(zscore))}>
                      {zscore > 0 ? '+' : ''}{zscore.toFixed(1)}
                    </span>
                    {val.extreme_type && (
                      <Badge variant="outline" className={cn('text-[10px] px-1.5 py-0', getExtremeStyle(val.extreme_type))}>
                        {val.extreme_type}
                      </Badge>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      ))}
      
      {/* Alignment indicator */}
      {hasAlignment && (
        <Badge 
          variant="outline" 
          className={cn(
            'w-full justify-center py-1',
            sameDirection 
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-500' 
              : 'border-yellow-500/30 bg-yellow-500/10 text-yellow-500'
          )}
        >
          {sameDirection ? 'Alignment confirmed' : 'Timeframe divergence'}
        </Badge>
      )}
      
      {!sameDirection && hasAlignment && (
        <p className="text-xs text-muted-foreground">
          1D and 4H disagree — wait for 4H confirmation before entry
        </p>
      )}
      
      {/* Score bar */}
      <div className="pt-2 border-t border-border">
        <div className="flex items-center justify-between mb-1">
          <span className="text-xs text-muted-foreground">Score</span>
          <span className="text-sm font-mono font-semibold">{Number(scoreValuation).toFixed(0)}</span>
        </div>
        <div className="h-1.5 bg-secondary rounded-full overflow-hidden">
          <div 
            className={cn(
              'h-full transition-all',
              Number(scoreValuation) >= 70 ? 'bg-emerald-500' : 
              Number(scoreValuation) >= 50 ? 'bg-yellow-500' : 
              Number(scoreValuation) >= 30 ? 'bg-orange-500' : 'bg-zinc-500'
            )}
            style={{ width: `${Math.min(Math.max(Number(scoreValuation), 0), 100)}%` }}
          />
        </div>
      </div>
    </div>
  )
}
