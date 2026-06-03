'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Plus, X, Loader2, TrendingUp, Target, Shield } from 'lucide-react'
import { cn } from '@/lib/utils'

interface Asset {
  asset_name: string
  asset_category: string
  score_total: number
  conviction: string
  dominant_direction: string
  active_modules: string[]
}

interface Setup {
  setup_id: number
  playbook_id: string
  playbook_name: string
  direction: 'LONG' | 'SHORT'
  entry_price: number
  stop_price: number
  target_price: number
  target_t2: number
  confidence: number
  bonus_count: number
  conditions_detail: object
}

interface PrefillData {
  asset_name: string
  asset_class: string
  score_at_entry: number
  conviction: string
  dominant_direction: string
  active_modules: string[]
  current_price: number
  active_setups: Setup[]
}

interface NewTradeDialogProps {
  isOpen: boolean
  onClose: () => void
}

export function NewTradeDialog({ isOpen, onClose }: NewTradeDialogProps) {
  const router = useRouter()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  
  // Assets list for dropdown
  const [assets, setAssets] = useState<Asset[]>([])
  const [loadingAssets, setLoadingAssets] = useState(false)
  
  // Prefill data for selected asset
  const [prefillData, setPrefillData] = useState<PrefillData | null>(null)
  const [loadingPrefill, setLoadingPrefill] = useState(false)
  
  // Selected setup for conditions snapshot
  const [selectedSetup, setSelectedSetup] = useState<Setup | null>(null)
  
  // Debug state for API errors
  const [prefillError, setPrefillError] = useState<string | null>(null)

  const [formData, setFormData] = useState({
    journal_type: 'trader' as 'trader' | 'agent',
    asset_name: '',
    playbook_name: '',
    direction: 'LONG' as 'LONG' | 'SHORT',
    entry_price: '',
    stop_price: '',
    target_price: '',
    position_size: '',
    notes: '',
  })

  // Load assets on mount
  useEffect(() => {
    if (isOpen) {
      loadAssets()
    }
  }, [isOpen])

  // Load prefill data when asset changes
  useEffect(() => {
    if (formData.asset_name && isOpen) {
      loadPrefillData(formData.asset_name)
    } else {
      setPrefillData(null)
      setSelectedSetup(null)
    }
  }, [formData.asset_name, isOpen])

  const loadAssets = async () => {
    setLoadingAssets(true)
    try {
      const res = await fetch('/api/market')
      if (res.ok) {
        const data = await res.json()
        setAssets(data.assets || [])
      }
    } catch (err) {
      console.error('Failed to load assets:', err)
    } finally {
      setLoadingAssets(false)
    }
  }

  const loadPrefillData = async (assetName: string) => {
    setLoadingPrefill(true)
    setPrefillError(null)
    try {
      const res = await fetch(`/api/journal/prefill?asset=${encodeURIComponent(assetName)}`)
      if (res.ok) {
        const data = await res.json()
        console.log('Prefill data received:', data)
        setPrefillData(data)
      } else {
        const errorData = await res.json().catch(() => ({ error: 'Unknown error' }))
        console.error('Prefill API error:', res.status, errorData)
        setPrefillError(`API Error ${res.status}: ${errorData.error || 'Failed to load'}`)
        setPrefillData(null)
      }
    } catch (err) {
      console.error('Failed to load prefill:', err)
      setPrefillError(err instanceof Error ? err.message : 'Network error')
      setPrefillData(null)
    } finally {
      setLoadingPrefill(false)
    }
  }

  const handleAssetChange = (assetName: string) => {
    setFormData(prev => ({
      ...prev,
      asset_name: assetName,
      playbook_name: '',
      direction: 'LONG',
      entry_price: '',
      stop_price: '',
      target_price: '',
    }))
    setSelectedSetup(null)
  }

  const handlePlaybookChange = (playbookName: string) => {
    if (!prefillData || !playbookName) {
      setSelectedSetup(null)
      setFormData(prev => ({ ...prev, playbook_name: '' }))
      return
    }

    const setup = prefillData.active_setups.find(s => s.playbook_id === playbookName)
    if (setup) {
      setSelectedSetup(setup)
      setFormData(prev => ({
        ...prev,
        playbook_name: playbookName,
        direction: setup.direction,
        entry_price: setup.entry_price?.toString() || '',
        stop_price: setup.stop_price?.toString() || '',
        target_price: setup.target_price?.toString() || '',
      }))
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    setError(null)

    try {
      const payload = {
        journal_type: formData.journal_type,
        asset_name: formData.asset_name,
        playbook_name: formData.playbook_name || undefined,
        direction: formData.direction,
        entry_date: new Date().toISOString().split('T')[0],
        entry_time: new Date().toTimeString().split(' ')[0].slice(0, 5),
        entry_price: parseFloat(formData.entry_price),
        stop_price: parseFloat(formData.stop_price),
        target_price: formData.target_price ? parseFloat(formData.target_price) : undefined,
        position_size: formData.position_size ? parseFloat(formData.position_size) : undefined,
        notes: formData.notes || undefined,
        // Enriched data from dashboard
        score_at_entry: prefillData?.score_at_entry || null,
        conditions_snapshot: selectedSetup?.conditions_detail || null,
      }

      const res = await fetch('/api/journal/trades', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || 'Failed to create trade')
      }

      const data = await res.json()
      router.push(`/dashboard/journal/${data.trade.trade_id}`)
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create trade')
    } finally {
      setIsSubmitting(false)
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-xl bg-background border border-border shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between p-6 border-b border-border bg-background">
          <h2 className="text-xl font-bold text-foreground">New Trade</h2>
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-muted transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {error && (
            <div className="p-4 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-sm">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">Journal Type</label>
              <select
                value={formData.journal_type}
                onChange={(e) => setFormData({ ...formData, journal_type: e.target.value as 'trader' | 'agent' })}
                className="w-full px-3 py-2 rounded-lg bg-input border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                required
              >
                <option value="trader">Trader</option>
                <option value="agent">Agent</option>
              </select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">Direction</label>
              <select
                value={formData.direction}
                onChange={(e) => setFormData({ ...formData, direction: e.target.value as 'LONG' | 'SHORT' })}
                className="w-full px-3 py-2 rounded-lg bg-input border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                required
              >
                <option value="LONG">LONG</option>
                <option value="SHORT">SHORT</option>
              </select>
            </div>
          </div>

          {/* Asset Selection */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground">Asset *</label>
            <div className="relative">
              <select
                value={formData.asset_name}
                onChange={(e) => handleAssetChange(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-input border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-ring appearance-none"
                required
                disabled={loadingAssets}
              >
                <option value="">{loadingAssets ? 'Loading assets...' : 'Select asset'}</option>
                {assets.map(asset => (
                  <option key={asset.asset_name} value={asset.asset_name}>
                    {asset.asset_name} ({asset.asset_category}) — Score: {asset.score_total || 0}
                  </option>
                ))}
              </select>
              {loadingAssets && (
                <Loader2 className="absolute right-8 top-2.5 w-4 h-4 animate-spin text-muted-foreground" />
              )}
            </div>
          </div>

          {/* Score Display */}
          {prefillData && (
            <div className="p-4 rounded-lg bg-muted border border-border">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-foreground">Score at Entry</span>
                <span className={cn(
                  "px-2 py-1 rounded text-xs font-bold",
                  prefillData.conviction === 'STRONG_EDGE' ? 'bg-emerald-500/20 text-emerald-400' :
                  prefillData.conviction === 'WEAK_EDGE' ? 'bg-amber-500/20 text-amber-400' :
                  'bg-muted-foreground/20 text-muted-foreground'
                )}>
                  {prefillData.conviction}
                </span>
              </div>
              <div className="flex items-center gap-4">
                <div className="text-2xl font-bold text-foreground">
                  {prefillData.score_at_entry || 0}
                </div>
                <div className="text-sm text-muted-foreground">
                  Direction: <span className={cn(
                    "font-medium",
                    prefillData.dominant_direction === 'LONG' ? 'text-emerald-400' :
                    prefillData.dominant_direction === 'SHORT' ? 'text-red-400' :
                    'text-muted-foreground'
                  )}>{prefillData.dominant_direction}</span>
                </div>
              </div>
              {prefillData.active_modules.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1">
                  {prefillData.active_modules.map(mod => (
                    <span key={mod} className="px-1.5 py-0.5 rounded text-xs bg-primary/10 text-primary">
                      {mod}
                    </span>
                  ))}
                </div>
              )}
              {prefillData.current_price && (
                <div className="mt-2 text-xs text-muted-foreground">
                  Current Price: <span className="font-mono text-foreground">{prefillData.current_price}</span>
                </div>
              )}
            </div>
          )}

          {/* Playbook Selection */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground">Playbook (optional)</label>
            <div className="relative">
              <select
                value={formData.playbook_name}
                onChange={(e) => handlePlaybookChange(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-input border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-ring appearance-none"
                disabled={!prefillData || loadingPrefill}
              >
                <option value="">
                  {!prefillData ? 'Select asset first' : 
                   loadingPrefill ? 'Loading setups...' : 
                   'Manual entry (no playbook)'}
                </option>
                {prefillData?.active_setups.map(setup => (
                  <option key={setup.setup_id} value={setup.playbook_id}>
                    {setup.playbook_id} — {setup.direction} @ {setup.entry_price} (conf: {setup.confidence}%)
                  </option>
                ))}
              </select>
              {loadingPrefill && (
                <Loader2 className="absolute right-8 top-2.5 w-4 h-4 animate-spin text-muted-foreground" />
              )}
            </div>
            {prefillData && prefillData.active_setups.length === 0 && !loadingPrefill && (
              <p className="text-xs text-muted-foreground">
                No active setups for this asset. Use manual entry.
              </p>
            )}
            {prefillError && (
              <p className="text-xs text-red-400">
                Error: {prefillError}
              </p>
            )}
          </div>

          {/* Setup Details (if selected) */}
          {selectedSetup && (
            <div className="p-4 rounded-lg bg-emerald-500/5 border border-emerald-500/20">
              <div className="flex items-center gap-2 mb-2">
                <Target className="w-4 h-4 text-emerald-400" />
                <span className="text-sm font-medium text-foreground">Setup Details</span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div className="text-muted-foreground">Confidence:</div>
                <div className="text-foreground font-medium">{selectedSetup.confidence}%</div>
                <div className="text-muted-foreground">Bonus Count:</div>
                <div className="text-foreground font-medium">{selectedSetup.bonus_count}</div>
                {selectedSetup.target_t2 && (
                  <>
                    <div className="text-muted-foreground">Target T2:</div>
                    <div className="text-foreground font-medium">{selectedSetup.target_t2}</div>
                  </>
                )}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">Entry Price *</label>
              <input
                type="number"
                step="0.0001"
                placeholder="0.0000"
                value={formData.entry_price}
                onChange={(e) => setFormData({ ...formData, entry_price: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-input border border-border text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring font-mono"
                required
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">Stop Price *</label>
              <input
                type="number"
                step="0.0001"
                placeholder="0.0000"
                value={formData.stop_price}
                onChange={(e) => setFormData({ ...formData, stop_price: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-input border border-border text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring font-mono"
                required
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">Target Price</label>
              <input
                type="number"
                step="0.0001"
                placeholder="0.0000"
                value={formData.target_price}
                onChange={(e) => setFormData({ ...formData, target_price: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-input border border-border text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring font-mono"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground">Position Size</label>
            <input
              type="number"
              step="0.01"
              placeholder="e.g. 1.0"
              value={formData.position_size}
              onChange={(e) => setFormData({ ...formData, position_size: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-input border border-border text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring font-mono"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground">Notes</label>
            <textarea
              placeholder="Trade rationale, setup details, market conditions..."
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              rows={4}
              className="w-full px-3 py-2 rounded-lg bg-input border border-border text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-none"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className={cn(
                'px-4 py-2 rounded-lg text-sm font-medium bg-primary text-primary-foreground transition-all',
                isSubmitting ? 'opacity-50 cursor-not-allowed' : 'hover:opacity-90'
              )}
            >
              {isSubmitting ? 'Creating...' : 'Create Trade'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export function NewTradeButton() {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-primary-foreground font-medium hover:opacity-90 transition-all"
      >
        <Plus className="w-4 h-4" />
        New Trade
      </button>
      <NewTradeDialog isOpen={isOpen} onClose={() => setIsOpen(false)} />
    </>
  )
}
