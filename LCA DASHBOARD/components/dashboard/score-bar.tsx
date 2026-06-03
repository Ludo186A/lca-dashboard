'use client'

import { cn } from '@/lib/utils'

interface ScoreBarProps {
  score: number
  label: string
  showValue?: boolean
  size?: 'sm' | 'md' | 'lg'
}

export function ScoreBar({ score, label, showValue = true, size = 'md' }: ScoreBarProps) {
  const numScore = Number(score) || 0
  
  const getScoreColor = () => {
    if (numScore >= 70) return 'bg-emerald-500'
    if (numScore >= 50) return 'bg-yellow-500'
    if (numScore >= 30) return 'bg-orange-500'
    return 'bg-zinc-500'
  }

  const heightClass = {
    sm: 'h-1',
    md: 'h-2',
    lg: 'h-3'
  }[size]

  return (
    <div className="w-full">
      <div className="flex items-center justify-between mb-1">
        <span className="text-xs text-muted-foreground">{label}</span>
        {showValue && (
          <span className="text-sm font-mono font-semibold">{numScore.toFixed(0)}</span>
        )}
      </div>
      <div className={cn('bg-secondary rounded-full overflow-hidden', heightClass)}>
        <div 
          className={cn('h-full transition-all duration-500', getScoreColor())}
          style={{ width: `${Math.min(Math.max(numScore, 0), 100)}%` }}
        />
      </div>
    </div>
  )
}
