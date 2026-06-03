'use client'

import { cn } from '@/lib/utils'
import { ArrowUp, ArrowDown, Info, TrendingUp, TrendingDown, AlertTriangle } from 'lucide-react'
import type { COT, Score } from '@/lib/db'
import { MetricCard } from '@/components/dashboard/base/metric-card'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'

interface COTCardProps {
  cot: COT | null
  prevCot?: COT | null
  score?: Score | null
  assetCategory?: string | null
  className?: string
}

// Index bar: 0-100, zones: <20 extreme bear, 20-40 bear, 40-60 neutral, 60-80 bull, >80 extreme bull
function IndexBar({
  value, label, isPrimary, isContrarian, tooltip
}: {
  value: number | null
  label: string
  isPrimary?: boolean
  isContrarian?: boolean
  tooltip: string
}) {
  if (value == null) return null
  // Strick Index extended range: -20 to 120 (extreme positions beyond 3y history)
  const STRICK_MIN = -20
  const STRICK_MAX = 120
  const clamped = Math.max(STRICK_MIN, Math.min(STRICK_MAX, value))
  // Map -20..120 to 0..100% for bar width
  const barPct = ((clamped - STRICK_MIN) / (STRICK_MAX - STRICK_MIN)) * 100
  const isExtremeBull = clamped >= 80
  const isExtremeBear = clamped <= 20
  const isBullZone = clamped > 60
  const isBearZone = clamped < 40

  const barColor = isExtremeBull ? 'bg-emerald-500'
    : isExtremeBear ? 'bg-red-500'
    : isBullZone ? 'bg-emerald-500/60'
    : isBearZone ? 'bg-red-500/60'
    : 'bg-slate-500/60'

  const textColor = isExtremeBull ? 'text-emerald-400'
    : isExtremeBear ? 'text-red-400'
    : isBullZone ? 'text-emerald-400/80'
    : isBearZone ? 'text-red-400/80'
    : 'text-slate-400'

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <div className={cn(
            'p-2 rounded-lg cursor-default',
            isPrimary ? 'bg-slate-800/50 border border-slate-700/50' : 'bg-slate-800/20'
          )}>
            <div className="flex justify-between items-center mb-1">
              <div className="flex items-center gap-1">
                <span className={cn('text-xs font-medium', isPrimary ? 'text-slate-300' : 'text-slate-500')}>
                  {label}
                </span>
                {isPrimary && (
                  <span className="text-[9px] text-amber-500/70 font-semibold">PRIMARIO</span>
                )}
                {isContrarian && (
                  <span className="text-[9px] text-purple-400/70">CONTRARIAN</span>
                )}
              </div>
              <div className="flex items-center gap-1">
                {(isExtremeBull || isExtremeBear) && (
                  <AlertTriangle className="w-3 h-3 text-amber-400" />
                )}
                <span className={cn('text-xs font-mono font-bold', textColor)}>
                  {Math.round(value)}
                </span>
              </div>
            </div>
            <div className="w-full h-2 bg-slate-900 rounded-full overflow-hidden relative">
              {/* Zone markers */}
              <div className="absolute inset-0 flex">
                <div className="w-[20%] border-r border-slate-700/50" />
                <div className="w-[20%] border-r border-slate-700/50" />
                <div className="w-[20%] border-r border-slate-700/50" />
                <div className="w-[20%] border-r border-slate-700/50" />
              </div>
              <div
                className={cn('h-full rounded-full transition-all relative z-10', barColor)}
                style={{ width: `${barPct}%` }}
              />
            </div>
            <div className="flex justify-between mt-0.5">
              <span className="text-[9px] text-red-500/50">EXTREME BEAR</span>
              <span className="text-[9px] text-slate-600">NEUTRAL</span>
              <span className="text-[9px] text-emerald-500/50">EXTREME BULL</span>
            </div>
          </div>
        </TooltipTrigger>
        <TooltipContent side="top" className="max-w-xs">
          <p className="text-xs">{tooltip}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}

// Net position row with WoW delta
function NetPositionRow({
  label, sublabel, currentNet, prevNet, isContrarian, isPrimary, tooltip
}: {
  label: string
  sublabel: string
  currentNet: number
  prevNet: number | null
  isContrarian?: boolean
  isPrimary?: boolean
  tooltip: string
}) {
  const delta = prevNet != null ? currentNet - prevNet : null
  const formatNet = (val: number) => {
    const sign = val > 0 ? '+' : ''
    return `${sign}${(val / 1000).toFixed(1)}K`
  }
  const formatDelta = (val: number) => {
    const sign = val > 0 ? '+' : ''
    return `${sign}${(val / 1000).toFixed(1)}K`
  }

  // For contrarian (retail): color is inverted (long retail = bearish signal)
  const netColor = isContrarian
    ? (currentNet > 0 ? 'text-red-400' : 'text-emerald-400')
    : (currentNet > 0 ? 'text-emerald-400' : 'text-red-400')

  const deltaColor = delta == null ? '' : delta > 0
    ? (isContrarian ? 'text-red-400/70' : 'text-emerald-400/70')
    : (isContrarian ? 'text-emerald-400/70' : 'text-red-400/70')

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <div className={cn(
            'flex items-center justify-between p-2.5 rounded-lg cursor-default',
            isPrimary ? 'bg-slate-800/50 border border-slate-700/40' : 'bg-slate-800/30'
          )}>
            <div>
              <span className={cn(
                'text-xs font-medium block',
                isPrimary ? 'text-slate-300' : 'text-slate-400'
              )}>
                {label}
                {isPrimary && <span className="text-[9px] text-amber-500/70 ml-1">PRIMARIO</span>}
                {isContrarian && <span className="text-[9px] text-purple-400/70 ml-1">CONTRARIAN</span>}
              </span>
              <span className="text-[10px] text-slate-600">{sublabel}</span>
            </div>
            <div className="text-right">
              <span className={cn('text-sm font-mono font-bold block', netColor)}>
                {formatNet(currentNet)}
              </span>
              {delta != null && (
                <span className={cn('text-[10px] font-mono flex items-center justify-end gap-0.5', deltaColor)}>
                  {delta > 0
                    ? <TrendingUp className="w-2.5 h-2.5" />
                    : <TrendingDown className="w-2.5 h-2.5" />
                  }
                  {formatDelta(delta)} WoW
                </span>
              )}
            </div>
          </div>
        </TooltipTrigger>
        <TooltipContent side="top" className="max-w-xs">
          <p className="text-xs">{tooltip}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}

export function COTCard({ cot, prevCot, score, assetCategory, className }: COTCardProps) {
  if (!cot) {
    return (
      <div className={cn(
        'rounded-xl bg-slate-900/50 backdrop-blur-md border border-slate-800/50',
        'shadow-lg shadow-slate-950/50 p-6',
        className
      )}>
        <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-400 mb-4">
          Commitment of Traders
        </h3>
        <p className="text-sm text-slate-500">No COT data available</p>
      </div>
    )
  }

  // Asset class determines primary signal group
  const isCommodity = (assetCategory ?? '').toLowerCase() === 'commodity'
  const isContrarian = isCommodity

  // Direction from backend scoring engine
  const cotDir = (score?.cot_direction ?? '').toUpperCase()
  const isBullish = cotDir === 'BULL' || cotDir === 'LONG'
  const isBearish = cotDir === 'BEAR' || cotDir === 'SHORT'

  // Indices
  const primaryIndex = cot.strick_index != null ? Number(cot.strick_index) : null
  const specsIndex   = cot.large_spec_index != null ? Number(cot.large_spec_index) : null  // always Lev Funds
  const retailIndex  = cot.small_spec_index != null ? Number(cot.small_spec_index) : null  // always Retail

  // Net positions — current
  const commercialNet = Number(cot.commercial_net) || 0
  const levMoneyNet   = Number(cot.lev_money_net) || 0
  const retailNet     = Number(cot.retail_net) || 0

  // Net positions — previous week (for WoW delta)
  const prevCommercialNet = prevCot ? Number(prevCot.commercial_net) : null
  const prevLevMoneyNet   = prevCot ? Number(prevCot.lev_money_net) : null
  const prevRetailNet     = prevCot ? Number(prevCot.retail_net) : null

  // Alerts
  const isExtreme     = Boolean(cot.is_extreme)
  const extremeType   = cot.extreme_type ?? ''
  const levMoneyFlip  = cot.lev_money_flip
  const isCrowded     = Boolean(cot.lev_money_crowded)
  const isDivergence  = Boolean(cot.lev_money_bear_divergence)
  const levRoC        = Number(cot.lev_money_roc_1w) || 0

  const hasFlip = levMoneyFlip && levMoneyFlip !== 'NONE' && levMoneyFlip !== 'NO_FLIP'
  const hasAlerts = isExtreme || hasFlip || isCrowded || isDivergence

  // Contrarian tooltip for extreme badge
  const extremeTooltip = isContrarian
    ? ((primaryIndex ?? 0) >= 80
        ? 'Comerciales en extremo COMPRADOR → señal CONTRARIAN ALCISTA. Los productores compran cuando esperan subida.'
        : 'Comerciales en extremo VENDEDOR → señal CONTRARIAN BAJISTA. Productores vendiendo = anticipa caída.')
    : ((primaryIndex ?? 0) >= 80
        ? 'Hedge Funds en extremo comprado → señal directional alcista pero posición crowded.'
        : 'Hedge Funds en extremo vendido → señal directional bajista, riesgo short squeeze.')

  return (
    <MetricCard className={className}>
      {/* ── HEADER ── */}
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-400">
          Commitment of Traders
        </h3>
        <div className="flex items-center gap-2">
          <span className={cn(
            'px-2.5 py-1 rounded-lg text-xs font-semibold border',
            isBullish ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
              : isBearish ? 'bg-red-500/10 text-red-400 border-red-500/30'
              : 'bg-slate-500/10 text-slate-400 border-slate-500/30'
          )}>
            {isBullish ? '▲ BULL' : isBearish ? '▼ BEAR' : '— NEUTRAL'}
          </span>
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <button className="text-slate-500 hover:text-slate-300 transition-colors">
                  <Info className="w-4 h-4" />
                </button>
              </TooltipTrigger>
              <TooltipContent side="top" className="max-w-xs">
                <p className="text-xs">
                  {isCommodity
                    ? 'Commodities: Comerciales (Producer/Merchant) son el grupo primario. Lectura CONTRARIAN — extremo comprador = precio sube.'
                    : 'Financieros/Crypto: Leveraged Funds (Hedge Funds) son el grupo primario. Lectura DIRECTIONAL — extremo comprador = momentum alcista.'}
                </p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
      </div>

      {/* ── SECCIÓN A: ÍNDICES ── */}
      <div className="mb-4">
        <p className="text-[10px] uppercase tracking-wider text-slate-600 mb-2">A. Índices de Posicionamiento</p>
        <div className="space-y-2">
          <IndexBar
            value={primaryIndex}
            label={isCommodity ? 'Commercial Index' : 'Specs Index'}
            isPrimary
            isContrarian={isCommodity}
            tooltip={isCommodity
              ? 'Commercial Index (Productores/Comerciantes). Contrarian: >80 = señal alcista, <20 = señal bajista. Basado en dealer_net del reporte Disaggregated CFTC.'
              : 'Specs Index (Leveraged Funds / Hedge Funds). Directional: >80 = momentum alcista crowded, <20 = momentum bajista crowded. Basado en lev_money_net del reporte TFF CFTC.'}
          />
          {isCommodity ? (
            <IndexBar
              value={specsIndex}
              label="Specs Index (Lev Funds)"
              tooltip="Leveraged Funds Index — Hedge Funds con visión direccional. En Commodities es señal secundaria de confirmación."
            />
          ) : (
            <IndexBar
              value={specsIndex}
              label="Dealer Index (Banks)"
              tooltip="Dealer/Intermediary Index — Bancos sell-side. Facilitan flujo de clientes, NO tienen visión direccional propia. Referencia informativa únicamente, no usar como señal."
            />
          )}
          <IndexBar
            value={retailIndex}
            label="Retail Index (Small Specs)"
            isContrarian
            tooltip="Retail Index (Small Speculators). Siempre CONTRARIAN: >80 = señal bajista (retail comprado en techo), <20 = señal alcista (retail vendido en piso). WR histórico 57.8% a 60d."
          />
        </div>
      </div>

      {/* ── SECCIÓN B: NET POSITIONS + WOW DELTA ── */}
      <div className="mb-4">
        <p className="text-[10px] uppercase tracking-wider text-slate-600 mb-2">B. Posiciones Netas (contratos)</p>
        <div className="space-y-1.5">
          <NetPositionRow
            label="Comerciales"
            sublabel="Productores / Smart Money contrarian"
            currentNet={commercialNet}
            prevNet={prevCommercialNet}
            isPrimary={isCommodity}
            isContrarian={false}
            tooltip="Posición neta de Productores/Comerciantes. Para Commodities es el grupo primario contrarian. WoW = cambio respecto a semana anterior."
          />
          <NetPositionRow
            label="Lev Funds"
            sublabel="Hedge Funds / Especuladores"
            currentNet={levMoneyNet}
            prevNet={prevLevMoneyNet}
            isPrimary={!isCommodity}
            isContrarian={false}
            tooltip="Posición neta de Leveraged Funds (Hedge Funds). Para activos financieros es el grupo primario direccional. WoW = cambio respecto a semana anterior."
          />
          <NetPositionRow
            label="Retail"
            sublabel="Small Specs — señal siempre contrarian"
            currentNet={retailNet}
            prevNet={prevRetailNet}
            isContrarian
            tooltip="Posición neta de Small Speculators (Retail). Siempre contrarian: comprado = señal bajista, vendido = señal alcista. WR histórico 57.8% a 60d."
          />
        </div>
      </div>

      {/* ── SECCIÓN C: ALERTAS DEL EXTRACTOR ── */}
      {hasAlerts && (
        <div className="mb-4">
          <p className="text-[10px] uppercase tracking-wider text-slate-600 mb-2">C. Alertas Activas</p>
          <div className="flex flex-wrap gap-1.5">
            {isExtreme && (
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <span className={cn(
                      'px-2 py-1 rounded text-[10px] font-semibold border cursor-default',
                      isContrarian
                        ? 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                        : 'bg-orange-500/10 text-orange-400 border-orange-500/30'
                    )}>
                      ⚡ {isContrarian ? 'EXTREMO CONTRARIAN' : 'EXTREME'}
                      {extremeType ? ` · ${extremeType.replace(/_/g, ' ')}` : ''}
                    </span>
                  </TooltipTrigger>
                  <TooltipContent side="top" className="max-w-xs">
                    <p className="text-xs">{extremeTooltip}</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            )}
            {hasFlip && (
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <span className="px-2 py-1 rounded text-[10px] font-semibold border bg-purple-500/10 text-purple-400 border-purple-500/30 cursor-default">
                      🔄 FLIP: {levMoneyFlip}
                    </span>
                  </TooltipTrigger>
                  <TooltipContent side="top" className="max-w-xs">
                    <p className="text-xs">Lev Funds cruzó net position de {levMoneyFlip === 'Bull' ? 'corto a largo' : 'largo a corto'} esta semana. Cambio de convicción institucional — señal de momentum.</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            )}
            {isCrowded && (
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <span className="px-2 py-1 rounded text-[10px] font-semibold border bg-rose-500/10 text-rose-400 border-rose-500/30 cursor-default">
                      🚨 CROWDED
                    </span>
                  </TooltipTrigger>
                  <TooltipContent side="top" className="max-w-xs">
                    <p className="text-xs">Posición en extremo Y OI creciendo &gt;2% semana. Trade muy concurrido — riesgo de reversión violenta si el catalizador falla.</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            )}
            {isDivergence && (
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <span className="px-2 py-1 rounded text-[10px] font-semibold border bg-yellow-500/10 text-yellow-400 border-yellow-500/30 cursor-default">
                      ⚠ DIVERGENCE
                    </span>
                  </TooltipTrigger>
                  <TooltipContent side="top" className="max-w-xs">
                    <p className="text-xs">Precio en máximo de 20 días pero Lev Funds reduciendo posición (lev_money_roc_4w &lt; 0). Divergencia bajista — smart money saliendo mientras precio sube.</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            )}
            {Math.abs(levRoC) > 0.1 && (
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <span className={cn(
                      'px-2 py-1 rounded text-[10px] font-semibold border cursor-default',
                      levRoC > 0
                        ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                        : 'bg-red-500/10 text-red-400 border-red-500/30'
                    )}>
                      {levRoC > 0 ? '↑' : '↓'} RoC Lev {levRoC > 0 ? '+' : ''}{(levRoC * 100).toFixed(1)}%
                    </span>
                  </TooltipTrigger>
                  <TooltipContent side="top" className="max-w-xs">
                    <p className="text-xs">Rate of Change semanal de la posición de Lev Funds. Cambio &gt;10% semana indica aceleración del posicionamiento institucional.</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            )}
          </div>
        </div>
      )}

      {/* ── SECCIÓN D: OPEN INTEREST ── */}
      <div>
        <p className="text-[10px] uppercase tracking-wider text-slate-600 mb-2">D. Open Interest</p>
        <div className="grid grid-cols-3 gap-1.5">
          {[
            { label: '1W', value: Number(cot.open_interest_change_1w) },
            { label: '4W', value: Number(cot.open_interest_change_4w) },
            { label: '13W', value: Number(cot.open_interest_change_13w) },
          ].map(({ label, value }) => (
            <div key={label} className="text-center p-2 rounded-lg bg-slate-800/30">
              <span className="text-[10px] text-slate-600 block">{label}</span>
              <span className={cn(
                'text-sm font-mono font-bold',
                value > 0 ? 'text-emerald-400' : 'text-red-400'
              )}>
                {value > 0 ? '+' : ''}{value.toFixed(1)}%
              </span>
            </div>
          ))}
        </div>
        <p className="text-[10px] text-slate-600 mt-1.5 text-center">
          OI subiendo + precio subiendo = acumulación genuina. OI cayendo = posición cerrando.
        </p>
      </div>
    </MetricCard>
  )
}
