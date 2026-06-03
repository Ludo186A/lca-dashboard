'use client'

import { useState, useEffect, useMemo } from 'react'
import useSWR from 'swr'
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { ROROGauge } from '@/components/dashboard/roro-gauge'
import { BriefingSection } from '@/components/dashboard/briefing-section'
import { EconomicCalendar } from '@/components/dashboard/economic-calendar'
import { NewsFeed } from '@/components/dashboard/news-feed'
import { AssetListRow } from '@/components/dashboard/asset-list-row'
import { Clock } from 'lucide-react'
import type { AssetWithScore, RORO } from '@/lib/db'
import type { Setup } from '@/components/dashboard/active-setups-card'

interface MarketData {
  assets: AssetWithScore[]
  roro: RORO
  timestamp: string
}

interface SetupsData {
  setups: Setup[]
}

const STAGE_PRIORITY: Record<string, number> = {
  HOT: 3,
  CONFIRMED: 2,
  FORMING: 1,
}

const fetcher = (url: string) => fetch(url).then(res => res.json())
const STORAGE_KEY = 'lca-dashboard-asset-order'

export default function DashboardOverviewPage() {
  const { data, error, isLoading } = useSWR<MarketData>(
    '/api/market',
    fetcher,
    { refreshInterval: 300000 }
  )

  const { data: setupsData } = useSWR<SetupsData>(
    '/api/setups?status=ACTIVE&days=7',
    fetcher,
    { refreshInterval: 300000 }
  )
  
  const [orderedAssets, setOrderedAssets] = useState<AssetWithScore[]>([])
  
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 8 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  )

  // Build best-setup map: asset_name -> best Setup (HOT > CONFIRMED > FORMING)
  const bestSetupMap = useMemo<Map<string, Setup>>(() => {
    const map = new Map<string, Setup>()
    for (const setup of setupsData?.setups ?? []) {
      const existing = map.get(setup.asset_name)
      const existingPriority = existing?.setup_stage ? (STAGE_PRIORITY[existing.setup_stage] ?? 0) : 0
      const newPriority = setup.setup_stage ? (STAGE_PRIORITY[setup.setup_stage] ?? 0) : 0
      if (!existing || newPriority > existingPriority) {
        map.set(setup.asset_name, setup)
      }
    }
    return map
  }, [setupsData?.setups])

  const sortByStageAndScore = (assets: AssetWithScore[]) =>
    [...assets].sort((a, b) => {
      const stageA = STAGE_PRIORITY[bestSetupMap.get(a.asset_name)?.setup_stage ?? ''] ?? 0
      const stageB = STAGE_PRIORITY[bestSetupMap.get(b.asset_name)?.setup_stage ?? ''] ?? 0
      if (stageB !== stageA) return stageB - stageA
      return Number(b.score_total) - Number(a.score_total)
    })

  useEffect(() => {
    if (data?.assets) {
      const savedOrder = localStorage.getItem(STORAGE_KEY)
      if (savedOrder) {
        try {
          const orderIds = JSON.parse(savedOrder) as number[]
          const assetMap = new Map(data.assets.map(a => [a.asset_id, a]))
          const ordered = orderIds
            .filter(id => assetMap.has(id))
            .map(id => assetMap.get(id)!)
          const remainingAssets = data.assets.filter(a => !orderIds.includes(a.asset_id))
          setOrderedAssets([...ordered, ...remainingAssets])
        } catch {
          setOrderedAssets(sortByStageAndScore(data.assets))
        }
      } else {
        setOrderedAssets(sortByStageAndScore(data.assets))
      }
    }
  }, [data?.assets, bestSetupMap])

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event
    if (over && active.id !== over.id) {
      setOrderedAssets((items) => {
        const oldIndex = items.findIndex(i => i.asset_id === active.id)
        const newIndex = items.findIndex(i => i.asset_id === over.id)
        const newOrder = arrayMove(items, oldIndex, newIndex)
        localStorage.setItem(STORAGE_KEY, JSON.stringify(newOrder.map(a => a.asset_id)))
        return newOrder
      })
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background px-6 py-8">
        <div className="max-w-4xl mx-auto space-y-6">
          <div className="animate-pulse space-y-4">
            <div className="h-24 bg-slate-900/50 rounded-xl" />
            <div className="h-20 bg-slate-900/50 rounded-xl" />
            <div className="h-32 bg-slate-900/50 rounded-xl" />
            {Array.from({ length: 10 }).map((_, i) => (
              <div key={i} className="h-14 bg-slate-900/30 rounded-lg" />
            ))}
          </div>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-background px-6 py-8">
        <div className="max-w-4xl mx-auto">
          <div className="rounded-xl bg-red-500/10 border border-red-500/30 p-6 text-red-400">
            Failed to load market data. Please try again later.
          </div>
        </div>
      </div>
    )
  }

  const roro = data?.roro ?? { z_roro: 0, regime: 'NEUTRAL', murphy_regime: null, date: undefined, z_equities: null, z_spreads: null, z_liquidity: null, z_goldcurrency: null }

  return (
    <div className="min-h-screen bg-background px-6 py-8">
      <div className="max-w-4xl mx-auto space-y-6">
        
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">LCA Dashboard</h1>
            <p className="text-sm text-slate-500">Layered Confluence Analysis</p>
          </div>
          {data?.timestamp && (
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <Clock className="w-3 h-3" />
              {new Date(data.timestamp).toLocaleTimeString()}
            </div>
          )}
        </div>

        {/* 1. Briefing Section */}
        <BriefingSection />

        {/* 2. Economic Calendar */}
        <EconomicCalendar />

        {/* 3. News Feed */}
        <NewsFeed />

        {/* 4. RORO Gauge */}
        <ROROGauge
          zScore={roro.z_roro}
          regime={roro.regime}
          murphyRegime={roro.murphy_regime}
          date={roro.date}
          zEquities={roro.z_equities}
          zSpreads={roro.z_spreads}
          zLiquidity={roro.z_liquidity}
          zGoldCurrency={roro.z_goldcurrency}
        />

        {/* Assets List Header */}
        <div className="flex items-center justify-between pt-4">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-400">
            Assets — Stage + Score ({orderedAssets.length})
          </h2>
          <span className="text-xs text-slate-600">Drag to reorder</span>
        </div>

        {/* 4. Asset List */}
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext
            items={orderedAssets.map(a => a.asset_id)}
            strategy={verticalListSortingStrategy}
          >
            <div className="space-y-2">
              {orderedAssets.map((asset, index) => (
                <AssetListRow 
                  key={asset.asset_id} 
                  asset={asset} 
                  rank={index + 1}
                  bestSetup={bestSetupMap.get(asset.asset_name)}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>

      </div>
    </div>
  )
}
