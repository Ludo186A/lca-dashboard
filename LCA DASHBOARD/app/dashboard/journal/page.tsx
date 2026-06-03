'use client'

import { useState } from 'react'
import useSWR from 'swr'
import { TradeCard } from '@/components/journal/trade-card'
import { TradeFilters } from '@/components/journal/trade-filters'
import { JournalStats } from '@/components/journal/journal-stats'
import { NewTradeButton } from '@/components/journal/new-trade-dialog'
import { Clock, TrendingUp, TrendingDown } from 'lucide-react'

interface Trade {
  trade_id: number
  journal_type: 'trader' | 'agent'
  entry_date: string
  entry_time?: string
  asset_name: string
  asset_class: string
  playbook_name?: string
  direction: 'LONG' | 'SHORT'
  score_at_entry?: number
  entry_price: number
  stop_price: number
  target_price?: number
  position_size?: number
  exit_date?: string
  exit_time?: string
  exit_price?: number
  exit_reason?: string
  outcome: 'win' | 'loss' | 'breakeven' | 'open'
  pnl_points?: number
  pnl_percent?: number
  pnl_usd?: number
  chart_snapshot_path?: string
  notes?: string
  created_at: string
  updated_at: string
}

interface TradesData {
  trades: Trade[]
  count: number
  filters: {
    journalType: string
    assetName?: string
    playbook?: string
    outcome?: string
    fromDate?: string
    toDate?: string
  }
}

const fetcher = (url: string) => fetch(url).then(res => res.json())

export default function JournalPage() {
  const [journalType, setJournalType] = useState<'all' | 'trader' | 'agent'>('all')
  const [assetFilter, setAssetFilter] = useState<string>('')
  const [playbookFilter, setPlaybookFilter] = useState<string>('')
  const [outcomeFilter, setOutcomeFilter] = useState<string>('')

  // Build query params
  const params = new URLSearchParams()
  if (journalType !== 'all') params.set('journal_type', journalType)
  if (assetFilter) params.set('asset', assetFilter)
  if (playbookFilter) params.set('playbook', playbookFilter)
  if (outcomeFilter) params.set('outcome', outcomeFilter)

  const { data, error, isLoading } = useSWR<TradesData>(
    `/api/journal/trades?${params.toString()}`,
    fetcher,
    { refreshInterval: 60000 }
  )

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background px-6 py-8">
        <div className="max-w-6xl mx-auto space-y-6">
          <div className="animate-pulse space-y-4">
            <div className="h-24 bg-slate-900/50 rounded-xl" />
            <div className="h-20 bg-slate-900/50 rounded-xl" />
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-32 bg-slate-900/30 rounded-lg" />
            ))}
          </div>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-background px-6 py-8">
        <div className="max-w-6xl mx-auto">
          <div className="rounded-xl bg-red-500/10 border border-red-500/30 p-6 text-red-400">
            Failed to load trades. Please try again later.
          </div>
        </div>
      </div>
    )
  }

  const trades = data?.trades || []

  return (
    <div className="min-h-screen bg-background px-6 py-8">
      <div className="max-w-6xl mx-auto space-y-6">
        
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Trade Journal</h1>
            <p className="text-sm text-muted-foreground">Track and analyze your trades</p>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Clock className="w-3 h-3" />
              {new Date().toLocaleTimeString()}
            </div>
            <NewTradeButton />
          </div>
        </div>

        {/* Stats Summary */}
        <JournalStats journalType={journalType} />

        {/* Filters */}
        <TradeFilters
          journalType={journalType}
          assetFilter={assetFilter}
          playbookFilter={playbookFilter}
          outcomeFilter={outcomeFilter}
          onJournalTypeChange={setJournalType}
          onAssetFilterChange={setAssetFilter}
          onPlaybookFilterChange={setPlaybookFilter}
          onOutcomeFilterChange={setOutcomeFilter}
        />

        {/* Trades count */}
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
            Trades ({trades.length})
          </h2>
        </div>

        {/* Trades List */}
        {trades.length === 0 ? (
          <div className="rounded-xl bg-card border border-border p-12 text-center">
            <p className="text-muted-foreground">No trades found. Start logging your trades!</p>
          </div>
        ) : (
          <div className="space-y-3">
            {trades.map((trade) => (
              <TradeCard key={trade.trade_id} trade={trade} />
            ))}
          </div>
        )}

      </div>
    </div>
  )
}
