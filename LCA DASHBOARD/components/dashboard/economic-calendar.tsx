'use client'

import useSWR from 'swr'
import { cn } from '@/lib/utils'
import { AlertTriangle, CheckCircle, Info, Calendar } from 'lucide-react'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'

interface AnalyticalSignal {
  asset_name: string
  signal_type: string
  value: number | null
  notes: string | null
}

interface CalendarEvent {
  id: number
  event: string
  country: string
  date: string
  time: string
  affected_assets: string[]
  impact_level: 'high' | 'medium' | 'low'
  actual: number | null
  forecast: number | null
  previous: number | null
  analytical_signals: AnalyticalSignal[]
  has_signal: boolean
}

interface ApiResponse {
  events: CalendarEvent[]
  count: number
  has_finnhub: boolean
  week_range: { from: string; to: string }
}

interface EconomicCalendarProps {
  className?: string
  compact?: boolean
}

const fetcher = (url: string) => fetch(url).then(r => r.json())

const SIGNAL_BADGE: Record<string, { label: string; cls: string }> = {
  EV_VOL_SPIKE:  { label: 'VOL SPIKE',  cls: 'bg-red-500/20 text-red-400 border-red-500/30' },
  EV_FADE_BIAS:  { label: 'FADE BIAS',  cls: 'bg-amber-500/20 text-amber-400 border-amber-500/30' },
  EV_DRIFT_BULL: { label: 'DRIFT ▲',    cls: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' },
  EV_DRIFT_BEAR: { label: 'DRIFT ▼',    cls: 'bg-red-500/20 text-red-400 border-red-500/30' },
}

const DAY_NAMES: Record<number, string> = { 1: 'Lunes', 2: 'Martes', 3: 'Miércoles', 4: 'Jueves', 5: 'Viernes', 6: 'Sábado', 0: 'Domingo' }

function formatDay(dateStr: string): string {
  const d = new Date(dateStr + 'T12:00:00Z')
  const day = DAY_NAMES[d.getUTCDay()] ?? dateStr
  const dd = String(d.getUTCDate()).padStart(2, '0')
  const mm = String(d.getUTCMonth() + 1).padStart(2, '0')
  return `${day} ${dd}/${mm}`
}

function isToday(dateStr: string): boolean {
  return dateStr === new Date().toISOString().slice(0, 10)
}

function isFuture(dateStr: string): boolean {
  return dateStr >= new Date().toISOString().slice(0, 10)
}

function isWithin2Days(dateStr: string): boolean {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const cutoff = new Date(today)
  cutoff.setDate(today.getDate() + 3)
  const [y, m, day] = dateStr.split('-').map(Number)
  const d = new Date(y, m - 1, day)
  return d >= today && d < cutoff
}

export function EconomicCalendar({ className, compact = false }: EconomicCalendarProps) {
  const { data, isLoading } = useSWR<ApiResponse>(
    '/api/economic-events',
    fetcher,
    { refreshInterval: 3600000 }
  )

  const allEvents   = data?.events ?? []
  const weekRange   = data?.week_range
  const hasFinnhub  = data?.has_finnhub ?? false

  // Only show events from today + next 2 days
  const visibleEvents  = allEvents.filter(e => isWithin2Days(e.date))
  const highCount      = visibleEvents.filter(e => e.impact_level === 'high').length
  const signalCount    = visibleEvents.filter(e => e.has_signal).length
  const todayEvents    = visibleEvents.filter(e => isToday(e.date))
  const futureEvents   = visibleEvents.filter(e => isFuture(e.date))

  // Group only visible events by date
  const byDate = new Map<string, CalendarEvent[]>()
  for (const ev of visibleEvents) {
    if (!byDate.has(ev.date)) byDate.set(ev.date, [])
    byDate.get(ev.date)!.push(ev)
  }
  const sortedDates = [...byDate.keys()].sort()

  const maxDays = compact ? 2 : sortedDates.length

  return (
    <div className={cn(
      'rounded-xl bg-slate-900/50 backdrop-blur-md border border-slate-800/50',
      'shadow-lg shadow-slate-950/50 p-6 transition-all duration-200',
      'hover:bg-slate-800/50 hover:border-slate-700/50',
      className
    )}>

      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-400">
            Calendario Económico
          </h3>
          {weekRange && (
            <span className="text-xs text-slate-600">{weekRange.from} – {weekRange.to}</span>
          )}
        </div>
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <button className="text-slate-500 hover:text-slate-300 transition-colors">
                <Info className="w-4 h-4" />
              </button>
            </TooltipTrigger>
            <TooltipContent side="top" className="max-w-xs">
              <p className="text-sm">
                Eventos HIGH impact esta semana que afectan tus assets.
                Badges analíticos (FADE/VOL) aparecen cuando hay historial estadístico en el sistema.
              </p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>

      {/* Summary row */}
      {!isLoading && (
        <div className="flex items-center gap-4 mb-4">
          <div className="flex items-center gap-2">
            <span className={cn(
              'text-4xl font-bold font-mono',
              highCount > 0 ? 'text-amber-400' : 'text-emerald-400'
            )}>
              {futureEvents.length}
            </span>
            {highCount > 0
              ? <AlertTriangle className="w-6 h-6 text-amber-400" />
              : <CheckCircle className="w-6 h-6 text-emerald-400" />
            }
          </div>
          <div className="flex flex-col gap-0.5 text-xs text-slate-500">
            <span>eventos esta semana</span>
            {todayEvents.length > 0 && (
              <span className="text-amber-400 font-semibold">{todayEvents.length} hoy</span>
            )}
            {signalCount > 0 && (
              <span className="text-slate-400">{signalCount} con señal analítica</span>
            )}
          </div>
          {!hasFinnhub && (
            <span className="ml-auto text-xs text-slate-600 italic">sin API key</span>
          )}
        </div>
      )}

      {/* Events or skeleton */}
      {isLoading ? (
        <div className="space-y-2 animate-pulse">
          {[1,2,3].map(i => <div key={i} className="h-12 bg-slate-800/30 rounded-lg" />)}
        </div>
      ) : visibleEvents.length === 0 ? (
        <div className="text-center py-6">
          <Calendar className="w-8 h-8 text-slate-600 mx-auto mb-2" />
          <p className="text-sm text-slate-400">Sin eventos HIGH impact en las próximas 48h</p>
          {!hasFinnhub && (
            <p className="text-xs text-slate-600 mt-1">Configurar FINNHUB_API_KEY en .env</p>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {sortedDates.slice(0, maxDays).map(date => {
            const dayEvents = byDate.get(date)!
            const isCurrentDay = isToday(date)
            const isPast = date < new Date().toISOString().slice(0, 10)

            return (
              <div key={date}>
                {/* Day header */}
                <div className={cn(
                  'flex items-center gap-2 mb-2',
                )}>
                  <span className={cn(
                    'text-xs font-bold uppercase tracking-wider',
                    isCurrentDay ? 'text-amber-400' : isPast ? 'text-slate-600' : 'text-slate-400'
                  )}>
                    {formatDay(date)}
                  </span>
                  {isCurrentDay && (
                    <span className="text-xs bg-amber-500/20 text-amber-400 px-1.5 py-0.5 rounded font-semibold">HOY</span>
                  )}
                  <div className="flex-1 h-px bg-slate-800" />
                </div>

                {/* Events for this day */}
                <div className="space-y-2">
                  {dayEvents.map(ev => (
                    <div
                      key={ev.id}
                      className={cn(
                        'p-3 rounded-lg border transition-colors',
                        isCurrentDay
                          ? 'bg-amber-500/5 border-amber-500/20'
                          : isPast
                          ? 'bg-slate-800/15 border-slate-800/30 opacity-60'
                          : 'bg-slate-800/30 border-slate-700/30'
                      )}
                    >
                      {/* Event name + time + country */}
                      <div className="flex items-start justify-between gap-2 mb-1.5">
                        <div className="flex-1 min-w-0">
                          <span className="text-sm font-medium text-slate-200 leading-tight block truncate">
                            {ev.event}
                          </span>
                          <span className="text-xs text-slate-500">
                            {ev.country} · {ev.time} UTC
                          </span>
                        </div>
                        <div className="flex flex-col items-end gap-1 shrink-0">
                          {/* Impact badge */}
                          <span className={cn(
                            'text-xs font-semibold px-1.5 py-0.5 rounded border',
                            ev.impact_level === 'high'
                              ? 'bg-red-500/15 text-red-400 border-red-500/25'
                              : 'bg-orange-500/10 text-orange-400 border-orange-500/20'
                          )}>
                            {ev.impact_level === 'high' ? '🔴 HIGH' : '🟡 MED'}
                          </span>
                          {/* Forecast vs previous */}
                          {ev.forecast !== null && (
                            <span className="text-xs text-slate-500">
                              Est: <span className="text-slate-300">{ev.forecast}</span>
                              {ev.previous !== null && <> · Prev: {ev.previous}</>}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Affected assets (compact) */}
                      <div className="flex flex-wrap gap-1 mb-1.5">
                        {ev.affected_assets.slice(0, 5).map(a => (
                          <span key={a} className="text-xs bg-slate-700/40 text-slate-400 px-1.5 py-0.5 rounded">
                            {a.replace(/_/g, ' ')}
                          </span>
                        ))}
                        {ev.affected_assets.length > 5 && (
                          <span className="text-xs text-slate-600">+{ev.affected_assets.length - 5}</span>
                        )}
                      </div>

                      {/* Analytical signal badges */}
                      {ev.has_signal && (
                        <div className="flex flex-wrap gap-1 pt-1 border-t border-slate-700/20">
                          {ev.analytical_signals.slice(0, 3).map((sig, i) => {
                            const badge = SIGNAL_BADGE[sig.signal_type]
                            return badge ? (
                              <TooltipProvider key={i}>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <span className={cn(
                                      'text-xs font-semibold px-2 py-0.5 rounded border cursor-default',
                                      badge.cls
                                    )}>
                                      {sig.asset_name.replace(/_/g, ' ')} · {badge.label}
                                    </span>
                                  </TooltipTrigger>
                                  <TooltipContent side="top" className="max-w-xs">
                                    <p className="text-xs">{sig.notes ?? badge.label}</p>
                                  </TooltipContent>
                                </Tooltip>
                              </TooltipProvider>
                            ) : null
                          })}
                          {ev.analytical_signals.length > 3 && (
                            <span className="text-xs text-slate-600 py-0.5">
                              +{ev.analytical_signals.length - 3} más
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Footer narrative */}
      {!isLoading && visibleEvents.length > 0 && (
        <p className="mt-4 pt-4 border-t border-slate-800/50 text-xs text-slate-500 leading-relaxed italic">
          {todayEvents.length > 0
            ? `${todayEvents.length} evento${todayEvents.length > 1 ? 's' : ''} hoy — ajustar stops antes de publicación.`
            : 'Revisar confluencias antes de abrir posiciones en assets afectados.'
          }
          {signalCount > 0 && ` ${signalCount} eventos con señal analítica histórica activa.`}
        </p>
      )}
    </div>
  )
}
