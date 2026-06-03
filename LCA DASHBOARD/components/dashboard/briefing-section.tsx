'use client'

import useSWR from 'swr'
import { GlassCard } from '@/components/ui/glass-card'
import { Newspaper, AlertTriangle, TrendingUp, TrendingDown, ArrowRight } from 'lucide-react'
import { cn } from '@/lib/utils'

interface SignalSummary {
  regime: string
  direction: string
  strength: string
  value: number
}

interface RoroSummary {
  regime: string
  direction: string
  z_score: number
}

interface BriefingData {
  date: string
  label: string
  emoji: string
  regime_narrative: string
  dxy: SignalSummary
  yc: SignalSummary
  roro: RoroSummary
  narrative_paragraphs: string[]
  favors: string[]
  against: string[]
  alerts: string[]
  data_line: string
}

const fetcher = (url: string) => fetch(url).then(r => r.json())

// ─── Helpers ──────────────────────────────────────────────────────────────────

function regimeColors(label: string): { bg: string; border: string; text: string } {
  const l = label.toLowerCase()
  if (l.includes('risk-on') || l.includes('reflation') || l.includes('recovery'))
    return { bg: 'bg-emerald-500/8', border: 'border-emerald-500/30', text: 'text-emerald-300' }
  if (l.includes('risk-off') || l.includes('flight') || l.includes('safety'))
    return { bg: 'bg-red-500/8', border: 'border-red-500/30', text: 'text-red-300' }
  if (l.includes('stagflation') || l.includes('inflación') || l.includes('inflation'))
    return { bg: 'bg-orange-500/8', border: 'border-orange-500/30', text: 'text-orange-300' }
  if (l.includes('late cycle') || l.includes('transición') || l.includes('mixta'))
    return { bg: 'bg-amber-500/8', border: 'border-amber-500/30', text: 'text-amber-300' }
  return { bg: 'bg-slate-800/30', border: 'border-slate-700/40', text: 'text-slate-400' }
}

function dxySentiment(dir: string): { label: string; color: string } {
  if (dir === 'bullish')  return { label: 'Debilitándose', color: 'text-emerald-400' }
  if (dir === 'bearish')  return { label: 'Fortaleciéndose', color: 'text-red-400' }
  return { label: 'Neutral', color: 'text-slate-400' }
}

function ycSentiment(regime: string): { label: string; color: string } {
  if (regime === 'steepener') return { label: 'Steepener', color: 'text-emerald-400' }
  if (regime === 'flattener') return { label: 'Flattener',  color: 'text-red-400' }
  return { label: 'Neutral', color: 'text-slate-400' }
}

function roroColor(regime: string): string {
  if (regime === 'risk_on')  return 'text-emerald-400'
  if (regime === 'risk_off') return 'text-red-400'
  return 'text-amber-400'
}

// Strip markdown bold markers for display
function stripMd(text: string): string {
  return text.replace(/\*\*/g, '')
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────

function BriefingSkeleton() {
  return (
    <GlassCard variant="elevated" className="p-6">
      <div className="animate-pulse space-y-3">
        <div className="h-3 bg-slate-800 rounded w-24" />
        <div className="h-6 bg-slate-800 rounded w-64" />
        <div className="h-4 bg-slate-800 rounded w-full" />
        <div className="flex gap-2 mt-2">
          {[1,2,3].map(i => <div key={i} className="h-8 bg-slate-800 rounded w-28" />)}
        </div>
        <div className="space-y-2 mt-3">
          <div className="h-3 bg-slate-800 rounded w-full" />
          <div className="h-3 bg-slate-800 rounded w-5/6" />
          <div className="h-3 bg-slate-800 rounded w-4/5" />
        </div>
      </div>
    </GlassCard>
  )
}

// ─── Component ────────────────────────────────────────────────────────────────

export function BriefingSection() {
  const { data, error, isLoading } = useSWR<BriefingData>(
    '/api/briefing',
    fetcher,
    { refreshInterval: 3600000 }
  )

  if (isLoading) return <BriefingSkeleton />

  if (error || !data || !data.label) {
    return (
      <GlassCard variant="elevated" className="p-6">
        <div className="flex items-start gap-3">
          <AlertTriangle className="w-4 h-4 text-amber-500 mt-0.5 shrink-0" />
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Daily Macro Briefing</p>
            <p className="text-sm text-slate-500">
              Sin briefing disponible — ejecutar <code className="text-amber-400">python etl/generate_briefing.py</code>
            </p>
          </div>
        </div>
      </GlassCard>
    )
  }

  const colors  = regimeColors(data.label)
  const dxySent = dxySentiment(data.dxy?.direction || '')
  const ycSent  = ycSentiment(data.yc?.regime || '')

  // Paragraph labels — always 3: DXY, YC, RORO
  const paraLabels = ['DXY', 'Yield Curve', 'RORO']

  return (
    <GlassCard variant="elevated" className={cn('p-6 border', colors.border, colors.bg)}>

      {/* ── A: Header ─────────────────────────────────────────────────── */}
      <div className="flex items-start justify-between mb-4">
        <div>
          <p className="text-xs uppercase tracking-widest text-slate-500 mb-1.5 flex items-center gap-2">
            <Newspaper className="w-3.5 h-3.5" />
            Daily Macro Briefing
          </p>
          <h2 className={cn('text-base font-bold leading-snug', colors.text)}>
            {data.emoji} {data.label}
          </h2>
        </div>
        <span className="text-xs text-slate-600 mt-1">{data.date}</span>
      </div>

      {/* Regime one-liner */}
      {data.regime_narrative && (
        <p className="text-sm text-slate-400 leading-relaxed mb-4 pb-4 border-b border-slate-800/50">
          {data.regime_narrative}
        </p>
      )}

      {/* ── B: Signal badges ──────────────────────────────────────────── */}
      <div className="grid grid-cols-3 gap-2 mb-4">
        {/* DXY */}
        <div className="rounded-lg bg-slate-800/40 border border-slate-700/30 px-3 py-2">
          <p className="text-xs text-slate-500 font-semibold mb-0.5">DXY</p>
          <p className={cn('text-base font-bold tabular-nums', dxySent.color)}>
            {data.dxy?.value?.toFixed(2) || '—'}
          </p>
          <p className={cn('text-xs font-medium', dxySent.color)}>{dxySent.label}</p>
          <p className="text-[10px] text-slate-600 capitalize">{data.dxy?.strength}</p>
        </div>

        {/* Yield Curve */}
        <div className="rounded-lg bg-slate-800/40 border border-slate-700/30 px-3 py-2">
          <p className="text-xs text-slate-500 font-semibold mb-0.5">Yield Curve</p>
          <p className={cn('text-base font-bold tabular-nums', ycSent.color)}>
            {data.yc?.value?.toFixed(2) || '—'}
          </p>
          <p className={cn('text-xs font-medium', ycSent.color)}>{ycSent.label}</p>
          <p className="text-[10px] text-slate-600 capitalize">{data.yc?.strength}</p>
        </div>

        {/* RORO */}
        <div className="rounded-lg bg-slate-800/40 border border-slate-700/30 px-3 py-2">
          <p className="text-xs text-slate-500 font-semibold mb-0.5">RORO</p>
          <p className={cn('text-base font-bold tabular-nums', roroColor(data.roro?.regime || ''))}>
            z={data.roro?.z_score !== undefined ? (data.roro.z_score > 0 ? '+' : '') + data.roro.z_score.toFixed(2) : '—'}
          </p>
          <p className={cn('text-xs font-medium', roroColor(data.roro?.regime || ''))}>
            {(data.roro?.regime || '').replace('_', ' ').toUpperCase()}
          </p>
          <p className="text-[10px] text-slate-600">{data.roro?.direction}</p>
        </div>
      </div>

      {/* ── C: Narrative paragraphs (one per signal) ─────────────────── */}
      {data.narrative_paragraphs && data.narrative_paragraphs.length > 0 && (
        <div className="space-y-2 mb-4 pb-4 border-b border-slate-800/50">
          {data.narrative_paragraphs.map((para, i) => (
            <div key={i} className="flex gap-2 text-sm">
              <span className="shrink-0 font-semibold text-slate-500 min-w-[85px] pt-0.5">
                {paraLabels[i] || `Señal ${i + 1}`}
              </span>
              <span className="text-slate-400 leading-relaxed">{stripMd(para)}</span>
            </div>
          ))}
        </div>
      )}

      {/* ── D: Liquidity Flow ─────────────────────────────────────────── */}
      {(data.favors?.length > 0 || data.against?.length > 0) && (
        <div className="mb-4 pb-4 border-b border-slate-800/50">
          <p className="text-xs uppercase tracking-wider text-slate-600 mb-2">Flujo de Capital</p>
          <div className="space-y-1.5">
            {data.favors?.length > 0 && (
              <div className="flex items-start gap-2">
                <span className="text-xs font-semibold text-emerald-500/70 min-w-[65px] pt-0.5 flex items-center gap-1">
                  <TrendingUp className="w-3 h-3" /> Favorece
                </span>
                <div className="flex flex-wrap gap-1">
                  {data.favors.map((f, i) => (
                    <span key={i} className="px-2 py-0.5 rounded text-xs bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                      {f}
                    </span>
                  ))}
                </div>
              </div>
            )}
            {data.against?.length > 0 && (
              <div className="flex items-start gap-2">
                <span className="text-xs font-semibold text-red-500/70 min-w-[65px] pt-0.5 flex items-center gap-1">
                  <TrendingDown className="w-3 h-3" /> Presión
                </span>
                <div className="flex flex-wrap gap-1">
                  {data.against.map((a, i) => (
                    <span key={i} className="px-2 py-0.5 rounded text-xs bg-red-500/10 text-red-400 border border-red-500/20">
                      {a}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── E: Alerts ─────────────────────────────────────────────────── */}
      {data.alerts?.length > 0 && (
        <div>
          <p className="text-xs uppercase tracking-wider text-amber-600/70 mb-2 flex items-center gap-1">
            <AlertTriangle className="w-3 h-3" /> {data.alerts.length} Alerta{data.alerts.length !== 1 ? 's' : ''} Activa{data.alerts.length !== 1 ? 's' : ''}
          </p>
          <div className="space-y-1.5">
            {data.alerts.map((alert, i) => (
              <div key={i} className="flex gap-2 text-sm rounded-lg bg-amber-500/6 border border-amber-500/15 px-3 py-2">
                <ArrowRight className="w-3.5 h-3.5 text-amber-500/60 shrink-0 mt-0.5" />
                <span className="text-slate-400 leading-relaxed">{stripMd(alert)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Data freshness */}
      {data.data_line && (
        <p className="text-[10px] text-slate-700 mt-3">{data.data_line}</p>
      )}
    </GlassCard>
  )
}
