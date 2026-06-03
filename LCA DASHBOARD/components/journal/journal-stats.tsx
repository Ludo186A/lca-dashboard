'use client'

import useSWR from 'swr'
import { TrendingUp, TrendingDown, Target, Award } from 'lucide-react'
import { cn } from '@/lib/utils'

interface StatsData {
  summary: {
    total_trades: number
    win_rate: number
    avg_r: number
    best_trade_r: number
    worst_trade_r: number
    total_pnl_usd: number
  }
}

const fetcher = (url: string) => fetch(url).then(res => res.json())

interface JournalStatsProps {
  journalType: 'all' | 'trader' | 'agent'
}

export function JournalStats({ journalType }: JournalStatsProps) {
  const params = new URLSearchParams()
  if (journalType !== 'all') params.set('journal_type', journalType)

  const { data, error, isLoading } = useSWR<StatsData>(
    `/api/journal/stats?${params.toString()}`,
    fetcher,
    { refreshInterval: 60000 }
  )

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-24 bg-slate-900/50 rounded-xl animate-pulse" />
        ))}
      </div>
    )
  }

  if (error || !data) {
    return null
  }

  const summary = data?.summary ?? { win_rate: 0, avg_r: 0, total_trades: 0, best_trade_r: 0, worst_trade_r: 0 }
  const winRate = summary.win_rate || 0
  const avgR = summary.avg_r || 0

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      {/* Total Trades */}
      <div className="rounded-xl bg-card border border-border p-4">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs text-muted-foreground uppercase tracking-wider">Total Trades</span>
          <Target className="w-4 h-4 text-muted-foreground" />
        </div>
        <div className="text-2xl font-bold text-foreground">{summary.total_trades}</div>
      </div>

      {/* Win Rate */}
      <div className="rounded-xl bg-card border border-border p-4">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs text-muted-foreground uppercase tracking-wider">Win Rate</span>
          <Award className="w-4 h-4 text-muted-foreground" />
        </div>
        <div className={cn(
          'text-2xl font-bold',
          winRate >= 50 ? 'text-emerald-600 dark:text-emerald-500' : 'text-amber-600 dark:text-amber-500'
        )}>
          {winRate.toFixed(0)}%
        </div>
      </div>

      {/* Avg R */}
      <div className="rounded-xl bg-card border border-border p-4">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs text-muted-foreground uppercase tracking-wider">Avg R</span>
          <TrendingUp className="w-4 h-4 text-muted-foreground" />
        </div>
        <div className={cn(
          'text-2xl font-bold font-mono',
          avgR >= 0 ? 'text-emerald-600 dark:text-emerald-500' : 'text-red-600 dark:text-red-500'
        )}>
          {avgR >= 0 ? '+' : ''}{avgR.toFixed(2)}R
        </div>
      </div>

      {/* Best Trade */}
      <div className="rounded-xl bg-card border border-border p-4">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs text-muted-foreground uppercase tracking-wider">Best / Worst</span>
          <TrendingDown className="w-4 h-4 text-muted-foreground" />
        </div>
        <div className="flex items-baseline gap-2">
          <span className="text-lg font-bold font-mono text-emerald-600 dark:text-emerald-500">
            +{(summary.best_trade_r || 0).toFixed(1)}R
          </span>
          <span className="text-sm font-mono text-muted-foreground">/</span>
          <span className="text-lg font-bold font-mono text-red-600 dark:text-red-500">
            {(summary.worst_trade_r || 0).toFixed(1)}R
          </span>
        </div>
      </div>
    </div>
  )
}
