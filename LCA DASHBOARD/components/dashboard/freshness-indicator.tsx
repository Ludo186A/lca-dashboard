'use client'

import { useEffect, useState } from 'react'
import { cn } from '@/lib/utils'
import { Clock, AlertTriangle, AlertCircle, CheckCircle2 } from 'lucide-react'

interface FreshnessData {
  module: string
  lastSignalDate: string | null
  isStale: boolean
  daysSinceLastSignal: number | null
}

interface HealthResponse {
  status: string
  timestamp: string
  modules: {
    details: FreshnessData[]
  }
}

interface FreshnessIndicatorProps {
  module: string
  compact?: boolean
  className?: string
}

export function FreshnessIndicator({ module, compact = false, className }: FreshnessIndicatorProps) {
  const [data, setData] = useState<FreshnessData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchHealth = async () => {
      try {
        const response = await fetch('/api/health')
        if (response.ok) {
          const healthData: HealthResponse = await response.json()
          const moduleData = healthData.modules.details.find(m => m.module === module)
          if (moduleData) {
            setData(moduleData)
          }
        }
      } catch (error) {
        console.error('Failed to fetch health data:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchHealth()
    // Refrescar cada 5 minutos
    const interval = setInterval(fetchHealth, 5 * 60 * 1000)
    return () => clearInterval(interval)
  }, [module])

  if (loading || !data) {
    return null
  }

  const days = data.daysSinceLastSignal
  const isFresh = days !== null && days <= 1
  const isWarning = days !== null && days > 1 && days <= 7
  const isStale = days === null || days > 7

  const statusColor = isFresh 
    ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20' 
    : isWarning 
      ? 'text-amber-400 bg-amber-500/10 border-amber-500/20' 
      : 'text-red-400 bg-red-500/10 border-red-500/20'

  const Icon = isFresh ? CheckCircle2 : isWarning ? AlertTriangle : AlertCircle

  const timeText = days === null 
    ? 'Sin datos' 
    : days === 0 
      ? 'Hoy' 
      : days === 1 
        ? 'Ayer' 
        : `${days} días atrás`

  if (compact) {
    return (
      <div className={cn(
        'flex items-center gap-1 px-2 py-0.5 rounded text-[10px] border',
        statusColor,
        className
      )}>
        <Icon className="w-3 h-3" />
        <span>{timeText}</span>
      </div>
    )
  }

  return (
    <div className={cn(
      'flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs border',
      statusColor,
      className
    )}>
      <Icon className="w-4 h-4" />
      <div className="flex flex-col">
        <span className="font-medium">{isFresh ? 'Datos actualizados' : isWarning ? 'Datos con retraso' : 'Datos desactualizados'}</span>
        <span className="opacity-80">{timeText}</span>
      </div>
    </div>
  )
}

export function GlobalFreshnessStatus() {
  const [status, setStatus] = useState<{
    isHealthy: boolean
    staleCount: number
    totalCount: number
  } | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchHealth = async () => {
      try {
        const response = await fetch('/api/health')
        if (response.ok) {
          const data = await response.json()
          setStatus({
            isHealthy: data.status === 'healthy',
            staleCount: data.modules.stale,
            totalCount: data.modules.total
          })
        }
      } catch (error) {
        console.error('Failed to fetch health data:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchHealth()
    const interval = setInterval(fetchHealth, 5 * 60 * 1000)
    return () => clearInterval(interval)
  }, [])

  if (loading || !status) {
    return (
      <div className="flex items-center gap-2 text-slate-500 text-sm">
        <Clock className="w-4 h-4 animate-spin" />
        <span>Verificando estado...</span>
      </div>
    )
  }

  if (status.isHealthy) {
    return (
      <div className="flex items-center gap-2 text-emerald-400 text-sm">
        <CheckCircle2 className="w-4 h-4" />
        <span>Todos los módulos actualizados</span>
      </div>
    )
  }

  return (
    <div className="flex items-center gap-2 text-amber-400 text-sm">
      <AlertTriangle className="w-4 h-4" />
      <span>{status.staleCount} de {status.totalCount} módulos con datos antiguos</span>
    </div>
  )
}
