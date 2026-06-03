'use client'

import { useEffect, useRef, useState } from 'react'
import { createChart, CandlestickSeries, type IChartApi, type ISeriesApi, ColorType } from 'lightweight-charts'
import { cn } from '@/lib/utils'
import type { Asset, SupplyDemandZone, Signal } from '@/lib/db'

interface TradingViewChartProps {
  asset: Asset
  zones: SupplyDemandZone[]
  signals: Signal[]
}

interface OHLCData {
  time: string
  open: number
  high: number
  low: number
  close: number
}

const TIMEFRAMES = [
  { label: '1H', value: '1h', weeks: 2 },
  { label: '4H', value: '4h', weeks: 8 },
  { label: '1D', value: '1d', weeks: 52 },
]

const OHLC_SERVER_URL = 'http://localhost:8001'

export function TradingViewChart({ asset, zones, signals }: TradingViewChartProps) {
  const chartContainerRef = useRef<HTMLDivElement>(null)
  const chartRef = useRef<IChartApi | null>(null)
  const candleSeriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null)
  const [timeframe, setTimeframe] = useState('1d')
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Parse price from notes (e.g., "POC W-1 at 3287.45 | ...")
  const parsePrice = (notes: string): number | null => {
    const match = notes.match(/at ([\d.]+)/)
    return match ? parseFloat(match[1]) : null
  }

  useEffect(() => {
    if (!chartContainerRef.current) return

    // Create chart
    const chart = createChart(chartContainerRef.current, {
      layout: {
        background: { type: ColorType.Solid, color: 'transparent' },
        textColor: '#a1a1aa',
      },
      grid: {
        vertLines: { color: 'rgba(255, 255, 255, 0.05)' },
        horzLines: { color: 'rgba(255, 255, 255, 0.05)' },
      },
      width: chartContainerRef.current.clientWidth,
      height: 500,
      crosshair: {
        mode: 0,
        vertLine: {
          color: '#404040',
          width: 1,
          style: 2,
        },
        horzLine: {
          color: '#404040',
          width: 1,
          style: 2,
        },
      },
      rightPriceScale: {
        borderColor: 'var(--border)',
      },
      timeScale: {
        borderColor: 'var(--border)',
        timeVisible: true,
        secondsVisible: false,
      },
    })

    chartRef.current = chart

    // Add candlestick series (v5 API uses addSeries with CandlestickSeries)
    const candleSeries = chart.addSeries(CandlestickSeries, {
      upColor: '#10b981',
      downColor: '#ef4444',
      borderUpColor: '#10b981',
      borderDownColor: '#ef4444',
      wickUpColor: '#10b981',
      wickDownColor: '#ef4444',
    })

    candleSeriesRef.current = candleSeries

    // Handle resize
    const handleResize = () => {
      if (chartContainerRef.current && chartRef.current) {
        chartRef.current.applyOptions({
          width: chartContainerRef.current.clientWidth,
        })
      }
    }

    window.addEventListener('resize', handleResize)

    return () => {
      window.removeEventListener('resize', handleResize)
      chart.remove()
    }
  }, [])

  // Fetch OHLC data and update chart
  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true)
      setError(null)

      const tf = TIMEFRAMES.find(t => t.value === timeframe)
      const weeks = tf?.weeks || 52

      try {
        // Fetch from FastAPI server at localhost:8001
        const response = await fetch(
          `${OHLC_SERVER_URL}/ohlc?asset=${encodeURIComponent(asset.asset_name)}&tf=${timeframe}&weeks=${weeks}`,
          { 
            signal: AbortSignal.timeout(5000) // 5 second timeout
          }
        )
        
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`)
        }
        
        const ohlcData: OHLCData[] = await response.json()
        
        if (candleSeriesRef.current && ohlcData.length > 0) {
          candleSeriesRef.current.setData(ohlcData)
          
          // Clear existing price lines
          // Note: lightweight-charts doesn't have a clearPriceLines method,
          // so we recreate the series if needed
          
          // Add price lines for S&D zones
          zones.forEach((zone) => {
            if (candleSeriesRef.current) {
              // Proximal line
              candleSeriesRef.current.createPriceLine({
                price: Number(zone.proximal_price),
                color: zone.direction === 'demand' ? '#10b981' : '#ef4444',
                lineWidth: 1,
                lineStyle: 2,
                axisLabelVisible: true,
                title: `${zone.zone_type} ${zone.direction}`,
              })
            }
          })

          // Add price lines for VP signals
          const vpSignals = signals.filter(s => s.signal_type.startsWith('vp_'))
          vpSignals.forEach((signal) => {
            const price = parsePrice(signal.notes ?? '')
            if (price && candleSeriesRef.current) {
              const isPOC = signal.signal_type.includes('poc')
              candleSeriesRef.current.createPriceLine({
                price,
                color: isPOC ? '#f97316' : '#eab308',
                lineWidth: 1,
                lineStyle: isPOC ? 0 : 2,
                axisLabelVisible: true,
                title: signal.signal_type.toUpperCase().replace('VP_', '').replace('_', ' '),
              })
            }
          })
        }

        if (chartRef.current) {
          chartRef.current.timeScale().fitContent()
        }
      } catch (err) {
        // Check if it's a network/connection error
        if (err instanceof TypeError && err.message.includes('fetch')) {
          setError('Chart unavailable — OHLC server not running on :8001')
        } else if (err instanceof DOMException && err.name === 'AbortError') {
          setError('Chart unavailable — OHLC server not running on :8001')
        } else {
          setError('Chart unavailable — OHLC server not running on :8001')
        }
      } finally {
        setIsLoading(false)
      }
    }

    fetchData()
  }, [timeframe, asset.asset_name, zones, signals])

  return (
    <div className="rounded-lg bg-card border border-border overflow-hidden">
      <div className="flex items-center justify-between p-4 border-b border-border">
        <div className="flex items-center gap-2">
          <span className="font-semibold">{asset.asset_name.replace(/_/g, ' ')}</span>
          <span className="text-sm text-muted-foreground">{timeframe.toUpperCase()}</span>
        </div>
        <div className="flex gap-1">
          {TIMEFRAMES.map((tf) => (
            <button
              key={tf.value}
              onClick={() => setTimeframe(tf.value)}
              className={cn(
                'px-3 py-1 rounded text-sm font-medium transition-colors',
                timeframe === tf.value
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-secondary text-muted-foreground hover:text-foreground'
              )}
            >
              {tf.label}
            </button>
          ))}
        </div>
      </div>
      
      <div className="relative min-h-[500px]">
        {isLoading && (
          <div className="absolute inset-0 flex items-center justify-center bg-card/80 z-10">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
          </div>
        )}
        {error && (
          <div className="absolute inset-0 flex items-center justify-center bg-card z-10">
            <div className="text-center px-4">
              <p className="text-muted-foreground">{error}</p>
              <p className="text-xs text-muted-foreground mt-2">
                Start the FastAPI OHLC server to view charts
              </p>
            </div>
          </div>
        )}
        <div ref={chartContainerRef} className="w-full" />
      </div>

      <div className="p-4 border-t border-border">
        <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
          <div className="flex items-center gap-2">
            <div className="w-3 h-0.5 bg-emerald-500" />
            <span>Demand Zone</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-0.5 bg-red-500" />
            <span>Supply Zone</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-0.5 bg-orange-500" />
            <span>POC</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-0.5 bg-yellow-500 opacity-50" style={{ borderTop: '1px dashed' }} />
            <span>VAH/VAL</span>
          </div>
        </div>
      </div>
    </div>
  )
}
