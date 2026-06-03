'use client'

import { cn } from '@/lib/utils'
import { forwardRef } from 'react'

interface GlassCardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'elevated' | 'subtle'
  hover?: boolean
}

const GlassCard = forwardRef<HTMLDivElement, GlassCardProps>(
  ({ className, variant = 'default', hover = false, children, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={cn(
          'rounded-xl backdrop-blur-md border transition-all duration-200',
          {
            'bg-slate-900/50 border-slate-800/50 shadow-lg shadow-slate-950/50': variant === 'default',
            'bg-slate-900/60 border-slate-700/50 shadow-xl shadow-slate-950/60': variant === 'elevated',
            'bg-slate-900/30 border-slate-800/30': variant === 'subtle',
          },
          hover && 'hover:bg-slate-800/50 hover:border-slate-700/50 cursor-pointer',
          className
        )}
        {...props}
      >
        {children}
      </div>
    )
  }
)

GlassCard.displayName = 'GlassCard'

export { GlassCard }
