# Dashboard Frontend — LCA Framework

**Framework:** Next.js 14 (App Router) + TypeScript + Tailwind CSS + shadcn/ui  
**Last Updated:** 2026-05-25 — Refactor arquitectural S&D: clasificación movida al extractor; VP image path canónico

---

## Arquitectura de Componentes

### Estructura de Carpetas

```
dashboard_review/
├── app/
│   ├── api/                      # API routes (Next.js server-side)
│   │   ├── asset/[name]/route.ts # Detalle completo del asset
│   │   ├── asset/[name]/charts/[module]/[filename]/route.ts  # Servir PNGs desde storage/charts/
│   │   ├── market/route.ts       # Assets + RORO + active_modules
│   │   ├── setups/route.ts       # Playbook setups activos (fact_setups)
│   │   ├── briefing/route.ts     # Briefing diario
│   │   └── economic-events/route.ts # Eventos económicos
│   ├── dashboard/
│   │   ├── overview/             # Grid 20 assets con drag-to-reorder
│   │   └── asset/[name]/         # Tabs: Analysis | Chart & VP | S&D Zones
│   └── globals.css               # Tailwind base + custom styles
│
├── components/
│   ├── dashboard/                # Dashboard-specific components
│   │   ├── base/                 # ✨ NEW: Shared base components
│   │   │   └── metric-card.tsx   # Compound component pattern
│   │   ├── asset-card.tsx        # Card principal del asset
│   │   ├── zones-metric-card.tsx # S&D zones card (refactorizado)
│   │   ├── volume-profile-card.tsx # VP card (refactorizado)
│   │   ├── valuation-card.tsx    # Valuation multi-TF
│   │   ├── cot-card.tsx          # COT positioning
│   │   └── ...                   # Otras cards
│   └── ui/                       # shadcn/ui components
│       ├── card.tsx
│       ├── button.tsx
│       └── ...
│
└── lib/
    ├── utils/
    │   └── formatters.ts         # ✨ NEW: Shared formatting utilities
    ├── db.ts                     # PostgreSQL connection + types
    └── utils.ts                  # cn() helper
```

---

## Patrones de Diseño

### 1. Compound Components Pattern

**Ubicación:** `components/dashboard/base/metric-card.tsx`

**Propósito:** Crear componentes reutilizables con composición automática, evitando duplicación de código.

**Uso:**
```tsx
import { MetricCard } from '@/components/dashboard/base/metric-card'

<MetricCard>
  <MetricCard.Header 
    title="Supply & Demand" 
    badge={<MetricCard.Badge variant="success">EDGE</MetricCard.Badge>}
    tooltip="Institutional zones detected..."
  />
  <MetricCard.Body>
    <MetricCard.Metric label="Entry" value="2341.50" />
    <MetricCard.Metric label="Stop" value="2335.20" />
  </MetricCard.Body>
  <MetricCard.Divider />
</MetricCard>
```

**Componentes disponibles:**
- `MetricCard` — Contenedor principal
- `MetricCard.Header` — Título + badge + tooltip
- `MetricCard.Body` — Contenedor de métricas
- `MetricCard.Metric` — Fila de métrica (label + value + badge opcional)
- `MetricCard.Badge` — Badge con variantes (success, warning, danger, neutral, info)
- `MetricCard.Divider` — Separador horizontal

---

### 2. Shared Formatters

**Ubicación:** `lib/utils/formatters.ts`

**Propósito:** Formateo inteligente de precios, porcentajes, fechas, etc. con decimales automáticos por tipo de asset.

**Metadata de decimales:**
```typescript
const ASSET_DECIMALS: Record<string, number> = {
  // Indices
  'Nasdaq': 0,        // 18450
  'SP_Index': 0,      // 5842
  
  // Forex
  'Euro_Dollar': 4,   // 1.0842
  'British_Pound': 4, // 1.2654
  
  // Commodities
  'Gold': 2,          // 2341.50
  'Silver': 2,        // 28.45
  
  // Crypto
  'Bitcoin': 2,       // 67234.50
  'Ethereum': 2,      // 3456.78
}
```

**Funciones disponibles:**

```typescript
// Format price with asset-specific decimals
fmtPrice(value: number, assetName: string, overrideDecimals?: number): string
// Euro: 1.0842 | Gold: 2341.50 | Nasdaq: 18450

// Format percentage
fmtPercent(value: number, decimals?: number, includeSign?: boolean): string
// 0.65 → "65.0%" | 0.025 → "+2.5%"

// Format date
fmtDate(date: string | Date, format: 'short' | 'long'): string
// 'short': "05/04" | 'long': "May 4, 2026"

// Format distance percentage
fmtDistance(value: number): string
// 0.025 → "+2.5%" | -0.012 → "-1.2%"

// Format large numbers with K/M/B suffixes
fmtCompact(value: number, decimals?: number): string
// 1234567 → "1.2M" | 5678 → "5.7K"

// Calculate days ago
daysAgo(dateStr: string): number
// "2026-04-20" → 14
```

**Uso en componentes:**
```tsx
import { fmtPrice, fmtPercent } from '@/lib/utils/formatters'

// Antes (hardcoded):
<span>{zone.entry.toFixed(4)}</span>

// Después (automático):
<span>{fmtPrice(zone.entry, assetName)}</span>
// Euro → 1.0842 (4 decimales)
// Gold → 2341.50 (2 decimales)
// Nasdaq → 18450 (0 decimales)
```

---

## Decisiones de Arquitectura

### Principio Backend-First (establecido 2026-05-08)

**Regla:** Toda lógica de negocio vive en el extractor Python. La API route solo serializa. La card solo renderiza.

```
Extractor Python  →  lógica de negocio + clasificación  →  PostgreSQL
API route.ts      →  serialización únicamente            →  JSON
Card React        →  render únicamente                   →  UI
```

**Ejemplo aplicado — S&D zones:**
- ❌ Antes: `route.ts` clasificaba zonas válidas con `MAX_ZONE_RANGE_PCT=0.08` (rompía commodities agrícolas)
- ✅ Ahora: `extract_supply_demand.py` calcula `valid_for_price`, `nearest_supply`, `nearest_demand` en DB. Route solo lee columnas.

**Implicación:** Si algo no aparece en el dashboard, el bug está en el extractor o en la DB — no en la card.

---

### Chart Images — Path Canónico (GCS-ready)

Todas las imágenes de charts se sirven via la API route:
```
/api/asset/{assetName}/charts/{module}/{filename}.png
```

La route lee desde `storage/charts/{asset}/{module}/` (GCS-ready).

**NO usar** `/static/charts/` — path obsoleto, fue migrado en 2026-05-08.

```tsx
// ✅ Correcto
const imgSrc = `/api/asset/${encodeURIComponent(assetName)}/charts/vp/${assetName}_vp.png`

// ❌ Obsoleto
const imgSrc = `/static/charts/${assetName}_vp.png`
```

---

### ¿Por qué no importar config del backend?

**Problema:** El dashboard Next.js no puede importar módulos Python (`etl/config.py`).

**Solución:** Metadata de decimales duplicada en `formatters.ts` (frontend), sincronizada manualmente con `asset_mapping.yaml` (backend).

**Trade-off aceptable:**
- ✅ Separación de concerns (frontend independiente del backend)
- ✅ Performance (no necesita importar todo el sistema de config)
- ✅ Simplicidad (23 líneas de metadata vs complejidad de importación)
- ⚠️ Requiere sincronización manual (pero es poco frecuente)

---

## Componentes Refactorizados

### ✅ zones-metric-card.tsx
- Eliminado `fmtPrice` local (22 matches)
- Usa `fmtPrice(value, assetName)` de formatters compartidos
- Agregado prop `assetName: string` (requerido)

### ✅ volume-profile-card.tsx
- Eliminado `fmtPrice` local (10 matches)
- Usa `fmtPrice(value, assetName)` de formatters compartidos
- Ya tenía prop `assetName: string`
- Image path actualizado a `/api/asset/.../charts/vp/` (2026-05-08)

### ✅ sr-metric-card.tsx
- Eliminado `fmtPrice` local (22 matches)
- Usa `fmtPrice(value, assetName)` de formatters compartidos
- Agregado prop `assetName: string` (requerido)
- Actualizada función `buildNarrative()` y componente `LevelRow`

### ✅ valuation-metric-card.tsx
- Adoptado `<MetricCard>` como wrapper exterior (2026-05-08)
- Shell unificado con `base/metric-card.tsx` — propagación automática de layout

### ✅ trend-metric-card.tsx
- Adoptado `<MetricCard>` como wrapper exterior (2026-05-08)

### ✅ balance-gauge-card.tsx
- Adoptado `<MetricCard>` como wrapper exterior (2026-05-08)

### ✅ cot-card.tsx
- Adoptado `<MetricCard>` como wrapper exterior (2026-05-08)

### ✅ active-setups-card.tsx (2026-05-11)
- `PLAYBOOK_LABELS` — mapeo descriptivo de IDs técnicos: `SD_DEMAND_REACTION` → "S&D Demand Reaction", `SD_SUPPLY_REACTION` → "S&D Supply Reaction" (además de los 3 IDs PB001)
- `isSdPlaybook(playbook_id)` — helper booleano para branch PB002 vs PB001
- `narrativeText()` — genera narrativa condicional: S&D (proximal/distal/base candle/DBR/RBD) vs VP/LVN (VAL/VAH/POC/LVN). **Narrativa viene del frontend, no del backend**
- `checklistBlocks()` — genera checklist condicional: S&D (zona activa/proximidad/entry=proximal/stop ATR1h/Context Tier) vs VP/LVN (block_a_pass/block_b_pass/LVN type)

### ℹ️ Cards que NO usan `fmtPrice` (no necesitan formatters)
Las siguientes cards usan `toFixed` solo para porcentajes, z-scores o índices (no precios). No necesitan `assetName` prop:
- `valuation-card.tsx` — Solo z-scores
- `seasonality-card.tsx` — Solo porcentajes
- `seasonality-metric-card.tsx` — Solo porcentajes
- `verdict-card.tsx` — Solo scores
- `asset-card.tsx` — Solo scores

### 📌 Todas las cards con `<MetricCard>` como shell (shell propagable)
Cambiar `base/metric-card.tsx` se propaga automáticamente a:
- `valuation-metric-card.tsx`, `trend-metric-card.tsx`, `sr-metric-card.tsx`
- `balance-gauge-card.tsx`, `cot-card.tsx`

---

## API Routes

### GET /api/market
**Propósito:** Lista de assets + RORO + módulos activos  
**Respuesta:**
```json
{
  "assets": [
    {
      "asset_name": "Gold",
      "score_total": 45.2,
      "conviction_label": "HIGH_CONVICTION",
      "dominant_direction": "BULL",
      "active_modules": ["cot", "val", "trend", "vp", "sd"]
    }
  ],
  "roro": { "z_roro": 1.23, "regime": "RISK_ON" }
}
```

### GET /api/asset/[name]
**Propósito:** Detalle completo del asset  
**Respuesta:** Scores, signals, VP levels, S&D zones (pre-clasificadas), valuation, COT, etc.

**Zonas S&D:** la respuesta incluye `nearestSupply`, `nearestDemand`, `validSupplyZones`, `validDemandZones` pre-computadas desde columnas DB (`nearest_supply`, `nearest_demand`, `valid_for_price`). Zero lógica de clasificación en la route.

### GET /api/asset/[name]/charts/[module]/[filename]
**Propósito:** Servir imágenes PNG desde `storage/charts/{asset}/{module}/`  
**Ejemplo:** `/api/asset/Gold/charts/vp/Gold_vp.png`  
**Seguridad:** sanitiza parámetros, solo acepta `.png`

### GET /api/setups
**Propósito:** Playbook setups activos  
**Params:** `?asset=Gold` (single asset) o `?status=ACTIVE&days=7` (todos)  
**Respuesta:** Rows de `fact_setups` con `playbook_id`, `entry_price`, `stop_price`, `target_t1`, `target_t2`, `rr_ratio`, `bonus_count`, `confidence`, `block_a_pass`, `block_b_pass`, `lvn_type`, `profile_shape`, `rate_8h`, `dist_pct`, `invalidation_reason`  
**Playbook IDs devueltos:** `LVN_VAL_BOUNCE`, `LVN_VAH_REJECTION`, `LVN_DOUBLE_DIST` (PB001) · `SD_DEMAND_REACTION`, `SD_SUPPLY_REACTION` (PB002)  
**Filtro R:R:** validación ocurre en el extractor, no en la route (PB001: ≥ 2.0 · PB002: ≥ 1.5)

### GET /api/briefing
**Propósito:** Briefing diario  
**Respuesta:** Markdown del briefing generado por `generate_briefing.py`

### GET /api/economic-events
**Propósito:** Eventos económicos de la semana  
**Respuesta:** Lista de eventos con impacto HIGH

---

## Order Flow Scoring Pattern (NUEVO 2026-05-25)

**Ubicación:** `components/dashboard/zones-metric-card.tsx` — Componente `GradeBadge`

**Propósito:** Visualizar la calidad de zonas Supply & Demand mediante un sistema de grading basado en Volume/ATR.

**Sistema de Scoring:**
- **3 Factores:** Volume Intensity (0-40) + Range Efficiency (0-35) + Formation vs Impulse (0-25) = Score 0-100
- **Grading:** A++ (≥86) | A (≥72) | B+ (≥60) | B (≥48) | C (<48)

**Uso:**
```tsx
// En tarjetas de zonas
<GradeBadge grade={zone.grade} score={zone.score} />

// En listas de zonas
<div className="flex items-center gap-1">
  <GradeBadge grade={z.grade} score={z.score} />
  <span>{z.zone_type}</span>
</div>
```

**Props:**
- `grade?: string` — A++, A, B+, B, o C
- `score?: number` — Valor numérico 0-100 (mostrado en tooltip)

**Estilos:**
- A++: Púrpura (bg-purple-500/10, text-purple-400)
- A: Verde (bg-emerald-500/10, text-emerald-400)
- B+: Cyan (bg-cyan-500/10, text-cyan-400)
- B: Azul (bg-blue-500/10, text-blue-400)
- C: Gris (bg-slate-700/30, text-slate-400)

**Implementación técnica:**
- Tooltip explicativo con score detallado
- `whitespace-nowrap` para prevenir overflow
- Tamaño de fuente `text-[10px]` para fitting en layouts compactos

---

## Stack Tecnológico

| Tecnología | Versión | Propósito |
|------------|---------|-----------|
| Next.js | 14.x | Framework React con App Router |
| TypeScript | 5.x | Type safety |
| Tailwind CSS | 3.x | Utility-first CSS |
| shadcn/ui | Latest | Component library |
| PostgreSQL | 14+ | Database (via `pg` pool) |
| SWR | 2.x | Data fetching + caching |
| Lucide React | Latest | Icons |

---

## Convenciones de Código

### Naming
- Componentes: `PascalCase` (e.g., `MetricCard`, `ZonesMetricCard`)
- Utilities: `camelCase` (e.g., `fmtPrice`, `daysAgo`)
- Props interfaces: `ComponentNameProps` (e.g., `MetricCardProps`)

### Imports
```typescript
// Absolute imports (preferred)
import { fmtPrice } from '@/lib/utils/formatters'
import { MetricCard } from '@/components/dashboard/base/metric-card'

// Relative imports (avoid)
import { fmtPrice } from '../../../lib/utils/formatters'
```

### Component Structure
```tsx
'use client'  // Si usa hooks o interactividad

import { ... } from '...'

interface ComponentProps {
  // Props con tipos explícitos
}

export function Component({ prop1, prop2 }: ComponentProps) {
  // Lógica del componente
  
  return (
    // JSX
  )
}
```

---

## Próximos Pasos

1. **News card** — volatilidad histórica + Fade info del template de economic events
2. **VP chart mejoras visuales** — flecha siempre presente, precio a 3 semanas
3. **Agregar tests** — Unit tests para formatters, integration tests para API routes
4. **AI Agent** — setup del ecosistema (FASE 9)

---

**Última actualización:** 2026-05-25 00:39 UTC+10
