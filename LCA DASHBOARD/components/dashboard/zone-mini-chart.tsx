'use client'

import { useEffect, useRef, useState } from 'react'
import { createChart, CandlestickSeries, type IChartApi, ColorType } from 'lightweight-charts'
import type { Asset, SupplyDemandZone } from '@/lib/db'

interface ZoneMiniChartProps {
  asset: Asset
  zones: SupplyDemandZone[]
}

interface OHLCData {
  time: string
  open: number
  high: number
  low: number
  close: number
}

const OHLC_SERVER_URL = 'http://localhost:8001'

export function ZoneMiniChart({ asset, zones }: ZoneMiniChartProps) {
  const chartContainerRef = useRef<HTMLDivElement>(null)
  const chartRef = useRef<IChartApi | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!chartContainerRef.current) return

    // Create chart
    const chart = createChart(chartContainerRef.current, {
      layout: {
        background: { type: ColorType.Solid, color: 'transparent' },
        textColor: '#a1a1aa',
      },
      grid: {
        vertLines: { color: 'rgba(255, 255, 255, 0.03)' },
        horzLines: { color: 'rgba(255, 255, 255, 0.03)' },
      },
      width: chartContainerRef.current.clientWidth,
      height: 200,
      crosshair: {
        mode: 0,
      },
      rightPriceScale: {
        borderColor: 'var(--border)',
        visible: true,
      },
      timeScale: {
        borderColor: 'var(--border)',
        visible: false,
      },
      handleScroll: false,
      handleScale: false,
    })

    chartRef.current = chart

    // Add candlestick series
    const candleSeries = chart.addSeries(CandlestickSeries, {
      upColor: '#10b981',
      downColor: '#ef4444',
      borderUpColor: '#10b981',
      borderDownColor: '#ef4444',
      wickUpColor: '#10b981',
      wickDownColor: '#ef4444',
    })

    // Fetch OHLC data
    const fetchData = async () => {
      setIsLoading(true)
      setError(null)

      try {
        const response = await fetch(
          `${OHLC_SERVER_URL}/ohlc?asset=${encodeURIComponent(asset.asset_name)}&tf=1d&weeks=13`,
          { signal: AbortSignal.timeout(5000) }
        )
        
        if (!response.ok) throw new Error(`HTTP ${response.status}`)
        
        const ohlcData: OHLCData[] = await response.json()
        
        if (ohlcData.length > 0) {
          candleSeries.setData(ohlcData)
          
          // Get current price for proximity detection
          const lastCandle = ohlcData[ohlcData.length - 1]
          const currentPrice = lastCandle.close
          
          // Find nearest demand and supply zones
          const demandZones = zones.filter(z => z.direction === 'demand')
          const supplyZones = zones.filter(z => z.direction === 'supply')
          
          // Nearest demand zone (below current price)
          const nearestDemand = demandZones
            .filter(z => Number(z.proximal_price) < currentPrice)
            .sort((a, b) => Number(b.proximal_price) - Number(a.proximal_price))[0]
          
          // Nearest supply zone (above current price)
          const nearestSupply = supplyZones
            .filter(z => Number(z.proximal_price) > currentPrice)
            .sort((a, b) => Number(a.proximal_price) - Number(b.proximal_price))[0]
          
          // Add price lines for nearest zones
          if (nearestDemand) {
            candleSeries.createPriceLine({
              price: Number(nearestDemand.proximal_price),
              color: '#10b981',
              lineWidth: 2,
              lineStyle: 0,
              axisLabelVisible: true,
              title: 'Nearest Demand',
            })
            candleSeries.createPriceLine({
              price: Number(nearestDemand.distal_price),
              color: '#10b98150',
              lineWidth: 1,
              lineStyle: 2,
              axisLabelVisible: false,
            })
          }
          
          if (nearestSupply) {
            candleSeries.createPriceLine({
              price: Number(nearestSupply.proximal_price),
              color: '#ef4444',
              lineWidth: 2,
              lineStyle: 0,
              axisLabelVisible: true,
              title: 'Nearest Supply',
            })
            candleSeries.createPriceLine({
              price: Number(nearestSupply.distal_price),
              color: '#ef444450',
              lineWidth: 1,
              lineStyle: 2,
              axisLabelVisible: false,
            })
          }
          
          chart.timeScale().fitContent()
        }
      } catch {
        setError('Chart unavailable')
      } finally {
        setIsLoading(false)
      }
    }

    fetchData()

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
  }, [asset.asset_name, zones])

  if (zones.length === 0) {
    return null
  }

  return (
    <div className="rounded-lg bg-card border border-border overflow-hidden mb-4">
      <div className="p-3 border-b border-border">
        <h3 className="text-sm font-semibold">Zone Proximity</h3>
        <p className="text-xs text-muted-foreground">Nearest demand and supply zones relative to current price</p>
      </div>
      <div className="relative min-h-[200px]">
        {isLoading && (
          <div className="absolute inset-0 flex items-center justify-center bg-card/80 z-10">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary" />
          </div>
        )}
        {error && (
          <div className="absolute inset-0 flex items-center justify-center bg-card z-10">
            <p className="text-xs text-muted-foreground">{error}</p>
          </div>
        )}
        <div ref={chartContainerRef} className="w-full" />
      </div>
    </div>
  )
}
