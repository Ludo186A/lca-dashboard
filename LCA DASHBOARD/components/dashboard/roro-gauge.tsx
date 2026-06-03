'use client'

import { cn } from '@/lib/utils'
import { TrendingUp, TrendingDown, Minus } from 'lucide-react'

interface ROROGaugeProps {
  zScore: number
  regime: string
  murphyRegime?: string | null
  date?: string | null
  zEquities?: number | null
  zSpreads?: number | null
  zLiquidity?: number | null
  zGoldCurrency?: number | null
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function regimeConfig(regime: string, score: number) {
  const r = regime?.toLowerCase()
  if (r === 'risk_on' || score > 1)
    return { label: 'Risk-On',  icon: TrendingUp,   bar: 'bg-emerald-500', text: 'text-emerald-400', border: 'border-emerald-500/30', dot: 'bg-emerald-400' }
  if (r === 'risk_off' || score < -1)
    return { label: 'Risk-Off', icon: TrendingDown,  bar: 'bg-red-500',     text: 'text-red-400',     border: 'border-red-500/30',     dot: 'bg-red-400'     }
  return   { label: 'Neutral',  icon: Minus,         bar: 'bg-amber-500',   text: 'text-amber-400',   border: 'border-amber-500/30',   dot: 'bg-amber-400'   }
}

function subColor(v: number) {
  if (v > 0.4)  return { bar: 'bg-emerald-500', text: 'text-emerald-400' }
  if (v < -0.4) return { bar: 'bg-red-500',     text: 'text-red-400'     }
  return               { bar: 'bg-amber-500',   text: 'text-slate-400'   }
}

// Centered fill bar — fills from center (50%) outward
function CenteredBar({ value, maxZ = 2 }: { value: number; maxZ?: number }) {
  const clipped = Math.min(Math.max(value, -maxZ), maxZ)
  const pct     = Math.abs(clipped) / maxZ * 50  // 0–50% of half-bar
  const colors  = subColor(value)

  return (
    <div className="relative h-2 bg-slate-800 rounded-full overflow-hidden">
      <div className="absolute left-1/2 top-0 bottom-0 w-px bg-slate-600/60 -translate-x-1/2 z-10" />
      {clipped >= 0 ? (
        <div
          className={cn('absolute top-0 bottom-0 rounded-full transition-all duration-500', colors.bar)}
          style={{ left: '50%', width: `${pct}%` }}
        />
      ) : (
        <div
          className={cn('absolute top-0 bottom-0 rounded-full transition-all duration-500', colors.bar)}
          style={{ right: '50%', width: `${pct}%` }}
        />
      )}
    </div>
  )
}

// ─── Component ────────────────────────────────────────────────────────────────

const SUB_SCORES = [
  { key: 'zEquities',    label: 'Equities',  hint: 'momentum renta variable' },
  { key: 'zSpreads',     label: 'Spreads',   hint: 'credit risk / bonos' },
  { key: 'zLiquidity',   label: 'Liquidity', hint: 'flujo USD inverso' },
  { key: 'zGoldCurrency',label: 'Gold/FX',   hint: 'refugio / depósito valor' },
] as const

export function ROROGauge({ zScore, regime, murphyRegime, date, zEquities, zSpreads, zLiquidity, zGoldCurrency }: ROROGaugeProps) {
  const score   = Number(zScore) || 0
  const cfg     = regimeConfig(regime, score)
  const Icon    = cfg.icon

  // Murphy divergence — highlight if murphy ≠ consensus
  const murphyNorm = murphyRegime?.toLowerCase().replace('_', '-') || null
  const consensusNorm = regime?.toLowerCase().replace('_', '-') || 'neutral'
  const hasDivergence = murphyNorm && murphyNorm !== consensusNorm

  // Main gauge: fill from center, max ±3
  const subValues: Record<string, number | null | undefined> = { zEquities, zSpreads, zLiquidity, zGoldCurrency }

  return (
    <div className={cn(
      'rounded-xl p-5 backdrop-blur-md border-2 shadow-lg shadow-slate-950/50 bg-slate-900/60',
      cfg.border
    )}>

      {/* ── A: Header ─────────────────────────────────────────────────── */}
      <div className="flex items-start justify-between mb-4">
        <div>
          <p className="text-xs uppercase tracking-widest text-slate-500 mb-1 flex items-center gap-2">
            <span className={cn('w-2 h-2 rounded-full', cfg.dot)} />
            Market Regime
          </p>
          <div className="flex items-center gap-2">
            <Icon className={cn('w-4 h-4', cfg.text)} />
            <span className={cn('text-xl font-bold', cfg.text)}>{cfg.label}</span>
          </div>

          {/* Consensus vs Murphy */}
          <div className="flex items-center gap-2 mt-1.5">
            <span className="text-[10px] text-slate-600">Consensus</span>
            <span className={cn('text-[10px] font-semibold px-1.5 py-0.5 rounded', cfg.text,
              'bg-slate-800/60'
            )}>
              {consensusNorm}
            </span>
            {murphyNorm && (
              <>
                <span className="text-[10px] text-slate-700">·</span>
                <span className="text-[10px] text-slate-600">Murphy</span>
                <span className={cn(
                  'text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-800/60',
                  hasDivergence ? 'text-amber-400' : 'text-slate-500'
                )}>
                  {murphyNorm}
                  {hasDivergence && ' ⚠'}
                </span>
              </>
            )}
          </div>
        </div>

        <div className="text-right">
          <span className="text-xs text-slate-500 block mb-0.5">Z-Score</span>
          <span className={cn('text-3xl font-mono font-bold tabular-nums', cfg.text)}>
            {score > 0 ? '+' : ''}{score.toFixed(2)}
          </span>
          {date && (
            <span className="text-[10px] text-slate-600 block mt-1">
              {String(date).slice(0, 10)}
            </span>
          )}
        </div>
      </div>

      {/* ── B: Main gauge — centered fill ─────────────────────────────── */}
      <div className="mb-1">
        <CenteredBar value={score} maxZ={3} />
      </div>
      <div className="flex justify-between text-[10px] text-slate-600 mb-4">
        <span>← Risk-Off</span>
        <span>0</span>
        <span>Risk-On →</span>
      </div>

      {/* ── C: Sub-scores ─────────────────────────────────────────────── */}
      <div className="border-t border-slate-800/50 pt-3 space-y-2.5">
        {SUB_SCORES.map(({ key, label, hint }) => {
          const raw = subValues[key]
          if (raw == null) return null
          const v      = Number(raw)
          const colors = subColor(v)
          return (
            <div key={key}>
              <div className="flex justify-between items-baseline mb-1">
                <span className="text-xs text-slate-400 font-medium">{label}
                  <span className="text-[10px] text-slate-600 ml-1.5">{hint}</span>
                </span>
                <span className={cn('text-sm font-bold tabular-nums', colors.text)}>
                  {v > 0 ? '+' : ''}{v.toFixed(2)}
                </span>
              </div>
              <CenteredBar value={v} maxZ={2} />
            </div>
          )
        })}
      </div>
    </div>
  )
}
