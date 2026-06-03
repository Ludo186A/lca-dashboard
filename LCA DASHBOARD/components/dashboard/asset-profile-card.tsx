'use client'

import { useState } from 'react'
import { ChevronDown, ChevronUp, BookOpen } from 'lucide-react'
import { cn } from '@/lib/utils'

interface AssetProfile {
  asset_name: string
  computed_at: string
  lookback_years: number
  regime_summary: string
  profile_text: string
  profile_json: Record<string, unknown>
}

interface AssetProfileCardProps {
  assetProfile: AssetProfile | null
}

function RegimeBadge({ label }: { label: string }) {
  const bull   = ['STRUCTURAL_BULL', 'MILD_BULL', 'HIGH', 'TRENDING']
  const bear   = ['STRUCTURAL_BEAR', 'MILD_BEAR', 'LOW', 'MEAN_REVERTING']
  const color  = bull.includes(label)
    ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
    : bear.includes(label)
    ? 'bg-red-500/15 text-red-400 border-red-500/30'
    : 'bg-slate-700/40 text-slate-400 border-slate-600/30'

  return (
    <span className={cn('px-2 py-0.5 rounded text-xs font-mono border', color)}>
      {label}
    </span>
  )
}

export function AssetProfileCard({ assetProfile }: AssetProfileCardProps) {
  const [expanded, setExpanded] = useState(false)

  if (!assetProfile) return null

  const badges = assetProfile.regime_summary
    ? assetProfile.regime_summary.split('|').map(s => s.trim()).filter(Boolean)
    : []

  const paragraphs = assetProfile.profile_text
    ? assetProfile.profile_text.split('\n\n').filter(Boolean)
    : []

  return (
    <div className="rounded-xl bg-slate-900/40 border border-slate-700/40 overflow-hidden">
      {/* Header — always visible */}
      <button
        onClick={() => setExpanded(v => !v)}
        className="w-full flex items-center justify-between px-4 py-3 hover:bg-slate-800/30 transition-colors"
      >
        <div className="flex items-center gap-2 text-slate-400">
          <BookOpen className="w-4 h-4 shrink-0" />
          <span className="text-xs font-semibold uppercase tracking-wider">
            Perfil Estructural
          </span>
          <span className="text-xs text-slate-600">
            base {assetProfile.lookback_years}y · {assetProfile.computed_at}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <div className="hidden sm:flex flex-wrap gap-1">
            {badges.map(b => <RegimeBadge key={b} label={b} />)}
          </div>
          {expanded
            ? <ChevronUp className="w-4 h-4 text-slate-500 shrink-0" />
            : <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
          }
        </div>
      </button>

      {/* Badges row on mobile */}
      <div className="sm:hidden flex flex-wrap gap-1 px-4 pb-2">
        {badges.map(b => <RegimeBadge key={b} label={b} />)}
      </div>

      {/* Expanded content */}
      {expanded && (
        <div className="px-4 pb-4 pt-1 border-t border-slate-700/30 space-y-3">
          {paragraphs.map((para, i) => {
            const [title, ...rest] = para.split(': ')
            const hasTitle = rest.length > 0 && title.length < 25
            return (
              <div key={i}>
                {hasTitle ? (
                  <p className="text-sm text-slate-300 leading-relaxed">
                    <span className="font-semibold text-slate-200">{title}: </span>
                    {rest.join(': ')}
                  </p>
                ) : (
                  <p className="text-sm text-slate-300 leading-relaxed">{para}</p>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
