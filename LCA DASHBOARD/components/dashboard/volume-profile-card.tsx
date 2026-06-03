'use client'

import { useState } from 'react'
import Image from 'next/image'
import { cn } from '@/lib/utils'
import { ArrowUp, ArrowDown, Info, Expand, X, TrendingUp, TrendingDown, Minus } from 'lucide-react'
import type { VpLevel } from '@/lib/db'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from '@/components/ui/dialog'
import { fmtPrice } from '@/lib/utils/formatters'

interface VolumeProfileCardProps {
  vpLevels: VpLevel[]
  assetName: string
  className?: string
}

const LEVEL_COLORS = {
  POC: { bg: 'bg-orange-500/10', border: 'border-orange-500/30', badge: 'bg-orange-500/20 text-orange-300', dot: 'bg-orange-400' },
  VAH: { bg: 'bg-red-500/10',    border: 'border-red-500/20',    badge: 'bg-red-500/20 text-red-300',    dot: 'bg-red-400' },
  VAL: { bg: 'bg-emerald-500/10',border: 'border-emerald-500/20',badge: 'bg-emerald-500/20 text-emerald-300',dot: 'bg-emerald-400' },
}

export function VolumeProfileCard({ vpLevels, assetName, className }: VolumeProfileCardProps) {
  const [isImageOpen, setIsImageOpen] = useState(false)

  // Cache-busting: add timestamp to force reload when charts are regenerated
  const timestamp = Math.floor(Date.now() / (1000 * 60)) // Updates every minute
  const imagePath = `/api/asset/${encodeURIComponent(assetName)}/charts/vp/${assetName.replace(/\s+/g, '_')}_vp.png?v=${timestamp}`

  // Nearest alert-zone level (if any)
  const alertLevel = vpLevels.find(l => l.in_alert_zone) ?? null

  // Context + regime from any level (same for all)
  const context    = vpLevels[0]?.context ?? ''
  const macroDir   = vpLevels[0]?.regime_macro ?? ''

  // Sorted: W-1 first, then W-2; within each week: VAH → POC → VAL (top=resistance, bottom=support)
  const ORDER = ['VAH', 'POC', 'VAL']
  const sorted = [...vpLevels].sort((a, b) => {
    if (a.weeks_ago !== b.weeks_ago) return a.weeks_ago - b.weeks_ago
    return ORDER.indexOf(a.level) - ORDER.indexOf(b.level)
  })

  const contextLabel = context.replace(/_/g, ' ')

  return (
    <>
      <div className={cn(
        'rounded-xl bg-slate-900/50 backdrop-blur-md border border-slate-800/50',
        'shadow-lg shadow-slate-950/50 p-6 transition-all duration-200',
        'hover:bg-slate-800/50 hover:border-slate-700/50 hover:translate-y-[-2px]',
        className
      )}>

        {/* ── Header ─────────────────────────────────────────────────── */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-400">
              Volume Profile
            </h3>
            {context && (
              <span className={cn(
                'text-[10px] font-semibold px-2 py-0.5 rounded uppercase tracking-wide',
                macroDir === 'uptrend'   ? 'bg-emerald-500/15 text-emerald-400' :
                macroDir === 'downtrend' ? 'bg-red-500/15 text-red-400' :
                'bg-slate-700/50 text-slate-400'
              )}>
                {contextLabel}
              </span>
            )}
          </div>
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <button className="text-slate-500 hover:text-slate-300 transition-colors">
                  <Info className="w-4 h-4" />
                </button>
              </TooltipTrigger>
              <TooltipContent side="top" className="max-w-xs">
                <p className="text-xs">POC = Point of Control (highest volume). VAH/VAL = Value Area High/Low (70% of volume). W-1 = last complete week, W-2 = prior week. WR = historical reaction rate at 8h.</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>

        {/* ── Alert level highlight (if price is within 1.5%) ─────── */}
        {alertLevel ? (
          <div className={cn(
            'mb-4 p-3 rounded-lg border',
            LEVEL_COLORS[alertLevel.level].bg,
            LEVEL_COLORS[alertLevel.level].border,
          )}>
            <p className="text-xs text-slate-400 mb-2">Best Setup (by win rate × proximity)</p>
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <span className={cn('text-xs font-bold px-2 py-0.5 rounded', LEVEL_COLORS[alertLevel.level].badge)}>
                  {alertLevel.level} W-{alertLevel.weeks_ago}
                </span>
                <span className="text-xs text-slate-500">@</span>
                <span className="font-mono font-bold text-foreground">{fmtPrice(alertLevel.level_price, assetName)}</span>
              </div>
              <div className="text-right">
                <p className={cn('text-xs font-semibold', alertLevel.dist_pct > 0 ? 'text-slate-400' : 'text-emerald-400')}>
                  {alertLevel.dist_pct > 0 ? '+' : ''}{alertLevel.dist_pct.toFixed(2)}% {alertLevel.dist_pct > 0 ? '↑' : '↓'}
                </p>
              </div>
            </div>

            {/* Price Momentum & Reaction Direction */}
            <div className="grid grid-cols-2 gap-2 mb-2">
              <div className="bg-slate-800/30 rounded px-2 py-1.5">
                <p className="text-[10px] text-slate-500 uppercase tracking-wide mb-0.5">Price Momentum</p>
                <div className="flex items-center gap-1">
                  {alertLevel.price_momentum === 'BULLISH' ? <TrendingUp className="w-3 h-3 text-emerald-400" /> :
                   alertLevel.price_momentum === 'BEARISH' ? <TrendingDown className="w-3 h-3 text-red-400" /> :
                   <Minus className="w-3 h-3 text-slate-400" />}
                  <span className={cn('text-xs font-semibold',
                    alertLevel.price_momentum === 'BULLISH' ? 'text-emerald-400' :
                    alertLevel.price_momentum === 'BEARISH' ? 'text-red-400' : 'text-slate-400'
                  )}>
                    {alertLevel.price_momentum || 'NEUTRAL'}
                  </span>
                </div>
              </div>
              <div className="bg-slate-800/30 rounded px-2 py-1.5">
                <p className="text-[10px] text-slate-500 uppercase tracking-wide mb-0.5">Expected Reaction</p>
                <div className="flex items-center gap-1">
                  {alertLevel.reaction_direction === 'BULLISH' ? <ArrowUp className="w-3 h-3 text-emerald-400" /> :
                   alertLevel.reaction_direction === 'BEARISH' ? <ArrowDown className="w-3 h-3 text-red-400" /> :
                   <Minus className="w-3 h-3 text-slate-400" />}
                  <span className={cn('text-xs font-semibold',
                    alertLevel.reaction_direction === 'BULLISH' ? 'text-emerald-400' :
                    alertLevel.reaction_direction === 'BEARISH' ? 'text-red-400' : 'text-slate-400'
                  )}>
                    {alertLevel.reaction_direction || 'NEUTRAL'}
                  </span>
                </div>
              </div>
            </div>

            {/* Setup Type */}
            {alertLevel.setup_type && (
              <div className="mb-2">
                <span className={cn(
                  'text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wide',
                  alertLevel.setup_type === 'CONTINUATION' ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30' :
                  alertLevel.setup_type === 'REVERSAL' ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30' :
                  'bg-slate-700/50 text-slate-400'
                )}>
                  {alertLevel.setup_type}
                </span>
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <span className="text-xs text-slate-500 ml-2 cursor-help">ⓘ</span>
                    </TooltipTrigger>
                    <TooltipContent side="top" className="max-w-xs">
                      <p className="text-xs">
                        {alertLevel.setup_type === 'CONTINUATION' 
                          ? 'Price moving in same direction as expected reaction — momentum aligned with bounce direction.'
                          : alertLevel.setup_type === 'REVERSAL'
                          ? 'Price moving opposite to expected reaction — price approaching level from opposite side.'
                          : 'Unclear momentum or reaction direction.'}
                      </p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </div>
            )}

            {/* Win Rate */}
            {alertLevel.rate_8h !== null && (
              <div className="flex items-center gap-2 pt-2 border-t border-slate-800/50">
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <span className={cn(
                        'text-2xl font-bold font-mono cursor-help',
                        alertLevel.reaction_direction === 'BULLISH' ? 'text-emerald-400' : 'text-red-400'
                      )}>
                        {alertLevel.rate_8h.toFixed(1)}%
                      </span>
                    </TooltipTrigger>
                    <TooltipContent side="top" className="max-w-xs">
                      <p className="text-xs font-semibold mb-1">Win Rate 8h: {alertLevel.rate_8h.toFixed(1)}%</p>
                      <p className="text-xs text-slate-400">Historical reaction rate 8h after touching this {alertLevel.level} W-{alertLevel.weeks_ago} level. Expected reaction: {alertLevel.reaction_direction}.</p>
                      {alertLevel.ci_lo !== null && alertLevel.ci_hi !== null && (
                        <p className="text-xs text-slate-500 mt-1">Wilson 95% CI: [{alertLevel.ci_lo.toFixed(1)}% – {alertLevel.ci_hi.toFixed(1)}%]</p>
                      )}
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
                {alertLevel.ci_lo !== null && alertLevel.ci_hi !== null && (
                  <span className="text-xs text-slate-500">[{alertLevel.ci_lo.toFixed(1)}–{alertLevel.ci_hi.toFixed(1)}]</span>
                )}
                <span className="text-xs text-slate-600 ml-auto">N={alertLevel.n_touches}</span>
              </div>
            )}
          </div>
        ) : (
          <p className="text-xs text-slate-600 mb-4 text-center">No level within ±1.5% of price</p>
        )}

        {/* ── VP Chart Image ───────────────────────────────────────── */}
        <div
          className="relative mb-4 rounded-lg overflow-hidden bg-slate-800/30 cursor-pointer group"
          onClick={() => setIsImageOpen(true)}
        >
          <div className="aspect-video relative">
            <Image
              src={imagePath}
              alt={`Volume Profile ${assetName}`}
              fill
              className="object-contain"
              onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }}
            />
            <div className="absolute inset-0 flex items-center justify-center text-slate-500 text-xs pointer-events-none">
              <span className="bg-slate-800/80 px-3 py-1 rounded">Volume Profile W-1 · W-2</span>
            </div>
          </div>
          <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
            <Expand className="w-8 h-8 text-white" />
          </div>
        </div>

        {/* ── Levels table ─────────────────────────────────────────── */}
        {sorted.length > 0 ? (
          <div className="space-y-1">
            <div className="grid grid-cols-5 text-[10px] text-slate-600 uppercase tracking-wide pb-1 border-b border-slate-800/50 px-1">
              <span>Level</span>
              <span className="text-right">Price</span>
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <span className="text-right cursor-help">Dist%</span>
                  </TooltipTrigger>
                  <TooltipContent side="top" className="max-w-xs">
                    <p className="text-xs">Distancia porcentual entre el nivel VP y el precio actual. Positivo = nivel está arriba del precio.</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <span className="text-right cursor-help">WR 8h</span>
                  </TooltipTrigger>
                  <TooltipContent side="top" className="max-w-xs">
                    <p className="text-xs font-semibold mb-1">Win Rate histórico a 8 horas</p>
                    <p className="text-xs text-slate-400">% de veces que el precio reaccionó favorablemente al tocar este tipo de nivel (POC/VAH/VAL de W-1 o W-2) en la dirección indicada, medido 8h después del toque. Calculado con Wilson CI.</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <span className="text-right cursor-help">N</span>
                  </TooltipTrigger>
                  <TooltipContent side="top" className="max-w-xs">
                    <p className="text-xs">Número de toques históricos en este tipo de nivel. Mayor N = mayor confianza estadística.</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
            {sorted.map((lvl, i) => {
              const colors = LEVEL_COLORS[lvl.level]
              return (
                <div
                  key={i}
                  className={cn(
                    'grid grid-cols-5 items-center py-1.5 px-1 rounded-lg text-xs',
                    lvl.in_alert_zone ? cn(colors.bg, 'border', colors.border) : 'hover:bg-slate-800/30'
                  )}
                >
                  <div className="flex items-center gap-1.5">
                    <span className={cn('w-1.5 h-1.5 rounded-full flex-shrink-0', colors.dot)} />
                    <span className="font-semibold text-slate-300">{lvl.level}</span>
                    <span className="text-slate-600 text-[10px]">W{lvl.weeks_ago}</span>
                  </div>
                  <span className="text-right font-mono text-slate-200">{fmtPrice(lvl.level_price, assetName)}</span>
                  <span className={cn('text-right font-mono', lvl.dist_pct > 0 ? 'text-slate-400' : 'text-slate-400')}>
                    {lvl.dist_pct > 0 ? '+' : ''}{lvl.dist_pct.toFixed(1)}%
                  </span>
                  <span className={cn(
                    'text-right font-mono font-semibold',
                    lvl.rate_8h === null ? 'text-slate-600' :
                    lvl.direction === 'BULLISH' ? 'text-emerald-400' : 'text-red-400'
                  )}>
                    {lvl.rate_8h !== null ? `${lvl.rate_8h.toFixed(0)}%` : '—'}
                  </span>
                  <span className="text-right text-slate-600">{lvl.n_touches > 0 ? lvl.n_touches : '—'}</span>
                </div>
              )
            })}
          </div>
        ) : (
          <div className="text-center py-6 text-sm text-slate-500">
            No VP data — run extract_vp.py to populate
          </div>
        )}

        {/* ── Regime footer ────────────────────────────────────────── */}
        {vpLevels.length > 0 && (
          <div className="mt-4 pt-3 border-t border-slate-800/50 flex items-center gap-3 text-xs text-slate-600">
            <span>Macro: <span className={cn('font-medium', macroDir === 'uptrend' ? 'text-emerald-400' : macroDir === 'downtrend' ? 'text-red-400' : 'text-slate-400')}>{macroDir || '—'}</span></span>
            <span>·</span>
            <span>Weekly: <span className="text-slate-400">{vpLevels[0]?.regime_weekly || '—'}</span></span>
          </div>
        )}
      </div>

      {/* ── Fullscreen image dialog ────────────────────────────────── */}
      <Dialog open={isImageOpen} onOpenChange={setIsImageOpen}>
        <DialogContent className="max-w-[95vw] sm:max-w-[95vw] w-[95vw] p-0 bg-slate-900 border-slate-800">
          <DialogTitle className="sr-only">Volume Profile Chart — {assetName}</DialogTitle>
          <div className="relative">
            <button
              onClick={() => setIsImageOpen(false)}
              className="absolute top-3 right-3 z-10 p-2 rounded-full bg-slate-800/90 hover:bg-slate-700 transition-colors"
            >
              <X className="w-5 h-5 text-slate-400" />
            </button>
            <div className="relative w-full" style={{ aspectRatio: '16/6.5' }}>
              <Image
                src={imagePath}
                alt={`Volume Profile ${assetName}`}
                fill
                className="object-contain"
                sizes="95vw"
              />
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
