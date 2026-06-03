'use client'

import { SeasonalityChart } from './seasonality-chart'
import { cn } from '@/lib/utils'
import type { Seasonality, Signal } from '@/lib/db'

interface SeasonalityCardProps {
  seasonality: Seasonality[]
  signals: Signal[]
  scoreSeasonality: number
}

export function SeasonalityCard({ seasonality, signals, scoreSeasonality }: SeasonalityCardProps) {
  if (!seasonality || seasonality.length === 0) {
    return <p className="text-sm text-muted-foreground">No seasonality data</p>
  }

  // Get seasonality edge signal if exists
  const seasonalityEdge = signals.find(s => s.signal_type.startsWith('edge_seasonality'))
  
  return (
    <div className="space-y-3">
      <SeasonalityChart data={seasonality} />
      
      {/* Edge signal text */}
      <div className={cn(
        'text-xs p-2 rounded',
        seasonalityEdge 
          ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/30' 
          : 'text-muted-foreground'
      )}>
        {seasonalityEdge 
          ? seasonalityEdge.notes 
          : 'No significant seasonal pattern this month'
        }
      </div>
      
      {/* Score bar */}
      <div className="pt-2 border-t border-border">
        <div className="flex items-center justify-between mb-1">
          <span className="text-xs text-muted-foreground">Score</span>
          <span className="text-sm font-mono font-semibold">{Number(scoreSeasonality).toFixed(0)}</span>
        </div>
        <div className="h-1.5 bg-secondary rounded-full overflow-hidden">
          <div 
            className={cn(
              'h-full transition-all',
              Number(scoreSeasonality) >= 70 ? 'bg-emerald-500' : 
              Number(scoreSeasonality) >= 50 ? 'bg-yellow-500' : 
              Number(scoreSeasonality) >= 30 ? 'bg-orange-500' : 'bg-zinc-500'
            )}
            style={{ width: `${Math.min(Math.max(Number(scoreSeasonality), 0), 100)}%` }}
          />
        </div>
      </div>
    </div>
  )
}
