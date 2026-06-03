'use client'

import { cn } from '@/lib/utils'

interface COTGaugeProps {
  value: number
  label: string
  isExtreme?: boolean
  extremeType?: string | null
}

export function COTGauge({ value, label, isExtreme, extremeType }: COTGaugeProps) {
  const numValue = Number(value) || 0
  
  const getGaugeColor = () => {
    if (isExtreme) {
      if (extremeType === 'BULLISH') return 'bg-emerald-500'
      if (extremeType === 'BEARISH') return 'bg-red-500'
    }
    if (numValue >= 70) return 'bg-emerald-500'
    if (numValue >= 30) return 'bg-yellow-500'
    return 'bg-red-500'
  }

  return (
    <div className="flex flex-col items-center">
      <div className="relative w-24 h-12 overflow-hidden">
        {/* Semi-circle background */}
        <div className="absolute bottom-0 w-24 h-24 rounded-full bg-secondary" />
        {/* Value indicator */}
        <div 
          className="absolute bottom-0 left-1/2 w-1 h-10 origin-bottom transition-transform duration-500"
          style={{ 
            transform: `translateX(-50%) rotate(${(numValue / 100) * 180 - 90}deg)`,
          }}
        >
          <div className={cn('w-1 h-full rounded-full', getGaugeColor())} />
        </div>
        {/* Center dot */}
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-card border-2 border-border" />
      </div>
      <span className="mt-1 text-lg font-mono font-bold">{numValue.toFixed(0)}</span>
      <span className="text-xs text-muted-foreground">{label}</span>
      {isExtreme && extremeType && (
        <span className={cn(
          'text-xs font-medium mt-1 px-2 py-0.5 rounded',
          extremeType === 'BULLISH' ? 'bg-emerald-500/20 text-emerald-500' : 'bg-red-500/20 text-red-500'
        )}>
          {extremeType}
        </span>
      )}
    </div>
  )
}
