'use client'

import { cn } from '@/lib/utils'

interface SectionDividerProps {
  label: string
  className?: string
}

export function SectionDivider({ label, className }: SectionDividerProps) {
  return (
    <div className={cn('relative py-6', className)}>
      <div className="absolute inset-0 flex items-center">
        <div className="w-full border-t border-slate-800/50" />
      </div>
      <div className="relative flex justify-center">
        <span className="px-4 bg-background text-xs font-semibold uppercase tracking-widest text-slate-500">
          {label}
        </span>
      </div>
    </div>
  )
}
