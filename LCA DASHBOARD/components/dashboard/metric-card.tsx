'use client'

import { cn } from '@/lib/utils'
import { ArrowUp, ArrowDown, Minus, Info } from 'lucide-react'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'

interface MetricCardProps {
  title: string
  mainValue: string | number
  direction?: 'UP' | 'DOWN' | 'NEUTRAL' | null
  subtitle?: string
  tooltip?: string
  children?: React.ReactNode
  narrative?: string
  className?: string
  accentColor?: 'emerald' | 'red' | 'amber' | 'slate'
}

export function MetricCard({
  title,
  mainValue,
  direction,
  subtitle,
  tooltip,
  children,
  narrative,
  className,
  accentColor = 'slate',
}: MetricCardProps) {
  const getDirectionIcon = () => {
    if (direction === 'UP') return <ArrowUp className="w-8 h-8 text-emerald-400" />
    if (direction === 'DOWN') return <ArrowDown className="w-8 h-8 text-red-400" />
    return <Minus className="w-8 h-8 text-amber-400" />
  }

  const getValueColor = () => {
    if (accentColor === 'emerald') return 'text-emerald-400'
    if (accentColor === 'red') return 'text-red-400'
    if (accentColor === 'amber') return 'text-amber-400'
    return 'text-slate-200'
  }

  return (
    <div className={cn(
      'rounded-xl bg-slate-900/50 backdrop-blur-md border border-slate-800/50',
      'shadow-lg shadow-slate-950/50 p-6 transition-all duration-200',
      'hover:bg-slate-800/50 hover:border-slate-700/50 hover:translate-y-[-2px]',
      className
    )}>
      {/* Header with title and tooltip */}
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-400">
          {title}
        </h3>
        {tooltip && (
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <button className="text-slate-500 hover:text-slate-300 transition-colors">
                  <Info className="w-4 h-4" />
                </button>
              </TooltipTrigger>
              <TooltipContent side="top" className="max-w-xs">
                <p className="text-sm">{tooltip}</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        )}
      </div>

      {/* Main metric - large number + direction */}
      <div className="flex items-center justify-center gap-3 mb-4">
        <span className={cn('text-5xl font-bold font-mono', getValueColor())}>
          {mainValue}
        </span>
        {direction && getDirectionIcon()}
      </div>

      {/* Subtitle */}
      {subtitle && (
        <p className="text-center text-sm text-slate-400 mb-4">{subtitle}</p>
      )}

      {/* Additional content */}
      {children && <div className="space-y-3">{children}</div>}

      {/* Narrative */}
      {narrative && (
        <p className="mt-4 pt-4 border-t border-slate-800/50 text-sm text-slate-500 leading-relaxed italic">
          {narrative}
        </p>
      )}
    </div>
  )
}

// Sub-component for stat rows
interface StatRowProps {
  label: string
  value: string | number
  valueColor?: 'emerald' | 'red' | 'amber' | 'slate'
}

export function StatRow({ label, value, valueColor = 'slate' }: StatRowProps) {
  const colorClass = {
    emerald: 'text-emerald-400',
    red: 'text-red-400',
    amber: 'text-amber-400',
    slate: 'text-slate-300',
  }[valueColor]

  return (
    <div className="flex justify-between items-center py-1.5">
      <span className="text-sm text-slate-500">{label}</span>
      <span className={cn('font-mono font-medium', colorClass)}>{value}</span>
    </div>
  )
}

// Sub-component for badge/tag display
interface BadgeProps {
  label: string
  variant?: 'bullish' | 'bearish' | 'neutral' | 'warning'
}

export function MetricBadge({ label, variant = 'neutral' }: BadgeProps) {
  const variantStyles = {
    bullish: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30',
    bearish: 'bg-red-500/10 text-red-400 border-red-500/30',
    neutral: 'bg-slate-500/10 text-slate-400 border-slate-500/30',
    warning: 'bg-amber-500/10 text-amber-400 border-amber-500/30',
  }[variant]

  return (
    <span className={cn(
      'inline-block px-3 py-1 rounded-lg text-xs font-semibold border',
      variantStyles
    )}>
      {label}
    </span>
  )
}
