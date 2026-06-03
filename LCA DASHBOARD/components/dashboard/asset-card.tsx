'use client'

import Link from 'next/link'
import { cn } from '@/lib/utils'
import type { AssetWithScore } from '@/lib/db'

interface AssetCardProps {
  asset: AssetWithScore
}

const MODULE_KEYS = ['cot', 'val', 'trend', 'vp', 'sd', 'seas'] as const
const MODULE_LABELS: Record<string, string> = {
  cot: 'COT',
  val: 'VAL',
  trend: 'TREND',
  vp: 'VP',
  sd: 'S&D',
  seas: 'SEAS'
}

export function AssetCard({ asset }: AssetCardProps) {
  const scoreTotal = Number(asset.score_total) || 0
  const activeModules = asset.active_modules || []
  
  const getConvictionColor = () => {
    switch (asset.conviction_label) {
      case 'HIGH_CONVICTION':
        return 'bg-emerald-500/10 text-emerald-500 border-emerald-500/30'
      case 'MODERATE':
        return 'bg-yellow-500/10 text-yellow-500 border-yellow-500/30'
      case 'LOW':
        return 'bg-orange-500/10 text-orange-500 border-orange-500/30'
      default:
        return 'bg-zinc-500/10 text-zinc-400 border-zinc-500/30'
    }
  }

  const getDirectionColor = () => {
    switch (asset.dominant_direction) {
      case 'BULL':
        return 'text-emerald-500'
      case 'BEAR':
        return 'text-red-500'
      default:
        return 'text-yellow-500'
    }
  }

  const getDirectionIcon = () => {
    switch (asset.dominant_direction) {
      case 'BULL':
        return '↑'
      case 'BEAR':
        return '↓'
      default:
        return '↔'
    }
  }

  const getScoreBarColor = () => {
    if (scoreTotal >= 70) return 'bg-emerald-500'
    if (scoreTotal >= 50) return 'bg-yellow-500'
    if (scoreTotal >= 30) return 'bg-orange-500'
    return 'bg-zinc-500'
  }

  const formatConvictionLabel = () => {
    return asset.conviction_label.replace('_', ' ')
  }

  return (
    <Link href={`/dashboard/asset/${encodeURIComponent(asset.asset_name)}`}>
      <div className="group rounded-lg bg-card border border-border p-4 hover:border-primary/50 hover:bg-card/80 transition-all cursor-pointer">
        <div className="flex items-start justify-between mb-3">
          <div>
            <h3 className="font-semibold text-foreground group-hover:text-primary transition-colors">
              {asset.asset_name.replace(/_/g, ' ')}
            </h3>
            <span className="text-xs text-muted-foreground capitalize">{asset.asset_category}</span>
          </div>
          <span className={cn('text-2xl font-bold', getDirectionColor())}>
            {getDirectionIcon()}
          </span>
        </div>

        <div className="mb-3">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs text-muted-foreground">Score</span>
            <span className="text-sm font-mono font-semibold">{scoreTotal.toFixed(0)}</span>
          </div>
          <div className="h-1.5 bg-secondary rounded-full overflow-hidden">
            <div 
              className={cn('h-full transition-all', getScoreBarColor())}
              style={{ width: `${scoreTotal}%` }}
            />
          </div>
        </div>

        <div className="flex items-center justify-between mb-3">
          <span className={cn(
            'text-xs font-medium px-2 py-0.5 rounded border',
            getConvictionColor()
          )}>
            {formatConvictionLabel()}
          </span>
          <span className={cn('text-sm font-medium', getDirectionColor())}>
            {asset.dominant_direction}
          </span>
        </div>

        {/* Active Modules Dots */}
        <div className="flex items-center justify-center gap-1.5 pt-2 border-t border-border">
          {MODULE_KEYS.map(key => {
            const isActive = activeModules.includes(key)
            return (
              <div
                key={key}
                title={`${MODULE_LABELS[key]}${isActive ? ' (Active Edge)' : ''}`}
                className={cn(
                  'w-2 h-2 rounded-full transition-colors',
                  isActive ? 'bg-primary' : 'bg-muted-foreground/30'
                )}
              />
            )
          })}
        </div>
      </div>
    </Link>
  )
}
