'use client'

import { Filter } from 'lucide-react'
import { cn } from '@/lib/utils'

interface TradeFiltersProps {
  journalType: 'all' | 'trader' | 'agent'
  assetFilter: string
  playbookFilter: string
  outcomeFilter: string
  onJournalTypeChange: (type: 'all' | 'trader' | 'agent') => void
  onAssetFilterChange: (asset: string) => void
  onPlaybookFilterChange: (playbook: string) => void
  onOutcomeFilterChange: (outcome: string) => void
}

export function TradeFilters({
  journalType,
  assetFilter,
  playbookFilter,
  outcomeFilter,
  onJournalTypeChange,
  onAssetFilterChange,
  onPlaybookFilterChange,
  onOutcomeFilterChange,
}: TradeFiltersProps) {
  return (
    <div className="rounded-xl bg-card border border-border p-4">
      <div className="flex items-center gap-2 mb-4">
        <Filter className="w-4 h-4 text-muted-foreground" />
        <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Filters</h3>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Journal Type */}
        <div className="space-y-2">
          <label className="text-xs text-muted-foreground uppercase tracking-wider">Journal Type</label>
          <div className="flex gap-2">
            <button
              onClick={() => onJournalTypeChange('all')}
              className={cn(
                'flex-1 px-3 py-2 rounded-lg text-sm font-medium transition-all',
                journalType === 'all'
                  ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30'
                  : 'bg-muted text-muted-foreground border border-border hover:bg-accent'
              )}
            >
              All
            </button>
            <button
              onClick={() => onJournalTypeChange('trader')}
              className={cn(
                'flex-1 px-3 py-2 rounded-lg text-sm font-medium transition-all',
                journalType === 'trader'
                  ? 'bg-purple-500/20 text-purple-600 dark:text-purple-400 border border-purple-500/30'
                  : 'bg-muted text-muted-foreground border border-border hover:bg-accent'
              )}
            >
              Trader
            </button>
            <button
              onClick={() => onJournalTypeChange('agent')}
              className={cn(
                'flex-1 px-3 py-2 rounded-lg text-sm font-medium transition-all',
                journalType === 'agent'
                  ? 'bg-cyan-500/20 text-cyan-600 dark:text-cyan-400 border border-cyan-500/30'
                  : 'bg-muted text-muted-foreground border border-border hover:bg-accent'
              )}
            >
              Agent
            </button>
          </div>
        </div>

        {/* Asset Filter */}
        <div className="space-y-2">
          <label className="text-xs text-muted-foreground uppercase tracking-wider">Asset</label>
          <input
            type="text"
            placeholder="e.g. Gold, SP_Index"
            value={assetFilter}
            onChange={(e) => onAssetFilterChange(e.target.value)}
            className="w-full px-3 py-2 rounded-lg bg-input border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>

        {/* Playbook Filter */}
        <div className="space-y-2">
          <label className="text-xs text-muted-foreground uppercase tracking-wider">Playbook</label>
          <input
            type="text"
            placeholder="e.g. PB001"
            value={playbookFilter}
            onChange={(e) => onPlaybookFilterChange(e.target.value)}
            className="w-full px-3 py-2 rounded-lg bg-input border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>

        {/* Outcome Filter */}
        <div className="space-y-2">
          <label className="text-xs text-muted-foreground uppercase tracking-wider">Outcome</label>
          <select
            value={outcomeFilter}
            onChange={(e) => onOutcomeFilterChange(e.target.value)}
            className="w-full px-3 py-2 rounded-lg bg-input border border-border text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          >
            <option value="">All</option>
            <option value="win">Win</option>
            <option value="loss">Loss</option>
            <option value="breakeven">Breakeven</option>
            <option value="open">Open</option>
          </select>
        </div>
      </div>

      {/* Clear filters */}
      {(journalType !== 'all' || assetFilter || playbookFilter || outcomeFilter) && (
        <div className="mt-4 pt-4 border-t border-border">
          <button
            onClick={() => {
              onJournalTypeChange('all')
              onAssetFilterChange('')
              onPlaybookFilterChange('')
              onOutcomeFilterChange('')
            }}
            className="text-xs text-muted-foreground hover:text-primary transition-colors"
          >
            Clear all filters
          </button>
        </div>
      )}
    </div>
  )
}
