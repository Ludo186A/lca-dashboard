'use client'

import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { GripVertical } from 'lucide-react'
import Link from 'next/link'
import { cn } from '@/lib/utils'
import type { AssetWithScore } from '@/lib/db'
import type { Setup } from '@/components/dashboard/active-setups-card'
import { PLAYBOOK_LABELS } from '@/components/dashboard/active-setups-card'

interface AssetListRowProps {
  asset: AssetWithScore
  rank: number
  bestSetup?: Setup
}

export function AssetListRow({ asset, rank, bestSetup }: AssetListRowProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: asset.asset_id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  const scoreTotal = Number(asset.score_total) || 0
  
  const getScoreColor = () => {
    if (scoreTotal >= 70) return 'bg-emerald-500'
    if (scoreTotal >= 50) return 'bg-amber-500'
    if (scoreTotal >= 30) return 'bg-orange-500'
    return 'bg-slate-500'
  }

  const getScoreBgColor = () => {
    if (scoreTotal >= 70) return 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20'
    if (scoreTotal >= 50) return 'bg-amber-500/10 text-amber-500 border-amber-500/20'
    if (scoreTotal >= 30) return 'bg-orange-500/10 text-orange-500 border-orange-500/20'
    return 'bg-slate-500/10 text-slate-400 border-slate-500/20'
  }

  const getConvictionBadge = () => {
    const conv = asset.conviction || 'NONE'
    switch (conv) {
      case 'HIGH_CONVICTION':
        return { text: 'HIGH', style: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' }
      case 'MODERATE':
        return { text: 'MOD', style: 'bg-amber-500/20 text-amber-400 border-amber-500/30' }
      case 'LOW':
        return { text: 'LOW', style: 'bg-orange-500/20 text-orange-400 border-orange-500/30' }
      default:
        return { text: '—', style: 'bg-slate-500/20 text-slate-400 border-slate-500/30' }
    }
  }

  const getDirectionIcon = () => {
    const dir = asset.directional_bias || 'NEUTRAL'
    switch (dir) {
      case 'BULL':
        return <span className="text-emerald-500 font-bold">↑</span>
      case 'BEAR':
        return <span className="text-red-500 font-bold">↓</span>
      default:
        return <span className="text-amber-500">↔</span>
    }
  }

  // Module indicators (dots)
  const modules = asset.active_modules || []
  const moduleColors = {
    cot: 'bg-blue-500',
    valuation: 'bg-purple-500',
    seasonality: 'bg-amber-500',
    trend: 'bg-emerald-500',
    sd: 'bg-red-500',
    vp: 'bg-cyan-500',
  }

  const conviction = getConvictionBadge()

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        'group relative flex items-center gap-4 px-4 py-3 rounded-lg',
        'bg-slate-900/30 border border-slate-800/30 backdrop-blur-sm',
        'hover:bg-slate-800/50 hover:border-slate-700/50 transition-all duration-200',
        isDragging && 'opacity-50 z-50'
      )}
    >
      {/* Drag handle */}
      <div
        {...attributes}
        {...listeners}
        className="cursor-grab active:cursor-grabbing p-1 -ml-2 opacity-0 group-hover:opacity-50 hover:opacity-100 transition-opacity"
      >
        <GripVertical className="w-4 h-4 text-slate-500" />
      </div>

      {/* Rank */}
      <span className="w-6 text-sm font-mono text-slate-500">#{rank}</span>

      {/* Asset name - clickable */}
      <Link 
        href={`/dashboard/asset/${encodeURIComponent(asset.asset_name)}`}
        className="flex-1 min-w-0 flex items-center gap-2"
      >
        <span className="font-semibold text-foreground hover:text-emerald-400 transition-colors">
          {asset.asset_name.replace(/_/g, ' ')}
        </span>
        <span className="text-xs text-slate-500 capitalize">{asset.asset_category}</span>
        {bestSetup && (
          <span className={cn(
            'flex items-center gap-1 px-2 py-0.5 rounded border text-[10px] font-bold whitespace-nowrap',
            bestSetup.setup_stage === 'HOT'
              ? 'bg-orange-500/20 text-orange-400 border-orange-500/40'
              : bestSetup.setup_stage === 'CONFIRMED'
              ? 'bg-sky-500/20 text-sky-400 border-sky-500/30'
              : 'bg-slate-500/15 text-slate-400 border-slate-600/30'
          )}>
            {bestSetup.setup_stage === 'HOT' ? '🔥' : '⚡'}
            {bestSetup.setup_stage ?? 'FORMING'}
            <span className="opacity-60">·</span>
            {PLAYBOOK_LABELS[bestSetup.playbook_id] ?? bestSetup.playbook_id}
          </span>
        )}
      </Link>

      {/* Score badge */}
      <div className={cn(
        'px-3 py-1 rounded-lg border font-mono text-sm font-bold',
        getScoreBgColor()
      )}>
        {scoreTotal.toFixed(0)}
      </div>

      {/* Score mini bar */}
      <div className="w-20 h-1.5 bg-slate-800 rounded-full overflow-hidden hidden sm:block">
        <div 
          className={cn('h-full rounded-full score-bar-fill', getScoreColor())}
          style={{ width: `${scoreTotal}%` }}
        />
      </div>

      {/* Conviction */}
      <span className={cn(
        'px-2 py-0.5 rounded border text-xs font-medium hidden md:inline-block',
        conviction.style
      )}>
        {conviction.text}
      </span>

      {/* Direction */}
      <span className="text-lg w-6 text-center">{getDirectionIcon()}</span>

      {/* Module dots */}
      <div className="flex items-center gap-1 hidden lg:flex">
        {Object.entries(moduleColors).map(([key, color]) => (
          <div
            key={key}
            className={cn(
              'w-2 h-2 rounded-full transition-all',
              modules.includes(key) ? color : 'bg-slate-700'
            )}
            title={key.toUpperCase()}
          />
        ))}
      </div>
    </div>
  )
}
