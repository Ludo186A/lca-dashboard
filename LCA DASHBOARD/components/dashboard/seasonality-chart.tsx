'use client'

import { cn } from '@/lib/utils'
import type { Seasonality } from '@/lib/db'

interface SeasonalityChartProps {
  data: Seasonality[]
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export function SeasonalityChart({ data }: SeasonalityChartProps) {
  // Filter to only 15-year window to avoid duplicate keys
  const filtered = data.filter(d => d.window_years === 15)
  const maxFrequency = Math.max(...filtered.map(d => Number(d.up_frequency_pct)), 70)
  
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-end gap-1 h-32">
        {MONTHS.map((month, index) => {
          const monthData = filtered.find(d => d.month === index + 1)
          const frequency = Number(monthData?.up_frequency_pct) || 50
          const isCurrent = monthData?.is_current_month
          const height = (frequency / maxFrequency) * 100
          const isPositive = frequency >= 50

          return (
            <div key={month} className="flex-1 flex flex-col items-center gap-1">
              <div className="w-full h-24 flex items-end">
                <div 
                  className={cn(
                    'w-full rounded-t transition-all',
                    isCurrent ? 'ring-2 ring-primary ring-offset-1 ring-offset-card' : '',
                    isPositive ? 'bg-emerald-500' : 'bg-red-500'
                  )}
                  style={{ height: `${height}%` }}
                  title={`${month}: ${frequency.toFixed(1)}% up, avg return: ${monthData?.avg_return ? Number(monthData.avg_return).toFixed(2) : 'N/A'}%`}
                />
              </div>
              <span className={cn(
                'text-xs',
                isCurrent ? 'text-primary font-semibold' : 'text-muted-foreground'
              )}>
                {month}
              </span>
            </div>
          )
        })}
      </div>
      <div className="flex justify-center gap-4 text-xs text-muted-foreground">
        <span className="flex items-center gap-1">
          <div className="w-3 h-3 rounded bg-emerald-500" />
          {'>'}50% up
        </span>
        <span className="flex items-center gap-1">
          <div className="w-3 h-3 rounded bg-red-500" />
          {'<'}50% up
        </span>
      </div>
    </div>
  )
}
