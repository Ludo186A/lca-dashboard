'use client'

import Link from 'next/link'
import { cn } from '@/lib/utils'
import { TrendingUp, TrendingDown, Calendar, Target, AlertCircle } from 'lucide-react'

interface MarketContext {
  score_at_entry?: number
  conviction?: string
  dominant_direction?: string
  score_breakdown?: {
    cot?: number
    valuation?: number
    trend?: number
    vp?: number
  }
  active_signals?: Array<{
    type: string
    value: string | number
  }>
  captured_at?: string
}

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
  exit_date?: string
  exit_price?: number
  exit_reason?: string
  outcome: 'win' | 'loss' | 'breakeven' | 'open'
  pnl_points?: number
  pnl_percent?: number
  pnl_usd?: number
  notes?: string
  market_context?: MarketContext
}

interface TradeCardProps {
  trade: Trade
}

export function TradeCard({ trade }: TradeCardProps) {
  const getOutcomeColor = () => {
    switch (trade.outcome) {
      case 'win':
        return 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20'
      case 'loss':
        return 'bg-red-500/10 text-red-500 border-red-500/20'
      case 'breakeven':
        return 'bg-amber-500/10 text-amber-500 border-amber-500/20'
      case 'open':
        return 'bg-blue-500/10 text-blue-500 border-blue-500/20'
    }
  }

  const getOutcomeText = () => {
    switch (trade.outcome) {
      case 'win':
        return 'WIN'
      case 'loss':
        return 'LOSS'
      case 'breakeven':
        return 'BE'
      case 'open':
        return 'OPEN'
    }
  }

  const getJournalBadge = () => {
    if (trade.journal_type === 'trader') {
      return { text: 'TRADER', style: 'bg-purple-500/20 text-purple-400 border-purple-500/30' }
    }
    return { text: 'AGENT', style: 'bg-cyan-500/20 text-cyan-400 border-cyan-500/30' }
  }

  const journalBadge = getJournalBadge()
  const rMultiple = trade.pnl_percent || 0
  const formattedDate = new Date(trade.entry_date).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  })

  // Extract market context tags
  const ctx = trade.market_context
  const hasCOT = ctx?.active_signals?.some(s => s.type?.includes('cot'))
  const hasVAL = ctx?.active_signals?.some(s => s.type?.includes('valuation'))
  const hasTREND = ctx?.active_signals?.some(s => s.type?.includes('trend'))
  const hasVP = ctx?.active_signals?.some(s => s.type?.includes('vp'))
  const hasSD = ctx?.active_signals?.some(s => s.type?.includes('sd'))

  return (
    <Link href={`/dashboard/journal/${trade.trade_id}`}>
      <div
        className={cn(
          'group relative flex items-center gap-4 px-5 py-4 rounded-lg',
          'bg-slate-900/30 border border-slate-800/30 backdrop-blur-sm',
          'hover:bg-slate-800/50 hover:border-slate-700/50 transition-all duration-200',
          'cursor-pointer'
        )}
      >
        {/* Left: Date + Asset */}
        <div className="flex-1 min-w-0 space-y-1">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 text-sm text-slate-400">
              <Calendar className="w-3.5 h-3.5" />
              <span className="font-mono">{formattedDate}</span>
            </div>
            <span className={cn('px-2 py-0.5 rounded border text-xs font-medium', journalBadge.style)}>
              {journalBadge.text}
            </span>
          </div>
          
          <div className="flex items-center gap-3">
            <span className="font-semibold text-foreground group-hover:text-emerald-400 transition-colors">
              {trade.asset_name.replace(/_/g, ' ')}
            </span>
            <span className="text-xs text-slate-500 capitalize">{trade.asset_class}</span>
            {trade.playbook_name && (
              <span className="px-2 py-0.5 rounded bg-slate-800/50 text-xs text-slate-400 font-mono">
                {trade.playbook_name}
              </span>
            )}
          </div>
          
          {/* Market Context Tags */}
          {ctx && (
            <div className="flex items-center gap-1.5 flex-wrap mt-1">
              {/* Score + Conviction */}
              {ctx.conviction && (
                <span className={cn(
                  'px-1.5 py-0.5 rounded text-[10px] font-medium border',
                  ctx.conviction === 'STRONG' 
                    ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                    : ctx.conviction === 'MODERATE'
                    ? 'bg-amber-500/20 text-amber-400 border-amber-500/30'
                    : 'bg-slate-500/20 text-slate-400 border-slate-500/30'
                )}>
                  {ctx.score_at_entry?.toFixed(0)} {ctx.conviction}
                </span>
              )}
              
              {/* Dominant Direction */}
              {ctx.dominant_direction && (
                <span className={cn(
                  'px-1.5 py-0.5 rounded text-[10px] font-medium border',
                  ctx.dominant_direction === 'BULL'
                    ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                    : ctx.dominant_direction === 'BEAR'
                    ? 'bg-red-500/20 text-red-400 border-red-500/30'
                    : 'bg-slate-500/20 text-slate-400 border-slate-500/30'
                )}>
                  {ctx.dominant_direction === 'BULL' ? '🟢' : ctx.dominant_direction === 'BEAR' ? '🔴' : '⚪'} {ctx.dominant_direction}
                </span>
              )}
              
              {/* Active Modules */}
              {hasCOT && <span className="px-1.5 py-0.5 rounded text-[10px] bg-blue-500/20 text-blue-400 border border-blue-500/30">COT</span>}
              {hasVAL && <span className="px-1.5 py-0.5 rounded text-[10px] bg-purple-500/20 text-purple-400 border border-purple-500/30">VAL</span>}
              {hasTREND && <span className="px-1.5 py-0.5 rounded text-[10px] bg-cyan-500/20 text-cyan-400 border border-cyan-500/30">TREND</span>}
              {hasVP && <span className="px-1.5 py-0.5 rounded text-[10px] bg-orange-500/20 text-orange-400 border border-orange-500/30">VP</span>}
              {hasSD && <span className="px-1.5 py-0.5 rounded text-[10px] bg-pink-500/20 text-pink-400 border border-pink-500/30">S&D</span>}
            </div>
          )}
        </div>

        {/* Middle: Direction + Entry/Exit */}
        <div className="flex items-center gap-4">
          {/* Direction */}
          <div className={cn(
            'flex items-center gap-1.5 px-3 py-1.5 rounded-lg border',
            trade.direction === 'LONG' 
              ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' 
              : 'bg-red-500/10 text-red-500 border-red-500/20'
          )}>
            {trade.direction === 'LONG' ? (
              <TrendingUp className="w-4 h-4" />
            ) : (
              <TrendingDown className="w-4 h-4" />
            )}
            <span className="text-sm font-bold">{trade.direction}</span>
          </div>

          {/* Entry/Exit prices */}
          <div className="hidden md:flex flex-col items-end text-xs">
            <div className="flex items-center gap-1.5 text-slate-400">
              <Target className="w-3 h-3" />
              <span className="font-mono">{trade.entry_price.toFixed(2)}</span>
            </div>
            {trade.exit_price && (
              <span className="font-mono text-slate-500">
                → {trade.exit_price.toFixed(2)}
              </span>
            )}
          </div>
        </div>

        {/* Right: P&L + Outcome */}
        <div className="flex items-center gap-4">
          {/* R Multiple */}
          {trade.outcome !== 'open' && (
            <div className="text-right">
              <div className={cn(
                'text-lg font-bold font-mono',
                rMultiple >= 0 ? 'text-emerald-500' : 'text-red-500'
              )}>
                {rMultiple >= 0 ? '+' : ''}{rMultiple.toFixed(2)}R
              </div>
              {trade.pnl_points !== undefined && (
                <div className="text-xs text-slate-500 font-mono">
                  {trade.pnl_points >= 0 ? '+' : ''}{trade.pnl_points.toFixed(2)} pts
                </div>
              )}
            </div>
          )}

          {/* Outcome badge */}
          <div className={cn(
            'px-3 py-1.5 rounded-lg border font-bold text-sm min-w-[60px] text-center',
            getOutcomeColor()
          )}>
            {getOutcomeText()}
          </div>

          {/* Score at entry */}
          {trade.score_at_entry && (
            <div className="hidden lg:block text-xs text-slate-500">
              <div className="font-mono">Score: {trade.score_at_entry.toFixed(0)}</div>
            </div>
          )}
        </div>
      </div>
    </Link>
  )
}
