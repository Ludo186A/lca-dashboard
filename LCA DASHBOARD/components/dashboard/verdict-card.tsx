'use client'

import { cn } from '@/lib/utils'
import { TrendingUp, TrendingDown, Minus } from 'lucide-react'
import type { Score } from '@/lib/db'

interface VerdictCardProps {
  assetName: string
  score: Score
  className?: string
}

// ─── Module definition ────────────────────────────────────────────────────────

interface ModuleDef {
  key: keyof Score        // score field
  dirKey: keyof Score     // direction field
  label: string
  narrativeKey: string    // key in narrative JSONB
}

const MODULES: ModuleDef[] = [
  { key: 'score_cot',          dirKey: 'cot_direction',   label: 'COT',          narrativeKey: 'cot'           },
  { key: 'score_valuation',    dirKey: 'val_direction',   label: 'Valuation',    narrativeKey: 'valuation'     },
  { key: 'score_trend',        dirKey: 'trend_direction', label: 'Trend',        narrativeKey: 'trend'         },
  { key: 'score_seasonality',  dirKey: 'seas_direction',  label: 'Estacionalidad', narrativeKey: 'seasonality' },
  { key: 'score_vp',           dirKey: 'vp_direction',    label: 'Vol Profile',  narrativeKey: 'vp'            },
  { key: 'score_oi',           dirKey: 'oi_direction',    label: 'Open Interest',narrativeKey: 'oi'            },
  { key: 'score_sunday_open',  dirKey: 'so_direction',    label: 'Sunday Open',  narrativeKey: 'sunday_open'   },
  { key: 'score_balance_gauge',dirKey: 'bg_direction',    label: 'Balance Gauge',narrativeKey: 'balance_gauge' },
  { key: 'score_sd',           dirKey: 'sd_direction',    label: 'S&D',          narrativeKey: 'sd'            },
  { key: 'score_ev',           dirKey: 'ev_direction',    label: 'Eventos',      narrativeKey: 'ev'            },
  { key: 'score_session',      dirKey: 'session_direction', label: 'Sesiones',   narrativeKey: 'session'       },
]

// ─── Helpers ──────────────────────────────────────────────────────────────────

function dirIcon(dir: string | null | undefined, dominant: string) {
  if (!dir) return <Minus className="w-3 h-3 text-slate-600" />
  if (dir === 'BULL') return <TrendingUp  className={cn('w-3 h-3', dir === dominant ? 'text-emerald-400' : 'text-slate-500')} />
  if (dir === 'BEAR') return <TrendingDown className={cn('w-3 h-3', dir === dominant ? 'text-red-400'     : 'text-slate-500')} />
  return <Minus className="w-3 h-3 text-slate-600" />
}

function scoreColor(pts: number, dir: string | null | undefined, dominant: string): string {
  if (pts <= 0) return 'text-slate-600'
  if (dir === dominant) return dominant === 'BULL' ? 'text-emerald-400' : 'text-red-400'
  if (dir && dir !== dominant && dir !== 'NEUTRAL') return 'text-amber-400'  // contradiction
  return 'text-slate-400'
}

function convictionColors(conviction: string, dir: string): { border: string; badge: string; dot: string } {
  if (conviction === 'HIGH_CONVICTION') {
    if (dir === 'BULL') return { border: 'border-emerald-500/60', badge: 'bg-emerald-500/15 text-emerald-300', dot: 'bg-emerald-400' }
    if (dir === 'BEAR') return { border: 'border-red-500/60',     badge: 'bg-red-500/15 text-red-300',         dot: 'bg-red-400'     }
  }
  if (conviction === 'MODERATE') return { border: 'border-amber-500/40', badge: 'bg-amber-500/10 text-amber-400', dot: 'bg-amber-400' }
  return { border: 'border-slate-700/50', badge: 'bg-slate-700/40 text-slate-400', dot: 'bg-slate-500' }
}

// ─── Component ────────────────────────────────────────────────────────────────

export function VerdictCard({ assetName: _assetName, score, className }: VerdictCardProps) {
  const total      = Number(score.score_total) || 0
  const direction  = score.dominant_direction || score.directional_bias || 'NEUTRAL'
  const conviction = score.conviction_label   || score.conviction       || 'NO_EDGE'
  const aligned    = score.modules_aligned ?? null
  const narrative  = score.narrative ?? {}

  const colors = convictionColors(conviction, direction)

  // Score bar fill — relative to max realistic score (~80)
  const barPct = Math.min((total / 80) * 100, 100)

  // Count active modules (score > 0)
  const activeModules = MODULES.filter(m => Number(score[m.key] ?? 0) > 0)

  return (
    <div className={cn(
      'rounded-xl bg-slate-900/60 backdrop-blur-md border-2',
      colors.border,
      'shadow-lg shadow-slate-950/50 p-6',
      className
    )}>

      {/* ── A: Header ─────────────────────────────────────────────────── */}
      <h3 className="text-xs uppercase tracking-widest text-slate-500 mb-4 flex items-center gap-2">
        <span className={cn('w-2 h-2 rounded-full', colors.dot)} />
        VEREDICTO LCA
      </h3>

      {/* ── Score total + barra ─────────────────────────────────────── */}
      <div className="mb-4">
        <div className="flex items-end gap-3 mb-2">
          <span className={cn(
            'text-5xl font-bold tabular-nums leading-none',
            total >= 60 ? (direction === 'BULL' ? 'text-emerald-300' : 'text-red-300') :
            total >= 35 ? 'text-amber-300' : 'text-slate-400'
          )}>
            {total.toFixed(0)}
          </span>
          <span className="text-slate-600 text-lg mb-1">/100</span>
          <div className="ml-auto flex flex-wrap gap-2 items-center">
            {/* Direction badge */}
            <span className={cn(
              'px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1.5',
              direction === 'BULL' ? 'bg-emerald-500/15 text-emerald-300' :
              direction === 'BEAR' ? 'bg-red-500/15 text-red-300' :
              'bg-slate-700/40 text-slate-400'
            )}>
              {direction === 'BULL' ? <TrendingUp className="w-3.5 h-3.5" /> :
               direction === 'BEAR' ? <TrendingDown className="w-3.5 h-3.5" /> :
               <Minus className="w-3.5 h-3.5" />}
              {direction === 'BULL' ? 'ALCISTA' : direction === 'BEAR' ? 'BAJISTA' : 'NEUTRAL'}
            </span>
            {/* Conviction badge */}
            <span className={cn('px-2.5 py-1 rounded-lg text-xs font-semibold', colors.badge)}>
              {conviction.replace(/_/g, ' ')}
            </span>
          </div>
        </div>

        {/* Score bar */}
        <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
          <div
            className={cn(
              'h-full rounded-full transition-all duration-500',
              total >= 60 ? (direction === 'BULL' ? 'bg-emerald-500' : 'bg-red-500') :
              total >= 35 ? 'bg-amber-500' : 'bg-slate-600'
            )}
            style={{ width: `${barPct}%` }}
          />
        </div>

        {/* Modules aligned */}
        {aligned != null && (
          <p className="text-xs text-slate-500 mt-1.5">
            {aligned} módulo{aligned !== 1 ? 's' : ''} alineado{aligned !== 1 ? 's' : ''} de {activeModules.length} activos
          </p>
        )}
      </div>

      {/* ── B: Module Score Grid ─────────────────────────────────────── */}
      <div className="mb-4">
        <p className="text-xs uppercase tracking-wider text-slate-600 mb-2">Confluencia por módulo</p>
        <div className="grid grid-cols-3 gap-1.5">
          {MODULES.map(m => {
            const pts = Number(score[m.key] ?? 0)
            const dir = score[m.dirKey] as string | null
            const isActive = pts > 0
            const isContradiction = isActive && dir && dir !== direction && dir !== 'NEUTRAL'

            return (
              <div
                key={m.key}
                title={narrative[m.narrativeKey] ?? undefined}
                className={cn(
                  'rounded-lg px-2.5 py-2 cursor-default transition-colors',
                  isActive
                    ? isContradiction
                      ? 'bg-amber-500/8 border border-amber-500/20'
                      : dir === 'BULL'
                        ? 'bg-emerald-500/8 border border-emerald-500/20'
                        : dir === 'BEAR'
                          ? 'bg-red-500/8 border border-red-500/20'
                          : 'bg-slate-800/40 border border-slate-700/30'
                    : 'bg-slate-900/30 border border-slate-800/30'
                )}
              >
                <div className="flex items-center justify-between mb-0.5">
                  <span className={cn('text-[10px] font-medium truncate',
                    isActive ? 'text-slate-300' : 'text-slate-600'
                  )}>
                    {m.label}
                  </span>
                  {isActive && dirIcon(dir, direction)}
                </div>
                <span className={cn(
                  'text-sm font-bold tabular-nums',
                  isActive ? scoreColor(pts, dir, direction) : 'text-slate-700'
                )}>
                  {isActive ? pts.toFixed(1) : '—'}
                </span>
              </div>
            )
          })}
        </div>
      </div>

      {/* ── C: Narrativa — solo módulos activos con texto disponible ─── */}
      {Object.keys(narrative).length > 0 && (
        <div>
          <p className="text-xs uppercase tracking-wider text-slate-600 mb-2">Análisis por módulo</p>

          {/* Overall summary line */}
          {narrative.overall && (
            <p className="text-xs text-slate-400 leading-relaxed mb-2 pb-2 border-b border-slate-800/50">
              {narrative.overall}
            </p>
          )}

          <div className="space-y-1.5">
            {MODULES.filter(m => {
              const pts = Number(score[m.key] ?? 0)
              return pts > 0 && narrative[m.narrativeKey]
            }).map(m => {
              const dir = score[m.dirKey] as string | null
              const isContradiction = dir && dir !== direction && dir !== 'NEUTRAL'
              return (
                <div key={m.key} className={cn(
                  'flex gap-2 py-1.5 px-3 rounded-lg text-xs',
                  isContradiction ? 'bg-amber-500/6' : 'bg-slate-800/30'
                )}>
                  <span className={cn(
                    'shrink-0 font-semibold min-w-[90px]',
                    isContradiction ? 'text-amber-400/70' :
                    dir === 'BULL' ? 'text-emerald-400/70' :
                    dir === 'BEAR' ? 'text-red-400/70' :
                    'text-slate-500'
                  )}>
                    {m.label}
                  </span>
                  <span className="text-slate-500 leading-relaxed line-clamp-2">
                    {narrative[m.narrativeKey]}
                  </span>
                </div>
              )
            })}
          </div>

          {/* Warn if no active modules have narrative */}
          {activeModules.length === 0 && (
            <p className="text-xs text-slate-600 italic">Sin señales activas — sin confluencia hoy.</p>
          )}
        </div>
      )}

      {!score.narrative && (
        <p className="text-xs text-slate-600 italic">
          Sin narrativa disponible — correr extract_scores.py para generar.
        </p>
      )}
    </div>
  )
}
