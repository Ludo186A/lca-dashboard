'use client'

import { cn } from '@/lib/utils'
import { Activity, TrendingUp, TrendingDown, Minus, Info, AlertTriangle, AlertCircle, AlertOctagon, Clock } from 'lucide-react'
import type { AtrData, AtrWarning, Signal } from '@/lib/db'
import { fmtPrice, fmtPercent } from '@/lib/utils/formatters'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'

interface AtrCardProps {
  atrData: AtrData | null
  atrWarnings?: AtrWarning[]
  signals?: Signal[]
  assetName: string
  className?: string
}

const REGIME_CONFIG = {
  HIGH:   { label: 'ALTA',   color: 'text-red-400',     bg: 'bg-red-500/10 border-red-500/30',     dot: 'bg-red-400'     },
  NORMAL: { label: 'NORMAL', color: 'text-amber-400',   bg: 'bg-amber-500/10 border-amber-500/30', dot: 'bg-amber-400'   },
  LOW:    { label: 'BAJA',   color: 'text-emerald-400', bg: 'bg-emerald-500/10 border-emerald-500/30', dot: 'bg-emerald-400' },
}

const WARNING_CONFIG = {
  HIGH:   { icon: AlertOctagon,   color: 'text-red-400',     bg: 'bg-red-500/10 border-red-500/30',     iconColor: 'text-red-400'     },
  MEDIUM: { icon: AlertTriangle,  color: 'text-amber-400',   bg: 'bg-amber-500/10 border-amber-500/30', iconColor: 'text-amber-400'   },
  LOW:    { icon: AlertCircle,    color: 'text-emerald-400', bg: 'bg-emerald-500/10 border-emerald-500/30', iconColor: 'text-emerald-400' },
}

function WarningBadge({ warning }: { warning: AtrWarning }) {
  const cfg = WARNING_CONFIG[warning.priority] ?? WARNING_CONFIG.MEDIUM
  const Icon = cfg.icon
  
  return (
    <div className={cn('rounded-lg border p-3', cfg.bg)}>
      <div className="flex items-start gap-2">
        <Icon className={cn('w-4 h-4 mt-0.5 flex-shrink-0', cfg.iconColor)} />
        <div className="flex-1 min-w-0">
          <p className={cn('text-xs font-medium mb-1', cfg.color)}>
            {warning.message}
          </p>
          {warning.action_suggestion && (
            <p className="text-[11px] text-slate-400 leading-relaxed">
              💡 {warning.action_suggestion}
            </p>
          )}
          {warning.probability != null && (
            <div className="flex items-center gap-2 mt-1.5">
              <span className="text-[10px] text-slate-500">
                📈 {warning.probability.toFixed(1)}% probabilidad
              </span>
              {warning.sample_size != null && (
                <span className="text-[10px] text-slate-600">
                  (n={warning.sample_size})
                </span>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function PercentileBar({ pct }: { pct: number }) {
  const position = Math.min(Math.max(pct, 0), 100)
  const color = pct >= 80 ? 'bg-red-400' : pct >= 40 ? 'bg-amber-400' : 'bg-emerald-400'
  return (
    <div className="relative w-full h-2 bg-slate-800 rounded-full overflow-visible">
      <div className={cn('h-full rounded-full', color)} style={{ width: `${position}%` }} />
      <div
        className={cn('absolute top-1/2 -translate-y-1/2 w-2 h-2 rounded-full border border-slate-900', color)}
        style={{ left: `calc(${position}% - 4px)` }}
      />
    </div>
  )
}

function AtrRow({ label, value, assetName, tooltip }: { label: string; value: number | null; assetName: string; tooltip: string }) {
  return (
    <div className="flex items-center justify-between py-1.5">
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <span className="flex items-center gap-1 text-xs text-slate-500 cursor-default">
              {label}
              <Info className="w-3 h-3 opacity-50" />
            </span>
          </TooltipTrigger>
          <TooltipContent side="left" className="max-w-48 text-xs">
            {tooltip}
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
      <span className="font-mono text-sm text-slate-200">
        {value != null ? fmtPrice(value, assetName) : '—'}
      </span>
    </div>
  )
}

const SESSION_SIGNAL_CONFIG: Record<string, { label: string; color: string; bg: string; icon: string }> = {
  ATR_SESSION_TRIPLE_COMPRESSION:     { label: 'Triple Compression (CCC)', color: 'text-purple-400', bg: 'bg-purple-500/10 border-purple-500/30', icon: '🔥' },
  ATR_SESSION_DAILY_ALIGNMENT:        { label: 'Daily Alignment (EEE)', color: 'text-blue-400', bg: 'bg-blue-500/10 border-blue-500/30', icon: '📈' },
  ATR_SESSION_COMPRESSION_BREAKOUT:   { label: 'Compression Breakout', color: 'text-emerald-400', bg: 'bg-emerald-500/10 border-emerald-500/30', icon: '💥' },
  ATR_SESSION_LONDON_EXP_NY_CONT:     { label: 'London → NY Continuation', color: 'text-cyan-400', bg: 'bg-cyan-500/10 border-cyan-500/30', icon: '🔄' },
  ATR_SESSION_DOUBLE_COMPRESSION:     { label: 'Double Compression (CCN/CCE)', color: 'text-amber-400', bg: 'bg-amber-500/10 border-amber-500/30', icon: '⚡' },
  ATR_SESSION_ASIAN_EXP_LONDON_CONT:  { label: 'Asian → London Continuation', color: 'text-slate-400', bg: 'bg-slate-500/10 border-slate-500/30', icon: '➡️' },
}

function SessionSignalBadge({ signal }: { signal: Signal }) {
  const cfg = SESSION_SIGNAL_CONFIG[signal.signal_type] ?? { 
    label: signal.signal_type.replace('ATR_SESSION_', ''), 
    color: 'text-slate-400', 
    bg: 'bg-slate-500/10 border-slate-500/30',
    icon: '📊'
  }
  
  // Parse metadata from notes (JSON format: {"probability": 65.5, "description": "..."})
  let probability: number | null = null
  let description: string | null = null
  try {
    if (signal.notes) {
      const metadata = JSON.parse(signal.notes)
      probability = metadata.probability ?? null
      description = metadata.description ?? null
    }
  } catch {
    // Fallback to value field if notes is not JSON
    probability = signal.value ? parseFloat(signal.value) * 100 : null
  }

  return (
    <div className={cn('rounded-lg border p-3', cfg.bg)}>
      <div className="flex items-start gap-2">
        <span className="text-lg flex-shrink-0">{cfg.icon}</span>
        <div className="flex-1 min-w-0">
          <p className={cn('text-xs font-medium mb-1', cfg.color)}>
            {cfg.label}
          </p>
          {description && (
            <p className="text-[11px] text-slate-400 leading-relaxed mb-1">
              {description}
            </p>
          )}
          {probability != null && (
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-slate-500">
                📊 {probability.toFixed(1)}% probabilidad
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export function AtrCard({ atrData, atrWarnings = [], signals = [], assetName, className }: AtrCardProps) {
  if (!atrData) {
    return (
      <div className={cn('rounded-xl bg-slate-900/50 backdrop-blur-md border border-slate-800/50 p-5', className)}>
        <div className="flex items-center gap-2 mb-3">
          <Activity className="w-4 h-4 text-slate-500" />
          <span className="text-sm font-semibold text-slate-400">ATR / Volatilidad</span>
        </div>
        <p className="text-xs text-slate-600">Sin datos ATR disponibles.</p>
      </div>
    )
  }

  const regime = atrData.volatility_regime ?? 'NORMAL'
  const cfg = REGIME_CONFIG[regime] ?? REGIME_CONFIG.NORMAL
  const percentile = atrData.vol_percentile ?? 0
  const atr1dPct = atrData.atr_1d_pct ?? 0

  // Filter ATR session signals
  const sessionSignals = signals.filter(s => s.signal_type.startsWith('ATR_SESSION_'))

  return (
    <div className={cn(
      'rounded-xl bg-slate-900/50 backdrop-blur-md border border-slate-800/50',
      'shadow-lg shadow-slate-950/50 p-5',
      className
    )}>
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Activity className="w-4 h-4 text-slate-400" />
          <span className="text-sm font-semibold text-slate-200">ATR / Volatilidad</span>
          {atrWarnings.length > 0 && (
            <span className="px-1.5 py-0.5 rounded-full bg-amber-500/20 text-amber-400 text-[10px] font-bold">
              {atrWarnings.length}
            </span>
          )}
        </div>
        <span className={cn('px-2.5 py-0.5 rounded border text-xs font-bold tracking-wide', cfg.bg, cfg.color)}>
          VOL {cfg.label}
        </span>
      </div>

      {/* Warnings Section */}
      {atrWarnings.length > 0 && (
        <div className="mb-4 space-y-2">
          {atrWarnings.map((warning, idx) => (
            <WarningBadge key={idx} warning={warning} />
          ))}
        </div>
      )}

      {/* Session Signals Section */}
      {sessionSignals.length > 0 && (
        <div className="mb-4">
          <div className="flex items-center gap-2 mb-3">
            <Clock className="w-3.5 h-3.5 text-slate-400" />
            <p className="text-xs text-slate-400 font-medium uppercase tracking-wider">
              Señales de Sesión Activas
            </p>
            <span className="px-1.5 py-0.5 rounded-full bg-cyan-500/20 text-cyan-400 text-[10px] font-bold">
              {sessionSignals.length}
            </span>
          </div>
          <div className="space-y-2">
            {sessionSignals.map((signal, idx) => (
              <SessionSignalBadge key={idx} signal={signal} />
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Left — ATR by timeframe */}
        <div>
          <p className="text-xs text-slate-500 font-medium uppercase tracking-wider mb-2">Rango medio esperado</p>
          <div className="divide-y divide-slate-800/50">
            <AtrRow label="ATR 1H"  value={atrData.atr_1h}  assetName={assetName} tooltip="Average True Range de 14 períodos en timeframe 1H — rango esperado por hora" />
            <AtrRow label="ATR 4H"  value={atrData.atr_4h}  assetName={assetName} tooltip="Average True Range de 14 períodos en timeframe 4H — rango esperado por sesión" />
            <AtrRow label="ATR 1D"  value={atrData.atr_1d}  assetName={assetName} tooltip="Average True Range de 14 períodos en timeframe diario — rango esperado por día" />
          </div>

          {/* ATR Consumed Section */}
          {(atrData.daily_atr_consumed_pct != null || atrData.weekly_atr_consumed_pct != null) && (
            <div className="mt-4 pt-4 border-t border-slate-800/50">
              <p className="text-xs text-slate-500 font-medium uppercase tracking-wider mb-3">ATR Consumido</p>
              
              {atrData.daily_atr_consumed_pct != null && (
                <div className="mb-3">
                  <div className="flex items-center justify-between mb-1.5">
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <span className="text-xs text-slate-500 flex items-center gap-1 cursor-default">
                            Hoy (Diario)
                            <Info className="w-3 h-3 opacity-50" />
                          </span>
                        </TooltipTrigger>
                        <TooltipContent side="right" className="max-w-48 text-xs">
                          % del ATR diario ya consumido hoy. &gt;80% = poco movimiento restante.
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                    <span className={cn(
                      'text-xs font-mono font-semibold',
                      atrData.daily_atr_consumed_pct > 80 ? 'text-red-400' :
                      atrData.daily_atr_consumed_pct > 60 ? 'text-amber-400' :
                      'text-emerald-400'
                    )}>
                      {atrData.daily_atr_consumed_pct.toFixed(0)}%
                    </span>
                  </div>
                  <div className="relative w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                    <div 
                      className={cn(
                        'h-full rounded-full transition-all',
                        atrData.daily_atr_consumed_pct > 80 ? 'bg-red-400' :
                        atrData.daily_atr_consumed_pct > 60 ? 'bg-amber-400' :
                        'bg-emerald-400'
                      )}
                      style={{ width: `${Math.min(atrData.daily_atr_consumed_pct, 100)}%` }}
                    />
                  </div>
                </div>
              )}

              {atrData.weekly_atr_consumed_pct != null && (
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <span className="text-xs text-slate-500 flex items-center gap-1 cursor-default">
                            Esta Semana
                            <Info className="w-3 h-3 opacity-50" />
                          </span>
                        </TooltipTrigger>
                        <TooltipContent side="right" className="max-w-48 text-xs">
                          % del ATR semanal (14 semanas) ya consumido esta semana. &gt;80% = volatilidad semanal agotada.
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                    <span className={cn(
                      'text-xs font-mono font-semibold',
                      atrData.weekly_atr_consumed_pct > 80 ? 'text-red-400' :
                      atrData.weekly_atr_consumed_pct > 60 ? 'text-amber-400' :
                      'text-emerald-400'
                    )}>
                      {atrData.weekly_atr_consumed_pct.toFixed(0)}%
                    </span>
                  </div>
                  <div className="relative w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                    <div 
                      className={cn(
                        'h-full rounded-full transition-all',
                        atrData.weekly_atr_consumed_pct > 80 ? 'bg-red-400' :
                        atrData.weekly_atr_consumed_pct > 60 ? 'bg-amber-400' :
                        'bg-emerald-400'
                      )}
                      style={{ width: `${Math.min(atrData.weekly_atr_consumed_pct, 100)}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right — Regime + percentile */}
        <div className="space-y-4">
          <div>
            <p className="text-xs text-slate-500 font-medium uppercase tracking-wider mb-1">Volatilidad diaria</p>
            <div className="flex items-baseline gap-2">
              <span className={cn('text-2xl font-mono font-bold', cfg.color)}>
                {fmtPercent(atr1dPct / 100, 2)}
              </span>
              <span className="text-xs text-slate-500">del precio</span>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <p className="text-xs text-slate-500 font-medium uppercase tracking-wider">Percentil histórico</p>
              <span className={cn('text-xs font-mono font-semibold', cfg.color)}>
                {percentile.toFixed(0)}%ile
              </span>
            </div>
            <PercentileBar pct={percentile} />
            <div className="flex justify-between mt-1 text-[10px] text-slate-600">
              <span>Baja</span>
              <span>Normal</span>
              <span>Alta</span>
            </div>
          </div>

          <div className="pt-1 border-t border-slate-800/50">
            <p className="text-xs text-slate-500 font-medium uppercase tracking-wider mb-2">Stops sugeridos (1.5× ATR)</p>
            <div className="space-y-1.5">
              {atrData.atr_1h != null && (
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <div className="flex items-center justify-between cursor-default">
                        <span className="text-xs text-slate-500 flex items-center gap-1">
                          Intraday (1H)
                          <Info className="w-3 h-3 opacity-50" />
                        </span>
                        <span className="font-mono text-xs text-slate-300">
                          ± {fmtPrice(atrData.atr_1h * 1.5, assetName)}
                        </span>
                      </div>
                    </TooltipTrigger>
                    <TooltipContent side="left" className="max-w-52 text-xs">
                      Stop para scalping/intraday: 1.5× ATR 1H. Ideal para entradas en timeframes &lt;1H.
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              )}
              {atrData.atr_4h != null && (
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <div className="flex items-center justify-between cursor-default">
                        <span className="text-xs text-slate-500 flex items-center gap-1">
                          Swing (4H)
                          <Info className="w-3 h-3 opacity-50" />
                        </span>
                        <span className="font-mono text-xs text-slate-300">
                          ± {fmtPrice(atrData.atr_4h * 1.5, assetName)}
                        </span>
                      </div>
                    </TooltipTrigger>
                    <TooltipContent side="left" className="max-w-52 text-xs">
                      Stop para swing intraday: 1.5× ATR 4H. Ideal para entradas en 1H-4H.
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              )}
              {atrData.atr_1d != null && (
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <div className="flex items-center justify-between cursor-default">
                        <span className="text-xs text-slate-500 flex items-center gap-1">
                          Posición (1D)
                          <Info className="w-3 h-3 opacity-50" />
                        </span>
                        <span className="font-mono text-xs text-slate-300">
                          ± {fmtPrice(atrData.atr_1d * 1.5, assetName)}
                        </span>
                      </div>
                    </TooltipTrigger>
                    <TooltipContent side="left" className="max-w-52 text-xs">
                      Stop para posición multi-día: 1.5× ATR 1D. Ideal para swing trading.
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
