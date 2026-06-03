'use client'

import { cn } from '@/lib/utils'
import type { Trend } from '@/lib/db'

interface TrendBadgesProps {
  trend: Trend[] | Trend
}

export function TrendBadges({ trend }: TrendBadgesProps) {
  // Handle both single trend object and array of trends
  const trends = Array.isArray(trend) ? trend : [trend]
  
  const getDirectionStyle = (direction: string) => {
    const dir = direction?.toUpperCase() || ''
    if (dir === 'BULLISH' || dir === 'UP' || dir === 'LONG' || dir === 'BULL') {
      return 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
    }
    if (dir === 'BEARISH' || dir === 'DOWN' || dir === 'SHORT' || dir === 'BEAR') {
      return 'bg-red-500/20 text-red-400 border-red-500/30'
    }
    return 'bg-slate-500/20 text-slate-400 border-slate-500/30'
  }

  const getDirectionLabel = (direction: string) => {
    const dir = direction?.toUpperCase() || ''
    if (dir === 'BULLISH' || dir === 'UP' || dir === 'LONG' || dir === 'BULL') return 'BULL'
    if (dir === 'BEARISH' || dir === 'DOWN' || dir === 'SHORT' || dir === 'BEAR') return 'BEAR'
    return 'NEUTRAL'
  }

  if (trends.length === 0) {
    return <p className="text-sm text-slate-500">No trend data available</p>
  }

  // If it's the old format with signal_5d, signal_10d, etc.
  const firstTrend = trends[0] as unknown as Record<string, unknown>
  if ('signal_5d' in firstTrend) {
    const signals = [
      { label: '5D', value: firstTrend.signal_5d as number },
      { label: '10D', value: firstTrend.signal_10d as number },
      { label: '20D', value: firstTrend.signal_20d as number },
      { label: '50D', value: firstTrend.signal_50d as number },
    ]

    return (
      <div className="grid grid-cols-2 gap-3">
        {signals.map((signal) => (
          <div 
            key={signal.label}
            className={cn(
              'flex items-center justify-between px-3 py-2 rounded-lg border',
              signal.value === 1 ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' :
              signal.value === -1 ? 'bg-red-500/20 text-red-400 border-red-500/30' :
              'bg-slate-500/20 text-slate-400 border-slate-500/30'
            )}
          >
            <span className="text-xs font-medium opacity-70">{signal.label}</span>
            <span className="font-semibold">
              {signal.value === 1 ? 'LONG' : signal.value === -1 ? 'SHORT' : '—'}
            </span>
          </div>
        ))}
      </div>
    )
  }

  // New format with timeframe and trend_direction
  return (
    <div className="grid grid-cols-2 gap-3">
      {trends.map((t, i) => (
        <div 
          key={t.id || i}
          className={cn(
            'flex items-center justify-between px-3 py-2 rounded-lg border',
            getDirectionStyle(t.trend_direction)
          )}
        >
          <span className="text-xs font-medium opacity-70">{t.timeframe || 'N/A'}</span>
          <span className="font-semibold">{getDirectionLabel(t.trend_direction)}</span>
        </div>
      ))}
    </div>
  )
}
