/**
 * Base Metric Card Component - Compound Component Pattern
 * Provides reusable structure for all dashboard metric cards
 */

'use client'

import { ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { Info } from 'lucide-react'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'

// ============================================================================
// Main Container
// ============================================================================

interface MetricCardProps {
  children: ReactNode
  className?: string
}

export function MetricCard({ children, className }: MetricCardProps) {
  return (
    <div className={cn(
      'rounded-xl bg-slate-900/50 backdrop-blur-md border border-slate-800/50',
      'shadow-lg shadow-slate-950/50 p-6 transition-all duration-200',
      'hover:bg-slate-800/50 hover:border-slate-700/50 hover:translate-y-[-2px]',
      className
    )}>
      {children}
    </div>
  )
}

// ============================================================================
// Header Component
// ============================================================================

interface MetricCardHeaderProps {
  title: string
  badge?: ReactNode
  tooltip?: string
  className?: string
}

function MetricCardHeader({ title, badge, tooltip, className }: MetricCardHeaderProps) {
  return (
    <div className={cn('mb-3 flex items-center justify-between', className)}>
      <div className="flex items-center gap-2">
        <h3 className="text-sm font-semibold text-zinc-100">{title}</h3>
        {tooltip && (
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger>
                <Info className="h-3.5 w-3.5 text-zinc-500" />
              </TooltipTrigger>
              <TooltipContent>
                <p className="max-w-xs text-xs">{tooltip}</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        )}
      </div>
      {badge}
    </div>
  )
}

// ============================================================================
// Body Component
// ============================================================================

interface MetricCardBodyProps {
  children: ReactNode
  className?: string
}

function MetricCardBody({ children, className }: MetricCardBodyProps) {
  return <div className={cn('space-y-2', className)}>{children}</div>
}

// ============================================================================
// Metric Row Component
// ============================================================================

interface MetricCardMetricProps {
  label: string
  value: string | ReactNode
  badge?: ReactNode
  className?: string
}

function MetricCardMetric({ label, value, badge, className }: MetricCardMetricProps) {
  return (
    <div className={cn('flex items-center justify-between text-sm', className)}>
      <span className="text-zinc-400">{label}</span>
      <div className="flex items-center gap-2">
        <span className="font-mono font-medium text-zinc-100">{value}</span>
        {badge}
      </div>
    </div>
  )
}

// ============================================================================
// Badge Component
// ============================================================================

interface MetricCardBadgeProps {
  children: ReactNode
  variant?: 'success' | 'warning' | 'danger' | 'neutral' | 'info'
  className?: string
}

function MetricCardBadge({ children, variant = 'neutral', className }: MetricCardBadgeProps) {
  const variantStyles = {
    success: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30',
    warning: 'bg-amber-500/10 text-amber-400 border-amber-500/30',
    danger: 'bg-red-500/10 text-red-400 border-red-500/30',
    neutral: 'bg-zinc-700/30 text-zinc-400 border-zinc-600/30',
    info: 'bg-blue-500/10 text-blue-400 border-blue-500/30',
  }

  return (
    <span
      className={cn(
        'inline-flex items-center rounded border px-2 py-0.5 text-xs font-semibold',
        variantStyles[variant],
        className
      )}
    >
      {children}
    </span>
  )
}

// ============================================================================
// Divider Component
// ============================================================================

interface MetricCardDividerProps {
  className?: string
}

function MetricCardDivider({ className }: MetricCardDividerProps) {
  return <div className={cn('my-3 h-px bg-zinc-800', className)} />
}

// ============================================================================
// Export Compound Component
// ============================================================================

MetricCard.Header = MetricCardHeader
MetricCard.Body = MetricCardBody
MetricCard.Metric = MetricCardMetric
MetricCard.Badge = MetricCardBadge
MetricCard.Divider = MetricCardDivider
