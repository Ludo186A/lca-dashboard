'use client'

import { useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ChevronDown, ChevronUp } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { Signal } from '@/lib/db'

interface ActiveEdgesProps {
  signals: Signal[]
}

function formatSignalName(signalType: string): string {
  // edge_cot_commercial_extreme → COT Commercial Extreme
  return signalType
    .replace('edge_', '')
    .split('_')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}

function getDirectionFromNotes(notes: string): 'BULL' | 'BEAR' | null {
  const upperNotes = notes.toUpperCase()
  if (upperNotes.includes('BULL') || upperNotes.includes('LONG') || upperNotes.includes('BUY')) {
    return 'BULL'
  }
  if (upperNotes.includes('BEAR') || upperNotes.includes('SHORT') || upperNotes.includes('SELL')) {
    return 'BEAR'
  }
  return null
}

export function ActiveEdges({ signals }: ActiveEdgesProps) {
  const [expandedId, setExpandedId] = useState<number | null>(null)
  
  // Filter for edge signals
  const edgeSignals = signals
    .filter(s => s.signal_type.startsWith('edge_'))
    .sort((a, b) => Number(b.value) - Number(a.value))

  if (edgeSignals.length === 0) {
    return (
      <div className="rounded-lg bg-card border border-border p-4">
        <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-3">
          Active Edges
        </h3>
        <p className="text-sm text-muted-foreground">No active edge signals today</p>
      </div>
    )
  }

  return (
    <div className="rounded-lg bg-card border border-border p-4">
      <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-3">
        Active Edges ({edgeSignals.length})
      </h3>
      <div className="space-y-2">
        {edgeSignals.map(signal => {
          const direction = getDirectionFromNotes(signal.notes ?? '')
          const isExpanded = expandedId === signal.id
          const winRate = Number(signal.value)
          
          return (
            <div 
              key={signal.id}
              className="rounded border border-border p-3 space-y-2"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium">
                    {formatSignalName(signal.signal_type)}
                  </span>
                  {direction && (
                    <Badge 
                      variant="outline" 
                      className={cn(
                        'text-xs',
                        direction === 'BULL' 
                          ? 'border-emerald-500/30 text-emerald-500' 
                          : 'border-red-500/30 text-red-500'
                      )}
                    >
                      {direction}
                    </Badge>
                  )}
                </div>
                <Badge variant="secondary" className="font-mono text-xs">
                  {winRate.toFixed(0)}% WR
                </Badge>
              </div>
              
              {signal.notes && (
                <div>
                  <p className={cn(
                    'text-xs text-muted-foreground',
                    !isExpanded && 'line-clamp-2'
                  )}>
                    {signal.notes}
                  </p>
                  {signal.notes.length > 100 && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-6 px-2 mt-1 text-xs"
                      onClick={() => setExpandedId(isExpanded ? null : signal.id)}
                    >
                      {isExpanded ? (
                        <>Show less <ChevronUp className="w-3 h-3 ml-1" /></>
                      ) : (
                        <>Show more <ChevronDown className="w-3 h-3 ml-1" /></>
                      )}
                    </Button>
                  )}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
