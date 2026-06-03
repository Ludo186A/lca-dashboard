'use client'

import { use, useState, useCallback } from 'react'
import useSWR from 'swr'
import Link from 'next/link'
import { ArrowLeft, Calendar, TrendingUp, TrendingDown, CheckCircle, XCircle } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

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
  asset_id: number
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
  conditions_snapshot?: any
  market_context?: MarketContext
  notes?: string
  created_at: string
  updated_at: string
}

interface TradeDetailData {
  trade: Trade
}

const fetcher = (url: string) => fetch(url).then(res => res.json())

export default function TradeDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  
  const { data, error, isLoading, mutate } = useSWR<TradeDetailData>(
    `/api/journal/trades/${id}`,
    fetcher
  )

  // Close Trade form state
  const [isClosing, setIsClosing] = useState(false)
  const [exitPrice, setExitPrice] = useState('')
  const [exitDate, setExitDate] = useState(() => new Date().toISOString().split('T')[0])
  const [exitReason, setExitReason] = useState('')
  const [closeNotes, setCloseNotes] = useState('')
  const [pnlPoints, setPnlPoints] = useState('')
  const [pnlR, setPnlR] = useState('')
  const [pnlUsd, setPnlUsd] = useState('')
  const [outcome, setOutcome] = useState('')
  const [closeError, setCloseError] = useState<string | null>(null)
  const [closeSuccess, setCloseSuccess] = useState(false)

  const handleCloseTrade = useCallback(async () => {
    if (!exitPrice || !exitDate || !exitReason || !outcome) {
      setCloseError('Please fill in all required fields: Exit Price, Date, Reason, and Outcome')
      return
    }

    setIsClosing(true)
    setCloseError(null)

    try {
      const response = await fetch(`/api/journal/trades/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          exit_price: parseFloat(exitPrice),
          exit_date: exitDate,
          exit_reason: exitReason,
          notes: closeNotes || undefined,
          outcome: outcome,
          pnl_points: pnlPoints ? parseFloat(pnlPoints) : null,
          pnl_percent: pnlR ? parseFloat(pnlR) : null,
          pnl_usd: pnlUsd ? parseFloat(pnlUsd) : null,
        }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to close trade')
      }

      setCloseSuccess(true)
      // Refresh trade data
      mutate()
      // Reset form after short delay
      setTimeout(() => {
        setIsClosing(false)
        setCloseSuccess(false)
      }, 2000)
    } catch (err: any) {
      setCloseError(err.message || 'Failed to close trade')
      setIsClosing(false)
    }
  }, [id, exitPrice, exitDate, exitReason, closeNotes, outcome, pnlPoints, pnlR, pnlUsd, mutate])

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background px-6 py-8">
        <div className="max-w-4xl mx-auto space-y-6">
          <div className="animate-pulse space-y-4">
            <div className="h-12 bg-slate-900/50 rounded-xl" />
            <div className="h-64 bg-slate-900/50 rounded-xl" />
            <div className="h-48 bg-slate-900/50 rounded-xl" />
          </div>
        </div>
      </div>
    )
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-background px-6 py-8">
        <div className="max-w-4xl mx-auto">
          <div className="rounded-xl bg-red-500/10 border border-red-500/30 p-6 text-red-400">
            Failed to load trade. Please try again later.
          </div>
        </div>
      </div>
    )
  }

  const { trade } = data
  const rMultiple = trade.pnl_percent || 0
  const riskPoints = Math.abs(trade.entry_price - trade.stop_price)
  const targetR = trade.target_price 
    ? Math.abs(trade.target_price - trade.entry_price) / riskPoints 
    : null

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

  const formattedEntryDate = new Date(trade.entry_date).toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric'
  })

  return (
    <div className="min-h-screen bg-background px-6 py-8">
      <div className="max-w-4xl mx-auto space-y-6">
        
        <Link 
          href="/dashboard/journal"
          className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-emerald-400 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Journal
        </Link>

        <div className="rounded-xl bg-slate-900/30 border border-slate-800/30 p-6">
          <div className="flex items-start justify-between mb-4">
            <div>
              <h1 className="text-2xl font-bold text-foreground mb-2">
                {trade.asset_name.replace(/_/g, ' ')}
              </h1>
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2 text-sm text-slate-400">
                  <Calendar className="w-4 h-4" />
                  <span>{formattedEntryDate}</span>
                  {trade.entry_time && <span className="font-mono">{trade.entry_time}</span>}
                </div>
                <span className={cn(
                  'px-2 py-1 rounded border text-xs font-medium',
                  trade.journal_type === 'trader'
                    ? 'bg-purple-500/20 text-purple-400 border-purple-500/30'
                    : 'bg-cyan-500/20 text-cyan-400 border-cyan-500/30'
                )}>
                  {trade.journal_type.toUpperCase()}
                </span>
              </div>
            </div>
            
            <div className={cn(
              'px-4 py-2 rounded-lg border font-bold text-lg',
              getOutcomeColor()
            )}>
              {trade.outcome.toUpperCase()}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className={cn(
              'flex items-center gap-2 px-4 py-2 rounded-lg border',
              trade.direction === 'LONG'
                ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20'
                : 'bg-red-500/10 text-red-500 border-red-500/20'
            )}>
              {trade.direction === 'LONG' ? (
                <TrendingUp className="w-5 h-5" />
              ) : (
                <TrendingDown className="w-5 h-5" />
              )}
              <span className="font-bold">{trade.direction}</span>
            </div>
            
            {trade.playbook_name && (
              <div className="px-4 py-2 rounded-lg bg-slate-800/50 border border-slate-700/30">
                <span className="text-sm font-mono text-slate-300">{trade.playbook_name}</span>
              </div>
            )}

            {trade.score_at_entry && (
              <div className="px-4 py-2 rounded-lg bg-slate-800/50 border border-slate-700/30">
                <span className="text-sm text-slate-400">Score: </span>
                <span className="text-sm font-bold text-foreground">{Number(trade.score_at_entry).toFixed(0)}</span>
              </div>
            )}
          </div>

          {/* Market Context Tags */}
          {trade.market_context && (
            <div className="mt-4 pt-4 border-t border-slate-800/30">
              <h4 className="text-xs text-slate-500 uppercase tracking-wider mb-2">Market Context at Entry</h4>
              <div className="flex flex-wrap gap-2">
                {trade.market_context.conviction && (
                  <span className={cn(
                    'px-2 py-1 rounded text-xs font-medium border',
                    trade.market_context.conviction === 'STRONG'
                      ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                      : trade.market_context.conviction === 'MODERATE'
                      ? 'bg-amber-500/20 text-amber-400 border-amber-500/30'
                      : 'bg-slate-500/20 text-slate-400 border-slate-500/30'
                  )}>
                    {trade.market_context.score_at_entry?.toFixed(0)} {trade.market_context.conviction}
                  </span>
                )}
                
                {trade.market_context.dominant_direction && (
                  <span className={cn(
                    'px-2 py-1 rounded text-xs font-medium border',
                    trade.market_context.dominant_direction === 'BULL'
                      ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                      : trade.market_context.dominant_direction === 'BEAR'
                      ? 'bg-red-500/20 text-red-400 border-red-500/30'
                      : 'bg-slate-500/20 text-slate-400 border-slate-500/30'
                  )}>
                    {trade.market_context.dominant_direction === 'BULL' ? '🟢' : trade.market_context.dominant_direction === 'BEAR' ? '🔴' : '⚪'} {trade.market_context.dominant_direction}
                  </span>
                )}

                {trade.market_context.active_signals?.map((signal, idx) => (
                  <span key={idx} className="px-2 py-1 rounded text-xs bg-slate-700/50 text-slate-300 border border-slate-600/30">
                    {signal.type?.replace('edge_', '').toUpperCase()}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {trade.outcome !== 'open' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-xl bg-slate-900/30 border border-slate-800/30 p-4">
              <div className="text-xs text-slate-500 uppercase tracking-wider mb-2">R Multiple</div>
              <div className={cn(
                'text-3xl font-bold font-mono',
                rMultiple >= 0 ? 'text-emerald-500' : 'text-red-500'
              )}>
                {rMultiple >= 0 ? '+' : ''}{rMultiple.toFixed(2)}R
              </div>
            </div>

            <div className="rounded-xl bg-slate-900/30 border border-slate-800/30 p-4">
              <div className="text-xs text-slate-500 uppercase tracking-wider mb-2">Points</div>
              <div className={cn(
                'text-3xl font-bold font-mono',
                (trade.pnl_points || 0) >= 0 ? 'text-emerald-500' : 'text-red-500'
              )}>
                {(trade.pnl_points || 0) >= 0 ? '+' : ''}{(trade.pnl_points || 0).toFixed(2)}
              </div>
            </div>

            {trade.pnl_usd !== null && trade.pnl_usd !== undefined && (
              <div className="rounded-xl bg-slate-900/30 border border-slate-800/30 p-4">
                <div className="text-xs text-slate-500 uppercase tracking-wider mb-2">P&L USD</div>
                <div className={cn(
                  'text-3xl font-bold font-mono',
                  trade.pnl_usd >= 0 ? 'text-emerald-500' : 'text-red-500'
                )}>
                  ${trade.pnl_usd >= 0 ? '+' : ''}{trade.pnl_usd.toFixed(2)}
                </div>
              </div>
            )}
          </div>
        )}

        <div className="rounded-xl bg-slate-900/30 border border-slate-800/30 p-6">
          <h2 className="text-lg font-semibold text-foreground mb-4">Trade Details</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider">Entry</h3>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-sm text-slate-500">Price</span>
                  <span className="text-sm font-mono text-foreground">{trade.entry_price.toFixed(4)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-slate-500">Stop</span>
                  <span className="text-sm font-mono text-foreground">{trade.stop_price.toFixed(4)}</span>
                </div>
                {trade.target_price && (
                  <div className="flex justify-between">
                    <span className="text-sm text-slate-500">Target</span>
                    <span className="text-sm font-mono text-foreground">{trade.target_price.toFixed(4)}</span>
                  </div>
                )}
                <div className="flex justify-between pt-2 border-t border-slate-800/30">
                  <span className="text-sm text-slate-500">Risk</span>
                  <span className="text-sm font-mono text-foreground">{riskPoints.toFixed(2)} pts</span>
                </div>
                {targetR && (
                  <div className="flex justify-between">
                    <span className="text-sm text-slate-500">Target R</span>
                    <span className="text-sm font-mono text-emerald-500">{targetR.toFixed(2)}R</span>
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider">Exit</h3>
              {trade.exit_price ? (
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-sm text-slate-500">Price</span>
                    <span className="text-sm font-mono text-foreground">{trade.exit_price.toFixed(4)}</span>
                  </div>
                  {trade.exit_date && (
                    <div className="flex justify-between">
                      <span className="text-sm text-slate-500">Date</span>
                      <span className="text-sm font-mono text-foreground">
                        {new Date(trade.exit_date).toLocaleDateString()}
                        {trade.exit_time && ` ${trade.exit_time}`}
                      </span>
                    </div>
                  )}
                  {trade.exit_reason && (
                    <div className="flex justify-between">
                      <span className="text-sm text-slate-500">Reason</span>
                      <span className="text-sm text-foreground">{trade.exit_reason}</span>
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="text-sm text-slate-500 italic mb-4">Trade still open</div>
                  
                  {/* Close Trade Form */}
                  <div className="rounded-lg bg-slate-800/30 border border-slate-700/30 p-4 space-y-3">
                    <h4 className="text-sm font-semibold text-foreground">Close Trade</h4>
                    
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <Label htmlFor="exit-price" className="text-xs text-slate-400">Exit Price *</Label>
                        <Input
                          id="exit-price"
                          type="number"
                          step="0.0001"
                          placeholder="1.3500"
                          value={exitPrice}
                          onChange={(e) => setExitPrice(e.target.value)}
                          className="h-8 text-sm"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="exit-date" className="text-xs text-slate-400">Exit Date *</Label>
                        <Input
                          id="exit-date"
                          type="date"
                          value={exitDate}
                          onChange={(e) => setExitDate(e.target.value)}
                          className="h-8 text-sm"
                        />
                      </div>
                    </div>
                    
                    <div className="space-y-1.5">
                      <Label htmlFor="exit-reason" className="text-xs text-slate-400">Exit Reason *</Label>
                      <Select value={exitReason} onValueChange={setExitReason}>
                        <SelectTrigger id="exit-reason" className="h-8 text-sm">
                          <SelectValue placeholder="Select reason..." />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="target_hit">Target Hit</SelectItem>
                          <SelectItem value="stop_hit">Stop Hit</SelectItem>
                          <SelectItem value="manual_exit">Manual Exit</SelectItem>
                          <SelectItem value="time_stop">Time Stop</SelectItem>
                          <SelectItem value="trailing_stop">Trailing Stop</SelectItem>
                          <SelectItem value="breakeven">Breakeven</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    
                    <div className="space-y-1.5">
                      <Label htmlFor="outcome" className="text-xs text-slate-400">Outcome *</Label>
                      <Select value={outcome} onValueChange={setOutcome}>
                        <SelectTrigger id="outcome" className="h-8 text-sm">
                          <SelectValue placeholder="Select outcome..." />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="win">Win</SelectItem>
                          <SelectItem value="loss">Loss</SelectItem>
                          <SelectItem value="breakeven">Breakeven</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    
                    <div className="grid grid-cols-3 gap-3">
                      <div className="space-y-1.5">
                        <Label htmlFor="pnl-points" className="text-xs text-slate-400">P&L Points</Label>
                        <Input
                          id="pnl-points"
                          type="number"
                          step="0.01"
                          placeholder="+12.5"
                          value={pnlPoints}
                          onChange={(e) => setPnlPoints(e.target.value)}
                          className="h-8 text-sm"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="pnl-r" className="text-xs text-slate-400">P&L (R)</Label>
                        <Input
                          id="pnl-r"
                          type="number"
                          step="0.01"
                          placeholder="+2.5"
                          value={pnlR}
                          onChange={(e) => setPnlR(e.target.value)}
                          className="h-8 text-sm"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="pnl-usd" className="text-xs text-slate-400">P&L (USD)</Label>
                        <Input
                          id="pnl-usd"
                          type="number"
                          step="0.01"
                          placeholder="+1250"
                          value={pnlUsd}
                          onChange={(e) => setPnlUsd(e.target.value)}
                          className="h-8 text-sm"
                        />
                      </div>
                    </div>
                    
                    <div className="space-y-1.5">
                      <Label htmlFor="close-notes" className="text-xs text-slate-400">Post-Trade Notes</Label>
                      <Textarea
                        id="close-notes"
                        placeholder="What did you learn? What would you do differently?"
                        value={closeNotes}
                        onChange={(e) => setCloseNotes(e.target.value)}
                        className="min-h-[60px] text-sm resize-none"
                      />
                    </div>
                    
                    {closeError && (
                      <div className="flex items-center gap-2 text-xs text-red-400">
                        <XCircle className="w-4 h-4" />
                        {closeError}
                      </div>
                    )}
                    
                    {closeSuccess && (
                      <div className="flex items-center gap-2 text-xs text-emerald-400">
                        <CheckCircle className="w-4 h-4" />
                        Trade closed successfully!
                      </div>
                    )}
                    
                    <Button
                      onClick={handleCloseTrade}
                      disabled={isClosing || !exitPrice || !exitReason || !outcome}
                      className="w-full h-9 text-sm bg-emerald-600 hover:bg-emerald-700 text-white"
                    >
                      {isClosing ? 'Closing...' : 'Close Trade'}
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {trade.notes && (
          <div className="rounded-xl bg-slate-900/30 border border-slate-800/30 p-6">
            <h2 className="text-lg font-semibold text-foreground mb-3">Notes</h2>
            <p className="text-sm text-slate-300 whitespace-pre-wrap">{trade.notes}</p>
          </div>
        )}

      </div>
    </div>
  )
}
