'use client'

import { useState } from 'react'
import useSWR from 'swr'
import Image from 'next/image'
import { cn } from '@/lib/utils'
import { MetricCard } from '@/components/dashboard/base/metric-card'
import {
  Zap, TrendingUp, TrendingDown, Info, AlertTriangle,
  CheckCircle2, XCircle, Circle, Expand, X, ChevronDown, ChevronUp,
  Target, Award,
} from 'lucide-react'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'

const fetcher = (url: string) => fetch(url).then(r => r.json())

export interface Setup {
  setup_id: number
  detected_at: string
  asset_name: string
  playbook_id: string
  direction: 'LONG' | 'SHORT'
  entry_level: string
  entry_price: number | null
  stop_price: number | null
  target_t1: number | null
  target_t2: number | null
  bonus_count: number
  risk_pct: number | null
  confidence: 'MIN' | 'NORMAL' | 'AAA'
  block_a_pass: boolean
  block_b_pass: boolean
  conditions_detail: Record<string, unknown> | null
  lvn_type: string
  profile_shape: string
  rate_8h: number | null
  lvn_enhanced: boolean
  dist_pct: number | null
  rr_ratio: number | null
  status: string
  setup_stage: 'FORMING' | 'CONFIRMED' | 'HOT' | null
  invalidation_reason: string | null
}

interface Props {
  assetName?: string
  className?: string
}

// ── Helpers ────────────────────────────────────────────────────────────────────

function fmt(v: number | null | undefined, asset: string): string {
  if (v == null) return '—'
  const n = Number(v)
  if (asset.match(/Euro|British|Japanese|Swiss|Australian|NZD/i)) return n.toFixed(4)
  if (n >= 1000) return n.toLocaleString('en-US', { maximumFractionDigits: 0 })
  return n.toFixed(2)
}

function rr(entry: number | null, stop: number | null, target: number | null): string | null {
  if (!entry || !stop || !target) return null
  const risk = Math.abs(entry - stop)
  const reward = Math.abs(target - entry)
  if (risk === 0) return null
  return (reward / risk).toFixed(1)
}

const PROFILE_SHAPE_LABELS: Record<string, string> = {
  P:           'Perfil en P — volumen concentrado arriba (resistencia fuerte en VAH)',
  b:           'Perfil en b — volumen concentrado abajo (soporte fuerte en VAL)',
  D:           'Perfil en D — distribución normal, POC central (zona equilibrada)',
  double_dist: 'Doble distribución — dos áreas de valor separadas (HVN en ambos extremos)',
  mixed:       'Perfil mixto — sin forma dominante clara',
}

const LVN_TYPE_LABELS: Record<string, string> = {
  tail_below:  'LVN tail inferior (rechazo bajista previo)',
  tail_above:  'LVN tail superior (rechazo alcista previo)',
  gap:         'LVN gap de volumen',
  tpo_gap:     'LVN gap de TPO',
}

export const PLAYBOOK_LABELS: Record<string, string> = {
  LVN_VAL_BOUNCE:      'LVN VAL Bounce',
  LVN_VAH_REJECTION:   'LVN VAH Rejection',
  LVN_DOUBLE_DIST:     'LVN Double Dist',
  SD_DEMAND_REACTION:  'S&D Demand Reaction',
  SD_SUPPLY_REACTION:  'S&D Supply Reaction',
}

function isSdPlaybook(playbook_id: string): boolean {
  return playbook_id === 'SD_DEMAND_REACTION' || playbook_id === 'SD_SUPPLY_REACTION'
}

function isVpPlaybook(playbook_id: string): boolean {
  return playbook_id === 'LVN_VAL_BOUNCE' || playbook_id === 'LVN_VAH_REJECTION' || playbook_id === 'LVN_DOUBLE_DIST'
}

// ── Setup Quality Classification ──────────────────────────────────────────────

type SetupQuality = 'OPTIMAL' | 'STANDARD' | 'SUBOPTIMAL'

interface QualityInfo {
  quality: SetupQuality
  expectedRate: string
  riskPct: string
  reason: string
  color: string
  bgColor: string
}

function getSetupQuality(s: Setup): QualityInfo {
  // S&D playbooks don't have quality tiers yet
  if (isSdPlaybook(s.playbook_id)) {
    return {
      quality: 'STANDARD',
      expectedRate: s.rate_8h != null ? `${s.rate_8h.toFixed(1)}%` : '—',
      riskPct: '1.0%',
      reason: 'Zona S&D intacta',
      color: 'text-amber-400',
      bgColor: 'bg-amber-500/10 border-amber-500/30',
    }
  }

  // VP/LVN playbooks have quality tiers based on LVN characteristics
  if (!isVpPlaybook(s.playbook_id)) {
    return {
      quality: 'STANDARD',
      expectedRate: s.rate_8h != null ? `${s.rate_8h.toFixed(1)}%` : '—',
      riskPct: '1.0%',
      reason: 'Setup estándar',
      color: 'text-amber-400',
      bgColor: 'bg-amber-500/10 border-amber-500/30',
    }
  }

  // Parse conditions_detail to get LVN characteristics
  const detail = s.conditions_detail as any
  const lvnZonesCount = detail?.lvn_zones_count ?? 1
  const lvnZoneSize = detail?.lvn_zone_size ?? 'medium'
  const weeksAgo = detail?.weeks_ago ?? 1

  // OPTIMAL: 1 LVN zone, medium size (6-10 bins), W-1
  if (lvnZonesCount === 1 && lvnZoneSize === 'medium' && weeksAgo === 1) {
    return {
      quality: 'OPTIMAL',
      expectedRate: '~65.9%',
      riskPct: '1.5%',
      reason: '1 LVN zone, tamaño medio (6-10 bins), W-1',
      color: 'text-emerald-400',
      bgColor: 'bg-emerald-500/10 border-emerald-500/30',
    }
  }

  // SUBOPTIMAL: 3+ LVN zones (fragmented tail)
  if (lvnZonesCount >= 3) {
    return {
      quality: 'SUBOPTIMAL',
      expectedRate: '~61.8%',
      riskPct: '0.5%',
      reason: `${lvnZonesCount} LVN zones (tail fragmentado)`,
      color: 'text-orange-400',
      bgColor: 'bg-orange-500/10 border-orange-500/30',
    }
  }

  // STANDARD: 1-2 LVN zones, small/large, or W-2
  const sizeDesc = lvnZoneSize === 'small' ? 'pequeño' : lvnZoneSize === 'large' ? 'grande' : 'medio'
  const weekDesc = weeksAgo === 2 ? 'W-2' : 'W-1'
  return {
    quality: 'STANDARD',
    expectedRate: '~62-64%',
    riskPct: '1.0%',
    reason: `${lvnZonesCount} LVN zone${lvnZonesCount > 1 ? 's' : ''}, tamaño ${sizeDesc}, ${weekDesc}`,
    color: 'text-amber-400',
    bgColor: 'bg-amber-500/10 border-amber-500/30',
  }
}

// ── Volatility State Badge ────────────────────────────────────────────────────

function VolatilityStateBadge({ state }: { state: string }) {
  const config = {
    EXPANSION_READY: {
      icon: '🔥',
      label: 'EXPANSION READY',
      desc: 'Ideal setups active — high volatility expected',
      color: 'text-orange-400',
      bg: 'bg-orange-500/10',
      border: 'border-orange-500/30',
    },
    MODERATE_EXPANSION: {
      icon: '⚡',
      label: 'MODERATE EXPANSION',
      desc: 'VAL/VAH active — moderate movement expected',
      color: 'text-amber-400',
      bg: 'bg-amber-500/10',
      border: 'border-amber-500/30',
    },
    CONSOLIDATION: {
      icon: '📊',
      label: 'CONSOLIDATION',
      desc: 'Scalps only — low volatility, range-bound',
      color: 'text-slate-400',
      bg: 'bg-slate-500/10',
      border: 'border-slate-600/30',
    },
  }[state] ?? {
    icon: '📊',
    label: state,
    desc: 'Volatility state',
    color: 'text-slate-400',
    bg: 'bg-slate-500/10',
    border: 'border-slate-600/30',
  }

  return (
    <div className={cn('flex items-center gap-2 px-3 py-2 rounded-lg border', config.bg, config.border)}>
      <span className="text-base">{config.icon}</span>
      <div className="flex-1">
        <p className={cn('text-xs font-bold', config.color)}>{config.label}</p>
        <p className="text-[10px] text-slate-500">{config.desc}</p>
      </div>
    </div>
  )
}

// ── ATR Context Section ────────────────────────────────────────────────────────

function AtrContextSection({ atrContext }: { atrContext: any }) {
  const dailyConsumed = atrContext.daily_consumed ?? 0
  const weeklyConsumed = atrContext.weekly_consumed ?? 0
  const compressionDays = atrContext.compression_days ?? 0
  const volatilityRegime = atrContext.volatility_regime ?? 'NORMAL'

  const dailyStatus =
    dailyConsumed > 80 ? { label: '🔴 EXHAUSTO', color: 'text-red-400' } :
    dailyConsumed > 60 ? { label: '🟡 ALTO', color: 'text-amber-400' } :
    { label: '🟢 DISPONIBLE', color: 'text-emerald-400' }

  return (
    <div className="space-y-2 p-3 bg-slate-800/50 rounded-lg border border-slate-700/30">
      <h4 className="text-xs font-bold text-slate-400">ATR Context (Block C)</h4>
      <div className="grid grid-cols-2 gap-2 text-xs">
        <div>
          <span className="text-slate-500">Daily consumed:</span>
          <span className={cn('ml-2 font-mono font-bold', dailyStatus.color)}>
            {dailyConsumed.toFixed(1)}%
          </span>
          <span className="ml-1 text-[10px]">{dailyStatus.label}</span>
        </div>
        <div>
          <span className="text-slate-500">Weekly consumed:</span>
          <span className="ml-2 font-mono text-slate-300">
            {weeklyConsumed.toFixed(1)}%
          </span>
        </div>
        <div>
          <span className="text-slate-500">Compression days:</span>
          <span className={cn(
            'ml-2 font-mono',
            compressionDays >= 2 ? 'text-orange-400 font-bold' : 'text-slate-300'
          )}>
            {compressionDays}
          </span>
          {compressionDays >= 2 && (
            <span className="ml-1 text-[10px] text-orange-400">⚡ Breakout setup</span>
          )}
        </div>
        <div>
          <span className="text-slate-500">Volatility regime:</span>
          <span className="ml-2 font-mono text-slate-300">
            {volatilityRegime}
          </span>
        </div>
      </div>
    </div>
  )
}

// ── Bonuses Section ────────────────────────────────────────────────────────────

function BonusesSection({ bonuses }: { bonuses: any[] }) {
  const activeBonuses = bonuses.filter(b => b.active)
  const inactiveBonuses = bonuses.filter(b => !b.active)

  return (
    <div className="space-y-2 p-3 bg-slate-800/50 rounded-lg border border-slate-700/30">
      <h4 className="text-xs font-bold text-slate-400">
        Bonuses (Block E) — {activeBonuses.length}/{bonuses.length} active
      </h4>
      <div className="space-y-1">
        {activeBonuses.map(b => (
          <div key={b.id} className="flex items-start gap-2 text-xs">
            <CheckCircle2 className="w-3 h-3 text-emerald-400 shrink-0 mt-0.5" />
            <div className="flex-1">
              <span className="text-emerald-400 font-semibold">{b.id}:</span>
              <span className="text-slate-300 ml-1">{b.label}</span>
              {b.detail && (
                <span className="text-slate-500 text-[10px] ml-1">({b.detail})</span>
              )}
            </div>
          </div>
        ))}
        {inactiveBonuses.length > 0 && (
          <details className="mt-2">
            <summary className="text-[10px] text-slate-600 cursor-pointer hover:text-slate-500">
              Show {inactiveBonuses.length} inactive bonus{inactiveBonuses.length > 1 ? 'es' : ''}
            </summary>
            <div className="space-y-1 mt-1 pl-2">
              {inactiveBonuses.map(b => (
                <div key={b.id} className="flex items-start gap-2 text-xs">
                  <XCircle className="w-3 h-3 text-slate-600 shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <span className="text-slate-600 font-semibold">{b.id}:</span>
                    <span className="text-slate-600 ml-1">{b.label}</span>
                    {b.detail && (
                      <span className="text-slate-700 text-[10px] ml-1">({b.detail})</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </details>
        )}
      </div>
    </div>
  )
}

// ── Warnings Section ───────────────────────────────────────────────────────────

function WarningsSection({ warnings }: { warnings: string[] }) {
  return (
    <div className="space-y-2 p-3 bg-amber-500/10 border border-amber-500/30 rounded-lg">
      <h4 className="text-xs font-bold text-amber-400 flex items-center gap-1">
        <AlertTriangle className="w-3.5 h-3.5" />
        ATR Warnings (Block F)
      </h4>
      <ul className="space-y-1">
        {warnings.map((w, i) => (
          <li key={i} className="text-xs text-amber-300 flex items-start gap-1.5">
            <span className="text-amber-500 shrink-0">•</span>
            <span>{w}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

function narrativeText(s: Setup): string {
  // PRIORITY: Use dynamic scenario_narrative if available (updated by update_active_setups)
  const dynamicNarrative = (s.conditions_detail as any)?.scenario_narrative
  if (dynamicNarrative && typeof dynamicNarrative === 'string') {
    return dynamicNarrative
  }

  // FALLBACK: Generate static narrative (legacy behavior)
  const isLong  = s.direction === 'LONG'
  const accion  = isLong ? 'long' : 'short'
  const stopDir = isLong ? 'bajo' : 'sobre'
  
  // Extract volatility state from conditions_detail
  const volatilityState = (s.conditions_detail as any)?.playbook_context?.volatility_state ?? null

  const priceFmt = (v: number | null) => {
    if (v == null) return null
    const n = Number(v)
    if (s.asset_name?.match(/Euro|British|Japanese|Swiss|Australian|NZD/i)) return n.toFixed(4)
    if (n >= 1000) return n.toLocaleString('en-US', { maximumFractionDigits: 0 })
    return n.toFixed(2)
  }

  const entryFmt = priceFmt(s.entry_price)
  const stopFmt  = priceFmt(s.stop_price)
  const t1Fmt    = priceFmt(s.target_t1)
  const distFmt  = s.dist_pct != null ? Math.abs(Number(s.dist_pct)).toFixed(2) : null
  const hrFmt    = s.rate_8h  != null ? `${Number(s.rate_8h).toFixed(1)}%${s.lvn_enhanced ? '★' : ''}` : null
  const rrFmt    = s.rr_ratio != null ? Number(s.rr_ratio).toFixed(1) : null

  // Get setup quality for VP playbooks
  const qualityInfo = getSetupQuality(s)
  const qualityText = isVpPlaybook(s.playbook_id)
    ? `Setup ${qualityInfo.quality} (${qualityInfo.reason}) — tasa esperada ${qualityInfo.expectedRate}, riesgo sugerido ${qualityInfo.riskPct}.`
    : ''

  // Add volatility state context to conviction
  const volatilityContext = volatilityState
    ? volatilityState === 'EXPANSION_READY'
      ? 'Estado: EXPANSION READY — ideal setups activos, alta probabilidad de alcanzar niveles extremos.'
      : volatilityState === 'MODERATE_EXPANSION'
      ? 'Estado: MODERATE EXPANSION — puede alcanzar VAL/VAH pero probablemente no los tails.'
      : 'Estado: CONSOLIDATION — baja volatilidad, solo scalps o niveles intermedios.'
    : ''

  const conviccion = [
    qualityText,
    hrFmt ? `Tasa histórica de reacción: ${hrFmt}.` : '',
    volatilityContext,
    s.bonus_count > 0
      ? `${s.bonus_count} confirmador${s.bonus_count > 1 ? 'es' : ''} externo${s.bonus_count > 1 ? 's' : ''} activo${s.bonus_count > 1 ? 's' : ''} (COT / Val / OI / Seas) suman convicción.`
      : 'Sin confirmadores externos activos — reducir tamaño.',
  ].filter(Boolean).join(' ')

  // ── S&D Zone Reaction narrative ────────────────────────────────────────────
  if (isSdPlaybook(s.playbook_id)) {
    const zonaType = isLong ? 'demanda (DBR)' : 'oferta (RBD)'
    const proxLabel = isLong ? 'proximal (base_high)' : 'proximal (base_low)'
    const rechazo  = isLong ? 'rechazo alcista' : 'rechazo bajista'
    const zoneDesc = s.entry_level ?? (isLong ? 'zona de demanda' : 'zona de oferta')

    const monitoreo = entryFmt
      ? `Precio aproximándose a zona de ${zonaType} en ${entryFmt}${distFmt ? ` — a ${distFmt}% del ${proxLabel}` : ''}. Zona institucional intacta formada por base candle.`
      : `Precio aproximándose a zona de ${zonaType}. Zona institucional intacta formada por base candle.`

    const busqueda = isLong
      ? `Buscamos ${rechazo} desde el techo del base (proximal). Si el precio toca la zona y defiende, el objetivo es el distal (base_low) → ${t1Fmt ?? '—'}.`
      : `Buscamos ${rechazo} desde el piso del base (proximal). Si el precio toca la zona y rechaza, el objetivo es el distal (base_high) → ${t1Fmt ?? '—'}.`

    let ejecucion = `Confirmación en 1H/15M: doble wick, swing interno o candle flip desde ${zoneDesc}.`
    if (stopFmt && t1Fmt) {
      ejecucion += ` Stop ${stopDir} del proximal en ${stopFmt}, T1 en ${t1Fmt}.`
      if (rrFmt) ejecucion += ` R:R ${rrFmt}×.`
    }

    return [monitoreo, busqueda, ejecucion, conviccion].filter(Boolean).join(' ')
  }

  // ── VP / LVN narrative (PB001) ─────────────────────────────────────────────
  const nivel   = isLong ? 'VAL' : 'VAH'
  const destino = isLong ? 'VAH' : 'VAL'
  const rechazo = isLong ? 'rechazo alcista' : 'rechazo bajista'

  const monitoreo = entryFmt
    ? `Estamos monitoreando el ${nivel} en ${entryFmt}${distFmt ? ` — el precio está a ${distFmt}% del nivel` : ''}. Es una zona institucional clave del Volume Profile de la semana anterior.`
    : `Estamos monitoreando el ${nivel} — zona institucional clave del Volume Profile de la semana anterior.`

  const lvnDesc = s.lvn_type ? (LVN_TYPE_LABELS[s.lvn_type] ?? '') : ''
  const busqueda = isLong
    ? `Buscamos que el precio llegue a ese nivel y muestre un ${rechazo}${lvnDesc ? ` — hay un LVN (${lvnDesc.toLowerCase()}) debajo que limpia la zona rápido si el ${nivel} defiende` : ''}. Si se confirma, el objetivo es el POC → ${destino}.`
    : `Buscamos que el precio llegue a ese nivel y muestre un ${rechazo}${lvnDesc ? ` — hay un LVN (${lvnDesc.toLowerCase()}) encima que limpia la zona rápido si el ${nivel} rechaza` : ''}. Si se confirma, el objetivo es el POC → ${destino}.`

  let ejecucion = `Para entrar ${accion}, esperamos confirmación en 1H/15M: doble wick, swing interno o candle flip sobre el nivel.`
  if (stopFmt && t1Fmt) {
    ejecucion += ` Stop ${stopDir} del LVN en ${stopFmt}, T1 en ${t1Fmt}.`
    if (rrFmt) ejecucion += ` R:R ${rrFmt}×.`
  }

  return [monitoreo, busqueda, ejecucion, conviccion].filter(Boolean).join(' ')
}

// ── Checklist blocks ────────────────────────────────────────────────────────────

function checklistBlocks(s: Setup) {
  const isLong  = s.direction === 'LONG'
  const precioFmt = s.entry_price != null
    ? Number(s.entry_price).toLocaleString('en-US', { maximumFractionDigits: 4 })
    : '—'
  const stopFmt = s.stop_price != null
    ? Number(s.stop_price).toLocaleString('en-US', { maximumFractionDigits: 4 })
    : null
  const t1Fmt = s.target_t1 != null
    ? Number(s.target_t1).toLocaleString('en-US', { maximumFractionDigits: 4 })
    : null
  const t2Fmt = s.target_t2 != null
    ? Number(s.target_t2).toLocaleString('en-US', { maximumFractionDigits: 4 })
    : null

  const rrDesc = (() => {
    if (!stopFmt || !t1Fmt) return 'Stop y T1 no calculados — no operar hasta tener niveles definidos.'
    const rrVal = s.rr_ratio != null ? Number(s.rr_ratio) : null
    const rrText = rrVal != null
      ? ` R:R ${rrVal.toFixed(1)}× ${rrVal >= 2.0 ? '✅' : '❌ R:R < 2.0 — setup inaceptable'}`
      : ''
    return `Stop: ${stopFmt} · T1: ${t1Fmt}${t2Fmt ? ` · T2: ${t2Fmt}` : ''}.${rrText}`
  })()

  // ── S&D checklist ───────────────────────────────────────────────────────────
  if (isSdPlaybook(s.playbook_id)) {
    const zonaLabel = isLong ? 'zona de demanda (DBR)' : 'zona de oferta (RBD)'
    const proxLabel = isLong ? 'proximal = base_high (techo del base)' : 'proximal = base_low (piso del base)'
    const distLabel = isLong ? 'distal = base_low' : 'distal = base_high'
    const zoneType  = s.entry_level ?? (isLong ? 'DBR' : 'RBD')
    return [
      {
        id: 'A', label: 'Contexto macro + trend',
        desc: isLong
          ? 'Trend 20d no bajista (signal_20d ≠ -1). Asset válido para LONG en S&D.'
          : 'Trend 20d no alcista (signal_20d ≠ +1). Asset válido para SHORT en S&D.',
      },
      {
        id: 'B', label: `Zona intacta — ${zonaLabel}`,
        desc: `${zoneType} is_active=TRUE. ${proxLabel}. Precio dentro del 1% del proximal (${precioFmt}).`,
      },
      {
        id: 'C', label: 'Entry model',
        desc: `Entrada en proximal (${precioFmt}). Esperar EM1 (doble wick), EM2 (internal swing) o EM4 (candle flip) en 1H/15M desde la zona.`,
      },
      {
        id: 'D', label: 'Stop + Target',
        desc: `${rrDesc} Target = ${distLabel} (borde lejano de la zona base).`,
      },
      {
        id: 'E', label: 'Convicción bonus',
        desc: (() => {
          const stageLabel = s.setup_stage === 'HOT' ? ' 🔥 Stage: HOT' : s.setup_stage === 'CONFIRMED' ? ' Stage: CONFIRMED' : ' Stage: FORMING'
          if (s.bonus_count > 0)
            return `${s.bonus_count} confirmador${s.bonus_count > 1 ? 'es' : ''} externo${s.bonus_count > 1 ? 's' : ''} activo${s.bonus_count > 1 ? 's' : ''} (COT / Val / BG / Seas). Tamaño: ${s.bonus_count >= 4 ? '1.5% — setup AAA' : '1.0% — tamaño normal'}.${stageLabel}`
          return `Sin confirmadores externos. Tamaño mínimo: 0.5% del capital.${stageLabel}`
        })(),
      },
      {
        id: 'F', label: 'Sin invalidación',
        desc: s.invalidation_reason
          ? `⚠ Activa: ${s.invalidation_reason}`
          : isLong
            ? 'Zona no testeada más de 1× (touch_count=0). Ninguna barra cerró por debajo del distal.'
            : 'Zona no testeada más de 1× (touch_count=0). Ninguna barra cerró por encima del distal.',
      },
    ]
  }

  // ── VP / LVN checklist (PB001) ──────────────────────────────────────────────
  const nivel   = isLong ? 'VAL' : 'VAH'
  const lvnDesc = s.lvn_type ? (LVN_TYPE_LABELS[s.lvn_type] ?? s.lvn_type) : 'LVN adyacente'
  return [
    {
      id: 'A', label: 'Contexto macro',
      desc: isLong
        ? 'Asset válido para LONG en este playbook. Sin evento HIGH impact próximo.'
        : 'Asset válido para SHORT en este playbook. Sin evento HIGH impact próximo.',
    },
    {
      id: 'B', label: `${nivel} + LVN`,
      desc: `Precio dentro del ±1.5% del ${nivel} (${precioFmt}). ${lvnDesc} — zona donde el precio nunca fue aceptado.`,
    },
    {
      id: 'C', label: 'Entry model',
      desc: `Nivel de entrada calculado: ${precioFmt}. Esperar EM1 (doble wick), EM2 (internal swing) o EM4 (candle flip) en 1H/15M antes de ejecutar.`,
    },
    {
      id: 'D', label: 'Stop + Targets',
      desc: rrDesc,
    },
    {
      id: 'E', label: 'Convicción + Sizing',
      desc: (() => {
        const qualityInfo = getSetupQuality(s)
        const stageLabel = s.setup_stage === 'HOT' ? ' 🔥 Stage: HOT' : s.setup_stage === 'CONFIRMED' ? ' Stage: CONFIRMED' : ' Stage: FORMING'
        
        // Base risk from setup quality
        const baseRisk = qualityInfo.riskPct
        
        // Adjust for bonus confirmers
        let finalRisk = baseRisk
        let sizingReason = `Setup ${qualityInfo.quality} (base: ${baseRisk})`
        
        if (s.bonus_count >= 3) {
          finalRisk = '1.5%'
          sizingReason += ` + ${s.bonus_count} confirmadores → AAA sizing`
        } else if (s.bonus_count > 0) {
          sizingReason += ` + ${s.bonus_count} confirmador${s.bonus_count > 1 ? 'es' : ''}`
        } else {
          sizingReason += ' sin confirmadores externos'
        }
        
        return `${sizingReason}. Riesgo final: ${finalRisk} del capital.${stageLabel}`
      })(),
    },
    {
      id: 'F', label: 'Sin invalidación',
      desc: s.invalidation_reason
        ? `⚠ Activa: ${s.invalidation_reason}`
        : isLong
          ? 'Ninguna barra cerró por debajo del LVN. Nivel no testeado 3× esta semana.'
          : 'Ninguna barra cerró por encima del LVN. Nivel no testeado 3× esta semana.',
    },
  ]
}

function blockStatus(id: string, s: Setup): 'pass' | 'fail' | 'pending' {
  if (id === 'A') return s.block_a_pass ? 'pass' : 'fail'
  if (id === 'B') return s.block_b_pass ? 'pass' : 'fail'
  if (id === 'C') return s.entry_price != null ? 'pass' : 'fail'
  if (id === 'D') return (s.stop_price != null && s.target_t1 != null) ? 'pass' : 'fail'
  if (id === 'E') return s.bonus_count > 0 ? 'pass' : 'pending'
  if (id === 'F') return s.invalidation_reason ? 'fail' : 'pass'
  return 'pending'
}

function BlockIcon({ status }: { status: 'pass' | 'fail' | 'pending' }) {
  if (status === 'pass') return <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
  if (status === 'fail') return <XCircle className="w-3.5 h-3.5 text-red-400 shrink-0" />
  return <Circle className="w-3.5 h-3.5 text-slate-600 shrink-0" />
}

// ── Dynamic Setup State Detection ──────────────────────────────────────────────

type SetupState = 'AT_LEVEL' | 'APPROACHING' | 'REACTED' | 'WAITING' | 'UNKNOWN'

function getSetupState(narrative: string | undefined): SetupState {
  if (!narrative) return 'UNKNOWN'
  if (narrative.includes('Precio EN ')) return 'AT_LEVEL'
  if (narrative.includes('acercándose a')) return 'APPROACHING'
  if (narrative.includes('tocó') && narrative.includes('rebotó')) return 'REACTED'
  if (narrative.includes('Esperando acercamiento')) return 'WAITING'
  return 'UNKNOWN'
}

const STATE_CONFIG = {
  AT_LEVEL: {
    label: 'AT LEVEL',
    bg: 'bg-amber-500/20',
    text: 'text-amber-300',
    border: 'border-amber-500/30',
    icon: '🎯'
  },
  APPROACHING: {
    label: 'APPROACHING',
    bg: 'bg-blue-500/20',
    text: 'text-blue-300',
    border: 'border-blue-500/30',
    icon: '→'
  },
  REACTED: {
    label: 'REACTED',
    bg: 'bg-emerald-500/20',
    text: 'text-emerald-300',
    border: 'border-emerald-500/30',
    icon: '✓'
  },
  WAITING: {
    label: 'WAITING',
    bg: 'bg-slate-500/20',
    text: 'text-slate-400',
    border: 'border-slate-500/30',
    icon: '⏳'
  },
  UNKNOWN: {
    label: 'ACTIVE',
    bg: 'bg-slate-500/20',
    text: 'text-slate-400',
    border: 'border-slate-500/30',
    icon: '•'
  }
} as const

// ── SetupCard (expanded) ───────────────────────────────────────────────────────

function SetupCard({ setup, assetName }: { setup: Setup; assetName?: string }) {
  const [imgOpen, setImgOpen] = useState(false)
  const [checklistOpen, setChecklistOpen] = useState(false)

  const isLong = setup.direction === 'LONG'
  const hasAllRequired = setup.block_a_pass && setup.block_b_pass
  const resolvedAsset = assetName ?? setup.asset_name
  // Cache-busting: add timestamp to force reload when charts are regenerated
  const timestamp = Math.floor(Date.now() / (1000 * 60)) // Updates every minute
  const imagePath = `/api/asset/${encodeURIComponent(resolvedAsset)}/charts/vp/${resolvedAsset.replace(/\s+/g, '_')}_vp.png?v=${timestamp}`

  const rrT1 = rr(setup.entry_price, setup.stop_price, setup.target_t1)
  const rrT2 = rr(setup.entry_price, setup.stop_price, setup.target_t2)

  return (
    <div className={cn(
      'rounded-xl border overflow-hidden',
      isLong ? 'border-emerald-500/25 bg-emerald-500/5' : 'border-red-500/25 bg-red-500/5'
    )}>

      {/* ── Header bar ── */}
      <div className={cn(
        'flex items-center justify-between px-4 py-3 border-b',
        isLong ? 'bg-emerald-500/10 border-emerald-500/20' : 'bg-red-500/10 border-red-500/20'
      )}>
        <div className="flex items-center gap-2">
          {isLong
            ? <TrendingUp className="w-4 h-4 text-emerald-400" />
            : <TrendingDown className="w-4 h-4 text-red-400" />}
          <span className={cn('text-sm font-bold', isLong ? 'text-emerald-400' : 'text-red-400')}>
            {setup.direction}
          </span>
          <span className="text-xs text-slate-400 font-mono">· {PLAYBOOK_LABELS[setup.playbook_id] ?? setup.playbook_id}</span>
        </div>
        <div className="flex items-center gap-2">
          {/* Dynamic State Badge */}
          {(() => {
            const narrative = (setup.conditions_detail as any)?.scenario_narrative
            const state = getSetupState(narrative)
            const stateConfig = STATE_CONFIG[state]
            return (
              <span className={cn(
                'text-[10px] font-bold px-1.5 py-0.5 rounded border uppercase tracking-wide',
                stateConfig.bg, stateConfig.text, stateConfig.border
              )}>
                {stateConfig.icon} {stateConfig.label}
              </span>
            )
          })()}
          {/* Setup Quality */}
          {isVpPlaybook(setup.playbook_id) && (() => {
            const qualityInfo = getSetupQuality(setup)
            return (
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <span className={cn(
                      'text-[10px] font-bold px-1.5 py-0.5 rounded border cursor-default',
                      qualityInfo.bgColor,
                      qualityInfo.color
                    )}>
                      <Award className="w-3 h-3 inline mr-0.5" />
                      {qualityInfo.quality}
                    </span>
                  </TooltipTrigger>
                  <TooltipContent side="bottom" className="max-w-64 text-xs">
                    <p className="font-semibold mb-1">{qualityInfo.reason}</p>
                    <p>Expected rate: {qualityInfo.expectedRate}</p>
                    <p>Base risk: {qualityInfo.riskPct}</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            )
          })()}
          {/* Setup Stage */}
          {setup.setup_stage && (
            <span className={cn(
              'text-[10px] font-bold px-1.5 py-0.5 rounded border',
              setup.setup_stage === 'HOT'       ? 'bg-orange-500/20 text-orange-400 border-orange-500/40' :
              setup.setup_stage === 'CONFIRMED' ? 'bg-sky-500/20 text-sky-400 border-sky-500/30' :
                                                  'bg-slate-500/15 text-slate-400 border-slate-600/30'
            )}>
              {setup.setup_stage === 'HOT' ? '🔥 HOT' : setup.setup_stage}
            </span>
          )}
          {/* HR% */}
          {setup.rate_8h && (
            <span className={cn(
              'text-xs font-bold font-mono px-2 py-0.5 rounded border',
              Number(setup.rate_8h) >= 70 ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30' :
              Number(setup.rate_8h) >= 60 ? 'text-amber-400 bg-amber-500/10 border-amber-500/30' :
                                            'text-slate-400 bg-slate-700/30 border-slate-600/30'
            )}>
              HR {Number(setup.rate_8h).toFixed(1)}%{setup.lvn_enhanced ? '★' : ''}
            </span>
          )}
          {/* Confidence */}
          <span className={cn(
            'text-[10px] font-bold px-1.5 py-0.5 rounded border',
            setup.confidence === 'AAA'    ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30' :
            setup.confidence === 'NORMAL' ? 'bg-amber-500/15 text-amber-400 border-amber-500/30' :
                                            'bg-slate-500/15 text-slate-400 border-slate-600/30'
          )}>
            {setup.confidence}
          </span>
        </div>
      </div>

      {/* ── Narrative ── */}
      <div className="px-4 pt-3 pb-2">
        <p className="text-xs text-slate-400 leading-relaxed">
          {narrativeText(setup)}
        </p>
      </div>

      {/* ── Volatility State Badge ── */}
      {setup.conditions_detail?.playbook_context?.volatility_state && (
        <div className="mx-4 mb-3">
          <VolatilityStateBadge state={setup.conditions_detail.playbook_context.volatility_state} />
        </div>
      )}

      {/* ── ATR Context (Block C) ── */}
      {setup.conditions_detail?.block_e?.atr_context && (
        <div className="mx-4 mb-3">
          <AtrContextSection atrContext={setup.conditions_detail.block_e.atr_context} />
        </div>
      )}

      {/* ── Bonuses Detail (Block E) ── */}
      {setup.conditions_detail?.block_e?.bonuses && (
        <div className="mx-4 mb-3">
          <BonusesSection bonuses={setup.conditions_detail.block_e.bonuses} />
        </div>
      )}

      {/* ── Warnings (Block F) ── */}
      {setup.conditions_detail?.playbook_context?.atr_warnings && setup.conditions_detail.playbook_context.atr_warnings.length > 0 && (
        <div className="mx-4 mb-3">
          <WarningsSection warnings={setup.conditions_detail.playbook_context.atr_warnings} />
        </div>
      )}

      {/* ── VP Image ── */}
      <div
        className="mx-4 mb-3 rounded-lg overflow-hidden bg-slate-800/40 cursor-pointer group relative"
        onClick={() => setImgOpen(true)}
      >
        <div className="aspect-video relative">
          <Image
            src={imagePath}
            alt={`VP Chart ${resolvedAsset}`}
            fill
            className="object-contain"
            onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }}
          />
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <span className="text-[10px] text-slate-600 bg-slate-900/70 px-2 py-0.5 rounded">
              Volume Profile W-1 · W-2
            </span>
          </div>
          <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
            <div className="bg-slate-800/90 rounded p-1">
              <Expand className="w-3.5 h-3.5 text-slate-400" />
            </div>
          </div>
        </div>
      </div>

      {/* ── Levels grid ── */}
      <div className="mx-4 mb-3 grid grid-cols-2 gap-2">
        {/* Entry */}
        <div className="bg-slate-800/40 rounded-lg px-3 py-2 border border-slate-700/30">
          <p className="text-[9px] text-slate-500 uppercase tracking-wide mb-0.5">Entry</p>
          <p className="text-xs font-bold text-slate-200 font-mono">
            {setup.entry_level}
            {setup.entry_price && (
              <span className="text-slate-400 ml-1">{fmt(setup.entry_price, resolvedAsset)}</span>
            )}
          </p>
          {setup.dist_pct != null && (
            <p className="text-[9px] text-slate-600 mt-0.5">
              {Math.abs(Number(setup.dist_pct)).toFixed(2)}% del precio actual
            </p>
          )}
        </div>
        {/* Stop */}
        <div className="bg-slate-800/40 rounded-lg px-3 py-2 border border-slate-700/30">
          <p className="text-[9px] text-slate-500 uppercase tracking-wide mb-0.5">Stop</p>
          <p className="text-xs font-bold text-red-400/80 font-mono">
            {fmt(setup.stop_price, resolvedAsset)}
          </p>
          {setup.risk_pct && (
            <p className="text-[9px] text-slate-600 mt-0.5">Risk {setup.risk_pct}%</p>
          )}
        </div>
        {/* T1 */}
        <div className="bg-slate-800/40 rounded-lg px-3 py-2 border border-slate-700/30">
          <p className="text-[9px] text-slate-500 uppercase tracking-wide mb-0.5">Target T1</p>
          <p className="text-xs font-bold text-emerald-400/80 font-mono">
            {fmt(setup.target_t1, resolvedAsset)}
          </p>
          {rrT1 && <p className="text-[9px] text-slate-600 mt-0.5">R:R {rrT1}×</p>}
        </div>
        {/* T2 */}
        <div className="bg-slate-800/40 rounded-lg px-3 py-2 border border-slate-700/30">
          <p className="text-[9px] text-slate-500 uppercase tracking-wide mb-0.5">Target T2</p>
          <p className="text-xs font-bold text-emerald-400/60 font-mono">
            {fmt(setup.target_t2, resolvedAsset)}
          </p>
          {rrT2 && <p className="text-[9px] text-slate-600 mt-0.5">R:R {rrT2}×</p>}
        </div>
      </div>

      {/* ── Checklist toggle ── */}
      <button
        onClick={() => setChecklistOpen(v => !v)}
        className={cn(
          'w-full flex items-center justify-between px-4 py-2.5 border-t text-xs font-semibold transition-colors',
          'border-slate-700/30 text-slate-400 hover:text-slate-300 hover:bg-slate-800/30',
          !hasAllRequired && 'text-amber-400/80 hover:text-amber-400'
        )}
      >
        <div className="flex items-center gap-2">
          {!hasAllRequired && <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />}
          <span>Checklist {PLAYBOOK_LABELS[setup.playbook_id] ?? setup.playbook_id}</span>
          <span className="text-[10px] font-normal text-slate-600">
            {checklistBlocks(setup).filter(b => blockStatus(b.id, setup) === 'pass').length}/6 bloques
          </span>
        </div>
        {checklistOpen
          ? <ChevronUp className="w-3.5 h-3.5" />
          : <ChevronDown className="w-3.5 h-3.5" />}
      </button>

      {checklistOpen && (
        <div className="px-4 pb-4 pt-2 space-y-1.5 border-t border-slate-700/20">
          {checklistBlocks(setup).map(b => {
            const status = blockStatus(b.id, setup)
            return (
              <div key={b.id} className="flex items-start gap-2.5">
                <BlockIcon status={status} />
                <div className="min-w-0">
                  <p className={cn(
                    'text-xs font-semibold',
                    status === 'pass' ? 'text-emerald-400' :
                    status === 'fail' ? 'text-red-400' : 'text-slate-500'
                  )}>
                    <span className="font-mono text-[10px] mr-1 text-slate-600">Bloque {b.id}</span>
                    {b.label}
                  </p>
                  <p className="text-[10px] text-slate-600 leading-relaxed">{b.desc}</p>
                </div>
              </div>
            )
          })}
          {setup.bonus_count > 0 && (
            <p className="text-[10px] text-emerald-500/60 pt-1">
              +{setup.bonus_count} bonus activo{setup.bonus_count > 1 ? 's' : ''} (E confirmado)
            </p>
          )}
          {setup.invalidation_reason && (
            <p className="text-[10px] text-red-400/70 pt-1">
              ⚠ Invalidación: {setup.invalidation_reason}
            </p>
          )}
        </div>
      )}

      {/* ── Footer ── */}
      <div className="px-4 py-2 border-t border-slate-700/20 flex items-center justify-between">
        <span className="text-[10px] text-slate-600">
          Detectado {new Date(setup.detected_at).toLocaleDateString('es-CL', { day: '2-digit', month: 'short' })}
        </span>
        {setup.bonus_count > 0 && (
          <span className="text-[10px] text-emerald-500/60 font-semibold">
            +{setup.bonus_count} bonus
          </span>
        )}
      </div>

      {/* ── Fullscreen VP image ── */}
      <Dialog open={imgOpen} onOpenChange={setImgOpen}>
        <DialogContent className="max-w-[95vw] sm:max-w-[95vw] w-[95vw] p-0 bg-slate-900 border-slate-800">
          <DialogTitle className="sr-only">VP Chart — {resolvedAsset}</DialogTitle>
          <div className="relative">
            <button
              onClick={() => setImgOpen(false)}
              className="absolute top-3 right-3 z-10 p-2 rounded-full bg-slate-800/90 hover:bg-slate-700 transition-colors"
            >
              <X className="w-5 h-5 text-slate-400" />
            </button>
            <div className="relative w-full" style={{ aspectRatio: '16/6.5' }}>
              <Image
                src={imagePath}
                alt={`Volume Profile ${resolvedAsset}`}
                fill
                className="object-contain"
              />
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}

// ── ActiveSetupsCard ───────────────────────────────────────────────────────────

export function ActiveSetupsCard({ assetName, className }: Props) {
  const url = assetName
    ? `/api/setups?asset=${encodeURIComponent(assetName)}&status=ACTIVE&days=3`
    : `/api/setups?status=ACTIVE&days=7`

  const { data, isLoading } = useSWR<{ setups: Setup[]; count?: number }>(url, fetcher, {
    refreshInterval: 300000,
  })

  const setups: Setup[] = data?.setups ?? []

  return (
    <MetricCard className={className}>
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Zap className="w-4 h-4 text-amber-400" />
          <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-400">
            Playbook Setups
          </h3>
          {setups.length > 0 && (
            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-amber-500/15 text-amber-400 border border-amber-500/30">
              {setups.length}
            </span>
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
              <p className="text-xs font-semibold mb-1">VP/LVN Setups — 3 tipos de entrada</p>
              <p className="text-xs text-slate-400">
                • LVN VAL Bounce (LONG) — precio en VAL con LVN cercano
                • LVN VAH Rejection (SHORT) — precio en VAH con LVN cercano
                • LVN Double Dist — gap entre distribuciones con LVN
                HR% = tasa histórica de reacción del nivel VP.
              </p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="space-y-3">
          {[1, 2].map(i => (
            <div key={i} className="h-64 rounded-xl bg-slate-800/30 animate-pulse" />
          ))}
        </div>
      ) : setups.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-10 text-slate-600">
          <Zap className="w-8 h-8 mb-2 opacity-30" />
          <p className="text-sm">Sin setups activos</p>
          <p className="text-[10px] mt-1 text-slate-700">
            {assetName
              ? 'Ningún playbook activo para este asset hoy'
              : 'Ningún asset en zona de entrada hoy'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {setups.map(s => (
            <SetupCard key={s.setup_id} setup={s} assetName={assetName} />
          ))}
        </div>
      )}
    </MetricCard>
  )
}

// ── Compact badge for Asset Detail header ──────────────────────────────────────

interface SetupBadgeProps {
  assetName: string
}

export function SetupActiveBadge({ assetName }: SetupBadgeProps) {
  const { data } = useSWR<{ setups: Setup[] }>(
    `/api/setups?asset=${encodeURIComponent(assetName)}&status=ACTIVE&days=3`,
    fetcher,
    { refreshInterval: 300000 }
  )
  const setups = data?.setups ?? []
  if (setups.length === 0) return null

  const best = setups[0]
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <div className={cn(
            'flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border cursor-help',
            'bg-amber-500/10 border-amber-500/30 text-amber-400'
          )}>
            <Zap className="w-3.5 h-3.5" />
            <span className="text-xs font-bold">
              {PLAYBOOK_LABELS[best.playbook_id] ?? best.playbook_id} {best.direction}
            </span>
            {setups.length > 1 && (
              <span className="text-[10px] text-amber-400/70">+{setups.length - 1}</span>
            )}
          </div>
        </TooltipTrigger>
        <TooltipContent side="bottom" className="max-w-xs">
          <p className="text-xs font-semibold mb-1">Setup Activo — {PLAYBOOK_LABELS[best.playbook_id] ?? best.playbook_id}</p>
          <p className="text-xs text-slate-400">
            {best.direction} en {best.entry_level} · Conf: {best.confidence} ·
            HR: {best.rate_8h ? `${Number(best.rate_8h).toFixed(1)}%` : '—'}
            {best.setup_stage && ` · Stage: ${best.setup_stage}`}
          </p>
          {setups.length > 1 && (
            <p className="text-xs text-slate-500 mt-0.5">{setups.length - 1} setup(s) adicionales activos.</p>
          )}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}
