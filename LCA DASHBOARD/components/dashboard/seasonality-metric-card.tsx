'use client'

import { useState, useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { cn } from '@/lib/utils'
import { Info, TrendingUp, TrendingDown, Minus, Calendar, AlertTriangle, BarChart2, X } from 'lucide-react'
import type { Seasonality, SeasonalityWeekly, SeasonalityDaily, Score, SeasonalIntelligence, CriticalDate, YearClassification } from '@/lib/db'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'

const MONTH_NAMES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']
const MONTH_NAMES_EN: Record<string, number> = {
  Jan: 1, Feb: 2, Mar: 3, Apr: 4, May: 5, Jun: 6,
  Jul: 7, Aug: 8, Sep: 9, Oct: 10, Nov: 11, Dec: 12,
}

interface SeasonalityMetricCardProps {
  seasonality: Seasonality[]
  seasonalityWeekly?: SeasonalityWeekly[]
  seasonalityDaily?: SeasonalityDaily[]
  score?: Score | null
  intelligence?: SeasonalIntelligence[]
  criticalDates?: CriticalDate[]
  yearClass?: YearClassification | null
  assetName?: string
  className?: string
}

function parseAlertDate(alertDateStr: string): Date | null {
  try {
    const parts = alertDateStr.trim().split(' ')
    if (parts.length < 2) return null
    const month = MONTH_NAMES_EN[parts[0]]
    const day = parseInt(parts[1])
    if (!month || isNaN(day)) return null
    const year = new Date().getFullYear()
    return new Date(year, month - 1, day)
  } catch { return null }
}

function daysUntil(d: Date): number {
  const now = new Date()
  now.setHours(0, 0, 0, 0)
  return Math.round((d.getTime() - now.getTime()) / 86400000)
}

const CHART_TYPES = [
  { key: 'seasonal_main',          label: 'Seasonal Curve' },
  { key: 'seasonal_tendency',      label: 'Monthly Tendency' },
  { key: 'volatility_seasonality', label: 'Volatility' },
]

const DAY_NAMES = ['Lun', 'Mar', 'Mie', 'Jue', 'Vie']
const DAY_NAMES_FULL = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes']

export function SeasonalityMetricCard({
  seasonality, seasonalityWeekly = [], seasonalityDaily = [], score, intelligence = [], criticalDates = [], yearClass, assetName, className
}: SeasonalityMetricCardProps) {
  const [window, setWindow] = useState<5 | 15>(15)
  const [showCharts, setShowCharts] = useState(false)
  const [activeChart, setActiveChart] = useState(0)
  const currentMonth = new Date().getMonth() + 1
  const currentWeek = Math.ceil((new Date().getTime() - new Date(new Date().getFullYear(), 0, 1).getTime()) / 604800000)
  const currentDayOfWeek = new Date().getDay() // 0=Sun, 1=Mon, ..., 6=Sat (trading days: 1-5)

  // Prepare data based on active tab
  const monthlyData = MONTH_NAMES.map((name, index) => {
    const monthNum = index + 1
    const data15 = seasonality.find(s => s.month === monthNum && s.window_years === 15)
    const data5  = seasonality.find(s => s.month === monthNum && s.window_years === 5)
    const active = window === 15 ? data15 : data5
    const upFreq = active?.up_frequency_pct != null ? Number(active.up_frequency_pct) : 50
    const avgReturn = Number(active?.avg_return) || 0
    const conf = active?.confidence_level || 'WEAK'
    const sampleSize = active?.sample_size ?? null
    return { month: name, monthNum, upFreq, avgReturn, conf, sampleSize, isBullish: upFreq > 50, isCurrentMonth: monthNum === currentMonth }
  })

  // Weekly data (52 weeks)
  const weeklyData = Array.from({ length: 53 }, (_, i) => {
    const weekNum = i + 1
    const data15 = seasonalityWeekly.find(s => s.week === weekNum && s.window_years === 15)
    const data5  = seasonalityWeekly.find(s => s.week === weekNum && s.window_years === 5)
    const active = window === 15 ? data15 : data5
    const upFreq = active?.up_frequency_pct != null ? Number(active.up_frequency_pct) : 50
    const avgReturn = Number(active?.avg_return) || 0
    const conf = active?.confidence_level || 'WEAK'
    const sampleSize = active?.sample_size ?? null
    const label = weekNum % 4 === 1 ? `S${weekNum}` : '' // Show label every 4 weeks
    return { week: weekNum, label, upFreq, avgReturn, conf, sampleSize, isBullish: upFreq > 50, isCurrentWeek: weekNum === currentWeek }
  }).filter(d => d.upFreq !== 50 || d.sampleSize !== null) // Filter out weeks with no data

  // Daily data (Mon-Fri, days 1-5)
  const dailyData = DAY_NAMES.map((name, index) => {
    const dayNum = index + 1 // 1=Mon, 5=Fri
    const data15 = seasonalityDaily.find(s => s.day_of_week === dayNum && s.window_years === 15)
    const data5  = seasonalityDaily.find(s => s.day_of_week === dayNum && s.window_years === 5)
    const active = window === 15 ? data15 : data5
    const upFreq = active?.up_frequency_pct != null ? Number(active.up_frequency_pct) : 50
    const avgReturn = Number(active?.avg_return) || 0
    const conf = active?.confidence_level || 'WEAK'
    const sampleSize = active?.sample_size ?? null
    return { day: name, dayNum, upFreq, avgReturn, conf, sampleSize, isBullish: upFreq > 50, isCurrentDay: dayNum === currentDayOfWeek }
  })

  // Current period data based on active tab
  const curMonth5  = seasonality.find(s => s.month === currentMonth && s.window_years === 5)
  const curMonth15 = seasonality.find(s => s.month === currentMonth && s.window_years === 15)
  const curWeek5   = seasonalityWeekly.find(s => s.week === currentWeek && s.window_years === 5)
  const curWeek15  = seasonalityWeekly.find(s => s.week === currentWeek && s.window_years === 15)
  const curDay5    = seasonalityDaily.find(s => s.day_of_week === currentDayOfWeek && s.window_years === 5)
  const curDay15   = seasonalityDaily.find(s => s.day_of_week === currentDayOfWeek && s.window_years === 15)
  
  // Current period data for all three timeframes
  const currentMonthData = window === 15 ? curMonth15 : curMonth5
  const currentWeekData = window === 15 ? curWeek15 : curWeek5
  const currentDayData = window === 15 ? curDay15 : curDay5
  
  // Use monthly as primary for the header percentage
  const currentUpFreq = Number(currentMonthData?.up_frequency_pct) || 50
  const currentConf = currentMonthData?.confidence_level || 'WEAK'

  const seasDir = (score?.seas_direction ?? '').toUpperCase()
  const isBullishSeas = seasDir === 'BULL' || seasDir === 'LONG' || (!seasDir && currentUpFreq > 50)
  const seasScore = Number(score?.score_seasonality) || 0

  const confColor = (c: string) => {
    if (c?.includes('STRONG') || c?.includes('HIGH')) return 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30'
    if (c?.includes('MODERATE')) return 'text-amber-400 bg-amber-500/10 border-amber-500/30'
    return 'text-slate-400 bg-slate-500/10 border-slate-500/30'
  }

  // Check for active SEAS_RUN signals from fact_signals
  const activeSeasRun = score?.narrative && typeof score.narrative === 'object' && 
    (score.narrative as Record<string, string>)?.seasonality?.includes('Run') ? 
    (score.narrative as Record<string, string>).seasonality : null

  // Only SR-type signals (Seasonal Runs) — MONTHLY signals duplicate Critical Dates info
  const activeSRSignals = intelligence.filter(sig => {
    if (!sig.type.startsWith('SR')) return false
    const d = parseAlertDate(sig.alert_date)
    if (!d) return false
    const days = daysUntil(d)
    return days >= -14 && days <= 45
  })

  const upcomingCritical = criticalDates.filter(cd => {
    if (cd.period_type === 'WEEKLY') return Math.abs(cd.period - currentWeek) <= 3
    if (cd.period_type === 'MONTHLY') return Math.abs(cd.period - currentMonth) <= 1
    return false
  })

  return (
    <>
    <div className={cn(
      'rounded-xl bg-slate-900/50 backdrop-blur-md border border-slate-800/50',
      'shadow-lg shadow-slate-950/50 p-6 transition-all duration-200',
      'hover:bg-slate-800/50 hover:border-slate-700/50 hover:translate-y-[-2px]',
      className
    )}>

      {/* ── HEADER ── */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-400">Seasonality</h3>
          {seasScore > 0 && (
            <span className="text-xs font-mono text-slate-500">+{seasScore.toFixed(1)}pts</span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {/* Charts button — opens lightbox modal */}
          {assetName && (
            <button
              onClick={() => { setShowCharts(true); setActiveChart(0) }}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white border border-indigo-500 hover:border-indigo-400 transition-colors shadow-sm shadow-indigo-900/40"
            >
              <BarChart2 className="w-3.5 h-3.5" />
              Charts
            </button>
          )}
          {/* Direction badge */}
          <span className={cn(
            'px-2 py-0.5 rounded text-xs font-bold border',
            isBullishSeas ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30' : 'text-red-400 bg-red-500/10 border-red-500/30'
          )}>
            {isBullishSeas ? '▲ BULL' : '▼ BEAR'}
          </span>
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <button className="text-slate-500 hover:text-slate-300 transition-colors">
                  <Info className="w-4 h-4" />
                </button>
              </TooltipTrigger>
              <TooltipContent side="top" className="max-w-sm">
                <p className="text-xs font-semibold mb-1">Análisis de Estacionalidad</p>
                <ul className="text-xs text-slate-400 space-y-1">
                  <li><span className="text-white">Barras:</span> % de años que el mes cerró en positivo. Centro = 50% (neutral).</li>
                  <li><span className="text-white">5Y / 15Y:</span> ventana de análisis. 5Y = más reciente, 15Y = más histórico.</li>
                  <li><span className="text-emerald-400">─ ─ ≥70%:</span> Seasonal Run fuerte alcista</li>
                  <li><span className="text-emerald-400/60">─ ─ ≥59%:</span> Seasonal Run moderado alcista</li>
                  <li><span className="text-red-400/60">─ ─ ≤41%:</span> Seasonal Run moderado bajista</li>
                  <li><span className="text-red-400">─ ─ ≤30%:</span> Seasonal Run fuerte bajista</li>
                  <li><span className="text-white">DÉBIL/MODERADO/FUERTE:</span> confianza estadística del patrón (hover sobre el badge para más detalle)</li>
                </ul>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
      </div>

      {/* ── TOGGLE 5Y/15Y ── */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className={cn('text-3xl font-bold font-mono', isBullishSeas ? 'text-emerald-400' : 'text-red-400')}>
            {currentUpFreq.toFixed(0)}%
          </span>
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <span className={cn('px-1.5 py-0.5 rounded text-[10px] font-semibold border cursor-help', confColor(currentConf))}>
                  {currentConf === 'STRONG' ? 'FUERTE' : currentConf === 'MODERATE' ? 'MODERADO' : 'DÉBIL'}
                </span>
              </TooltipTrigger>
              <TooltipContent side="top" className="max-w-xs">
                <p className="text-xs font-semibold mb-1">Confianza estadística del patrón</p>
                <p className="text-xs text-slate-400">Mide cuán consistente es el patrón estacional a lo largo de los años analizados.</p>
                <ul className="text-xs mt-1 space-y-0.5">
                  <li><span className="text-emerald-400 font-semibold">FUERTE:</span> frecuencia ≥70% o ≤30%</li>
                  <li><span className="text-amber-400 font-semibold">MODERADO:</span> frecuencia 59-69% o 31-41%</li>
                  <li><span className="text-slate-400 font-semibold">DÉBIL:</span> frecuencia 42-58% — sin sesgo claro</li>
                </ul>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
        {/* 5Y / 15Y toggle */}
        <div className="flex rounded-lg overflow-hidden border border-slate-700/60 text-xs">
          {([5, 15] as const).map(w => (
            <button
              key={w}
              onClick={() => setWindow(w)}
              className={cn(
                'px-3 py-1 font-semibold transition-colors',
                window === w ? 'bg-slate-700 text-white' : 'text-slate-500 hover:text-slate-300'
              )}
            >
              {w}Y
            </button>
          ))}
        </div>
      </div>

      {/* ── GRÁFICO MENSUAL ── */}
      <div className="mb-4">
        <p className="text-xs text-slate-500 mb-1">Mensual (12 meses)</p>
        <div className="relative h-28 w-full">
          <div className="absolute left-0 top-0 bottom-0 w-7 flex flex-col justify-between text-[9px] text-slate-600 py-1">
            <span>100%</span>
            <span>50%</span>
            <span className="font-bold">0</span>
            <span>50%</span>
            <span>100%</span>
          </div>
          <div className="ml-7 h-full relative">
            <div className="absolute inset-0">
              <div className="absolute top-1/2 left-0 right-0 border-t-2 border-slate-500" />
              <div className="absolute left-0 right-0 border-t border-dashed border-emerald-500/70" style={{ top: '15%' }} />
              <div className="absolute left-0 right-0 border-t border-dashed border-emerald-500/35" style={{ top: '20.5%' }} />
              <div className="absolute left-0 right-0 border-t border-dashed border-red-500/35" style={{ top: '70.5%' }} />
              <div className="absolute left-0 right-0 border-t border-dashed border-red-500/70" style={{ top: '65%' }} />
            </div>
            <div className="absolute inset-0 flex items-end justify-around gap-0.5 px-0.5">
              {monthlyData.map((data, index) => {
                const isAbove = data.upFreq > 50
                const barHeight = (data.upFreq / 100) * 50
                const barTop = isAbove ? (50 - barHeight) : 50
                return (
                  <TooltipProvider key={index}>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <div className="relative flex-1 h-full cursor-pointer group">
                          <div
                            className={cn(
                              'absolute left-0 right-0 mx-px rounded-sm transition-all duration-200',
                              data.isBullish ? 'bg-emerald-500' : 'bg-red-500',
                              data.isCurrentMonth ? 'ring-2 ring-white opacity-100' : 'opacity-60 group-hover:opacity-90'
                            )}
                            style={{ height: `${barHeight}%`, top: `${barTop}%` }}
                          />
                          <span className={cn(
                            'absolute -bottom-4 left-0 right-0 text-center text-[9px]',
                            data.isCurrentMonth ? 'text-white font-bold' : 'text-slate-600'
                          )}>
                            {data.month}
                          </span>
                        </div>
                      </TooltipTrigger>
                      <TooltipContent side="top" className="bg-slate-800 border-slate-700 max-w-xs">
                        <p className="font-semibold text-foreground">{data.month} ({window}Y{data.sampleSize != null ? `, n=${data.sampleSize}` : ''})</p>
                        <p className="text-slate-400">Freq: <span className={data.isBullish ? 'text-emerald-400' : 'text-red-400'}>{data.upFreq.toFixed(1)}%</span></p>
                        <p className="text-slate-400">Ret: <span className={data.avgReturn >= 0 ? 'text-emerald-400' : 'text-red-400'}>{data.avgReturn >= 0 ? '+' : ''}{data.avgReturn.toFixed(2)}%</span></p>
                        <p className="text-slate-500 text-xs">{data.conf === 'STRONG' ? 'FUERTE' : data.conf === 'MODERATE' ? 'MODERADO' : 'DÉBIL'}</p>
                        {data.isCurrentMonth && (score?.narrative as Record<string,string> | null)?.seasonality && (
                          <p className="text-slate-400 text-xs mt-1 pt-1 border-t border-slate-700 leading-relaxed italic">
                            {(score?.narrative as Record<string,string>).seasonality}
                          </p>
                        )}
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                )
              })}
            </div>
          </div>
        </div>
      </div>

      {/* ── GRÁFICO SEMANAL ── */}
      <div className="mb-4">
        <p className="text-xs text-slate-500 mb-1">Semanal (52 semanas)</p>
        <div className="relative h-28 w-full">
          <div className="absolute left-0 top-0 bottom-0 w-7 flex flex-col justify-between text-[9px] text-slate-600 py-1">
            <span>100%</span>
            <span>50%</span>
            <span className="font-bold">0</span>
            <span>50%</span>
            <span>100%</span>
          </div>
          <div className="ml-7 h-full relative">
            <div className="absolute inset-0">
              <div className="absolute top-1/2 left-0 right-0 border-t-2 border-slate-500" />
              <div className="absolute left-0 right-0 border-t border-dashed border-emerald-500/70" style={{ top: '15%' }} />
              <div className="absolute left-0 right-0 border-t border-dashed border-emerald-500/35" style={{ top: '20.5%' }} />
              <div className="absolute left-0 right-0 border-t border-dashed border-red-500/35" style={{ top: '70.5%' }} />
              <div className="absolute left-0 right-0 border-t border-dashed border-red-500/70" style={{ top: '65%' }} />
            </div>
            <div className="absolute inset-0 flex items-end justify-around gap-px px-0.5">
              {weeklyData.map((data, index) => {
                const isAbove = data.upFreq > 50
                const barHeight = (data.upFreq / 100) * 50
                const barTop = isAbove ? (50 - barHeight) : 50
                return (
                  <TooltipProvider key={index}>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <div className="relative flex-1 h-full cursor-pointer group">
                          <div
                            className={cn(
                              'absolute left-0 right-0 mx-px rounded-sm transition-all duration-200',
                              data.isBullish ? 'bg-emerald-500' : 'bg-red-500',
                              data.isCurrentWeek ? 'ring-2 ring-white opacity-100' : 'opacity-60 group-hover:opacity-90'
                            )}
                            style={{ height: `${barHeight}%`, top: `${barTop}%` }}
                          />
                        </div>
                      </TooltipTrigger>
                      <TooltipContent side="top" className="bg-slate-800 border-slate-700 max-w-xs">
                        <p className="font-semibold text-foreground">Semana {data.week} ({window}Y{data.sampleSize != null ? `, n=${data.sampleSize}` : ''})</p>
                        <p className="text-slate-400">Freq: <span className={data.isBullish ? 'text-emerald-400' : 'text-red-400'}>{data.upFreq.toFixed(1)}%</span></p>
                        <p className="text-slate-400">Ret: <span className={data.avgReturn >= 0 ? 'text-emerald-400' : 'text-red-400'}>{data.avgReturn >= 0 ? '+' : ''}{data.avgReturn.toFixed(2)}%</span></p>
                        <p className="text-slate-500 text-xs">{data.conf === 'STRONG' ? 'FUERTE' : data.conf === 'MODERATE' ? 'MODERADO' : 'DÉBIL'}</p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                )
              })}
            </div>
          </div>
        </div>
      </div>

      {/* ── GRÁFICO DIARIO ── */}
      <div className="mb-2">
        <p className="text-xs text-slate-500 mb-1">Diario (Lun-Vie)</p>
        <div className="relative h-28 w-full">
          <div className="absolute left-0 top-0 bottom-0 w-7 flex flex-col justify-between text-[9px] text-slate-600 py-1">
            <span>100%</span>
            <span>50%</span>
            <span className="font-bold">0</span>
            <span>50%</span>
            <span>100%</span>
          </div>
          <div className="ml-7 h-full relative">
            <div className="absolute inset-0">
              <div className="absolute top-1/2 left-0 right-0 border-t-2 border-slate-500" />
              <div className="absolute left-0 right-0 border-t border-dashed border-emerald-500/70" style={{ top: '15%' }} />
              <div className="absolute left-0 right-0 border-t border-dashed border-emerald-500/35" style={{ top: '20.5%' }} />
              <div className="absolute left-0 right-0 border-t border-dashed border-red-500/35" style={{ top: '70.5%' }} />
              <div className="absolute left-0 right-0 border-t border-dashed border-red-500/70" style={{ top: '65%' }} />
            </div>
            <div className="absolute inset-0 flex items-end justify-around gap-2 px-4">
              {dailyData.map((data, index) => {
                const isAbove = data.upFreq > 50
                const barHeight = (data.upFreq / 100) * 50
                const barTop = isAbove ? (50 - barHeight) : 50
                return (
                  <TooltipProvider key={index}>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <div className="relative flex-1 h-full cursor-pointer group">
                          <div
                            className={cn(
                              'absolute left-0 right-0 mx-px rounded-sm transition-all duration-200',
                              data.isBullish ? 'bg-emerald-500' : 'bg-red-500',
                              data.isCurrentDay ? 'ring-2 ring-white opacity-100' : 'opacity-60 group-hover:opacity-90'
                            )}
                            style={{ height: `${barHeight}%`, top: `${barTop}%` }}
                          />
                          <span className={cn(
                            'absolute -bottom-4 left-0 right-0 text-center text-[9px]',
                            data.isCurrentDay ? 'text-white font-bold' : 'text-slate-600'
                          )}>
                            {data.day}
                          </span>
                        </div>
                      </TooltipTrigger>
                      <TooltipContent side="top" className="bg-slate-800 border-slate-700 max-w-xs">
                        <p className="font-semibold text-foreground">{DAY_NAMES_FULL[data.dayNum - 1]} ({window}Y{data.sampleSize != null ? `, n=${data.sampleSize}` : ''})</p>
                        <p className="text-slate-400">Freq: <span className={data.isBullish ? 'text-emerald-400' : 'text-red-400'}>{data.upFreq.toFixed(1)}%</span></p>
                        <p className="text-slate-400">Ret: <span className={data.avgReturn >= 0 ? 'text-emerald-400' : 'text-red-400'}>{data.avgReturn >= 0 ? '+' : ''}{data.avgReturn.toFixed(2)}%</span></p>
                        <p className="text-slate-500 text-xs">{data.conf === 'STRONG' ? 'FUERTE' : data.conf === 'MODERATE' ? 'MODERADO' : 'DÉBIL'}</p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                )
              })}
            </div>
          </div>
        </div>
      </div>

      {/* ── SECCIÓN B: contexto 5Y vs 15Y de todos los períodos ── */}
      <div className="space-y-1 mb-3">
        {curMonth5 && curMonth15 && (
          <div className="flex items-center gap-2 text-xs text-slate-500 px-1">
            <span className="font-medium text-slate-400">{MONTH_NAMES[currentMonth - 1]}:</span>
            <span className={cn('font-semibold', Number(curMonth5.up_frequency_pct) > 50 ? 'text-emerald-400' : 'text-red-400')}>
              5Y {Number(curMonth5.up_frequency_pct).toFixed(0)}% {curMonth5.confidence_level === 'STRONG' ? 'FUERTE' : curMonth5.confidence_level === 'MODERATE' ? 'MODERADO' : 'DÉBIL'}
            </span>
            <span className="text-slate-700">·</span>
            <span className={cn('font-semibold', Number(curMonth15.up_frequency_pct) > 50 ? 'text-emerald-400' : 'text-red-400')}>
              15Y {Number(curMonth15.up_frequency_pct).toFixed(0)}% {curMonth15.confidence_level === 'STRONG' ? 'FUERTE' : curMonth15.confidence_level === 'MODERATE' ? 'MODERADO' : 'DÉBIL'}
            </span>
          </div>
        )}
        {curWeek5 && curWeek15 && (
          <div className="flex items-center gap-2 text-xs text-slate-500 px-1">
            <span className="font-medium text-slate-400">Sem {currentWeek}:</span>
            <span className={cn('font-semibold', Number(curWeek5.up_frequency_pct) > 50 ? 'text-emerald-400' : 'text-red-400')}>
              5Y {Number(curWeek5.up_frequency_pct).toFixed(0)}% {curWeek5.confidence_level === 'STRONG' ? 'FUERTE' : curWeek5.confidence_level === 'MODERATE' ? 'MODERADO' : 'DÉBIL'}
            </span>
            <span className="text-slate-700">·</span>
            <span className={cn('font-semibold', Number(curWeek15.up_frequency_pct) > 50 ? 'text-emerald-400' : 'text-red-400')}>
              15Y {Number(curWeek15.up_frequency_pct).toFixed(0)}% {curWeek15.confidence_level === 'STRONG' ? 'FUERTE' : curWeek15.confidence_level === 'MODERATE' ? 'MODERADO' : 'DÉBIL'}
            </span>
          </div>
        )}
        {curDay5 && curDay15 && (
          <div className="flex items-center gap-2 text-xs text-slate-500 px-1">
            <span className="font-medium text-slate-400">{DAY_NAMES_FULL[currentDayOfWeek - 1]}:</span>
            <span className={cn('font-semibold', Number(curDay5.up_frequency_pct) > 50 ? 'text-emerald-400' : 'text-red-400')}>
              5Y {Number(curDay5.up_frequency_pct).toFixed(0)}% {curDay5.confidence_level === 'STRONG' ? 'FUERTE' : curDay5.confidence_level === 'MODERATE' ? 'MODERADO' : 'DÉBIL'}
            </span>
            <span className="text-slate-700">·</span>
            <span className={cn('font-semibold', Number(curDay15.up_frequency_pct) > 50 ? 'text-emerald-400' : 'text-red-400')}>
              15Y {Number(curDay15.up_frequency_pct).toFixed(0)}% {curDay15.confidence_level === 'STRONG' ? 'FUERTE' : curDay15.confidence_level === 'MODERATE' ? 'MODERADO' : 'DÉBIL'}
            </span>
          </div>
        )}
      </div>

      {/* ── SECCIÓN C: Seasonal Runs activos ── */}
      {activeSRSignals.length > 0 && (
        <div className="border-t border-slate-800/50 pt-3 mb-3">
          <div className="flex items-center gap-1.5 mb-2">
            <AlertTriangle className="w-3 h-3 text-amber-400" />
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <span className="text-xs font-semibold text-slate-400 uppercase tracking-wide cursor-help">Seasonal Runs</span>
                </TooltipTrigger>
                <TooltipContent side="top" className="max-w-xs">
                  <p className="text-xs font-semibold mb-1">Seasonal Runs Activos</p>
                  <p className="text-xs text-slate-400">Rachas estacionales multi-semana detectadas por el template. SR-1 = run fuerte (WR ≥60%), SR-2 = run moderado, SR--1 = run bajista.</p>
                  <p className="text-xs text-slate-400 mt-1">Solo se muestran runs con alerta en los últimos 14 días o próximos 45 días.</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
          <div className="space-y-1.5">
            {activeSRSignals.slice(0, 3).map((sig, i) => {
              const alertD = parseAlertDate(sig.alert_date)
              const days = alertD ? daysUntil(alertD) : null
              const isUp = sig.direction === 'UP'
              return (
                <div key={i} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-1.5">
                    {isUp
                      ? <TrendingUp className="w-3 h-3 text-emerald-400 shrink-0" />
                      : <TrendingDown className="w-3 h-3 text-red-400 shrink-0" />
                    }
                    <span className={cn('font-mono font-bold text-[10px]', isUp ? 'text-emerald-500' : 'text-red-500')}>{sig.type}</span>
                    <span className="text-slate-500 text-[10px]">{sig.period}</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className={cn('font-mono text-[10px]', isUp ? 'text-emerald-400' : 'text-red-400')}>
                      {sig.win_rate.toFixed(0)}%WR
                    </span>
                    {days !== null && (
                      <span className={cn('text-[10px]', days < 0 ? 'text-slate-600' : days <= 7 ? 'text-amber-400' : 'text-slate-500')}>
                        {days < 0 ? `${Math.abs(days)}d ago` : days === 0 ? 'HOY' : `en ${days}d`}
                      </span>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* ── SECCIÓN D: clasificación año actual ── */}
      {yearClass && (
        <div className="border-t border-slate-800/50 pt-3 mb-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              {yearClass.classification === 'BULL'
                ? <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
                : yearClass.classification === 'BEAR'
                ? <TrendingDown className="w-3.5 h-3.5 text-red-400" />
                : <Minus className="w-3.5 h-3.5 text-slate-400" />
              }
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <span className="text-xs font-semibold text-slate-400 uppercase tracking-wide cursor-help">Año Actual</span>
                  </TooltipTrigger>
                  <TooltipContent side="top" className="max-w-xs">
                    <p className="text-xs font-semibold mb-1">Clasificación del Año Estacional</p>
                    <p className="text-xs text-slate-400">El template clasifica cada año como BULL, BEAR o NEUTRAL basándose en factores como el año del ciclo presidencial, comportamiento de DXY, y patrones históricos del asset.</p>
                    <p className="text-xs text-slate-400 mt-1">Los "factores positivos" son cuántos de los 6 indicadores de clasificación apuntan en dirección alcista.</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
            <div className="flex items-center gap-2">
              <span className={cn(
                'px-2 py-0.5 rounded text-xs font-bold border',
                yearClass.classification === 'BULL' ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30' :
                yearClass.classification === 'BEAR' ? 'text-red-400 bg-red-500/10 border-red-500/30' :
                'text-slate-400 bg-slate-500/10 border-slate-500/30'
              )}>
                {yearClass.year} {yearClass.classification}
              </span>
              <span className="text-xs text-slate-500">{yearClass.positive_factors}/6 factores</span>
            </div>
          </div>
        </div>
      )}

      {/* ── SECCIÓN E: fechas críticas próximas ── */}
      {upcomingCritical.length > 0 && (
        <div className="border-t border-slate-800/50 pt-3">
          <div className="flex items-center gap-1.5 mb-2">
            <Calendar className="w-3 h-3 text-slate-400" />
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <span className="text-xs font-semibold text-slate-400 uppercase tracking-wide cursor-help">Fechas Críticas</span>
                </TooltipTrigger>
                <TooltipContent side="top" className="max-w-xs">
                  <p className="text-xs font-semibold mb-1">Semanas / Meses con alta frecuencia histórica</p>
                  <p className="text-xs text-slate-400">Períodos específicos (semana del año o mes) donde el asset históricamente mostró sesgo direccional consistente (HIGH confidence). El % indica frecuencia de ocurrencia — no garantía.</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
          <div className="space-y-1">
            {upcomingCritical.slice(0, 3).map((cd, i) => {
              const isUp = cd.expected_direction === 'UP'
              const label = cd.period_type === 'WEEKLY' ? `W${Math.round(cd.period)}` : MONTH_NAMES[Math.round(cd.period) - 1]
              return (
                <div key={i} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-1.5">
                    {isUp
                      ? <TrendingUp className="w-3 h-3 text-emerald-400 shrink-0" />
                      : <TrendingDown className="w-3 h-3 text-red-400 shrink-0" />
                    }
                    <span className="text-slate-400">{cd.period_type === 'WEEKLY' ? 'Semana' : 'Mes'} {label}</span>
                    {cd.in_seasonal_run && <span className="text-[9px] text-amber-400 font-semibold">SR</span>}
                  </div>
                  <span className={cn('font-mono font-semibold', isUp ? 'text-emerald-400' : 'text-red-400')}>
                    {cd.confidence_pct.toFixed(0)}%
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* ── NARRATIVA — siempre desde backend (fact_scores.narrative.seasonality) ── */}
      <p className="mt-4 pt-4 border-t border-slate-800/50 text-sm text-slate-500 leading-relaxed italic">
        {(score?.narrative as Record<string, string> | null)?.seasonality
          ?? 'Sin narrativa de seasonality disponible. Correr extract_scores.py para generar.'}
      </p>
    </div>

    {/* ── CHARTS MODAL — portal to body so it never affects card layout ── */}
    {showCharts && assetName && typeof document !== 'undefined' && createPortal(
      // assetName is guaranteed non-undefined here by the condition above
      <div
        className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/85 backdrop-blur-sm"
        onClick={() => setShowCharts(false)}
      >
        <div
          className="relative bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl flex flex-col"
          style={{ width: '96vw', height: '92vh', maxWidth: '1400px' }}
          onClick={e => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-5 py-2.5 border-b border-slate-800 flex-shrink-0">
            <div className="flex items-center gap-3">
              <span className="text-sm font-semibold text-white">{assetName} — Seasonality Charts</span>
              <div className="flex rounded-lg overflow-hidden border border-slate-700 text-xs">
                {CHART_TYPES.map((c, i) => (
                  <button
                    key={c.key}
                    onClick={() => setActiveChart(i)}
                    className={cn(
                      'px-3 py-1.5 font-medium transition-colors',
                      activeChart === i ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200'
                    )}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            </div>
            <button
              onClick={() => setShowCharts(false)}
              className="text-slate-400 hover:text-white transition-colors p-1 rounded hover:bg-slate-800"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          {/* Image — fills all space below header */}
          <div className="flex-1 flex items-center justify-center p-4 min-h-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`/api/asset/${encodeURIComponent(assetName as string)}/charts/seasonality/${assetName}_${CHART_TYPES[activeChart].key}.png`}
              alt={`${assetName} ${CHART_TYPES[activeChart].label}`}
              style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
              onError={e => { (e.target as HTMLImageElement).alt = 'Imagen no disponible' }}
            />
          </div>
        </div>
      </div>,
      document.body
    )}
    </>
  )
}
