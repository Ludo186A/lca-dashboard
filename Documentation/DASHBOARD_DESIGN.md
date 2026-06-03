# Dashboard LCA — Design Document

**Versión:** 2.0
**Fecha:** 2026-04-13
**Estado:** Aprobado para implementación — Next.js

---

## Visión

Dashboard de 3 niveles para el LCA Framework (Layered Confluence Analysis). Navegación top-down: desde visión macro global → selección de asset → análisis técnico + entrada.

**Stack:** Next.js 16 + shadcn/ui + TailwindCSS + Recharts + Lightweight Charts

---

## Arquitectura de 3 Niveles

### NIVEL 1 — MACRO OVERVIEW (`/dashboard/overview`)

**Objetivo:** Una pantalla. Sin scroll. Ver todo el mercado de un vistazo.

```
┌──────────────────────────────────────────────────────────────────────┐
│  HEADER: "LCA Market Overview"        Última actualización: hh:mm    │
├──────────────┬───────────────────────────────────────────────────────┤
│              │                                                        │
│  RORO        │   TOP OPORTUNIDADES                                   │
│              │   Assets con score 3+ (cards horizontales)            │
│  +1.23       │   [Gold  4/5 Bullish] [Silver 3/5 Bullish]           │
│  RISK-ON     │                                                        │
│  [4 barras]  │                                                        │
│              │                                                        │
├──────────────┴───────────────────────────────────────────────────────┤
│                                                                        │
│  CONFLUENCE TABLE — 20 assets ordenados por score DESC               │
│                                                                        │
│  Asset        Valuation      COT          Seasonal    S&D    Score   │
│  ──────────   ───────────    ─────────    ────────    ─────  ─────   │
│  Gold         Underval -2σ   Extreme 82   Strong 72%  3D/1S  5/5    │
│  Silver       Underval -1.8  Extreme 78   Mod 68%     2D/0S  4/5    │
│  Crude Oil    —              Extreme 85   —           1D/2S  2/5    │
│  ...                                                                  │
│                                                                        │
│  Click en asset → Nivel 2                                            │
│                                                                        │
├───────────────────────────────────────────────────────────────────────┤
│                                                                        │
│  PRÓXIMOS EVENTOS          │  NOTICIAS                               │
│  Hoy  08:30  CPI           │  [Feed externo — fase futura]           │
│  Jue  08:30  NFP           │                                         │
│  Vie  14:00  FOMC Minutes  │                                         │
│                                                                        │
└───────────────────────────────────────────────────────────────────────┘
```

**Componentes y datos:**

| Componente | Datos PostgreSQL | Librería |
|------------|-----------------|----------|
| RORO Card | `fact_roro` — `z_roro`, 4 z-scores | Recharts BarChart |
| Top Oportunidades | `fact_signals` strength ≥ 3 | shadcn Card |
| Confluence Table | JOIN de todas las fact_* | shadcn Table (TanStack) |
| Eventos económicos | Hardcoded inicialmente, API futura | shadcn Table |
| Noticias | Fase futura (RSS o API) | — |

**Columnas de la tabla:**
- **Valuation** — z-score vs DXY: `Undervalued -2.1σ` / `Overvalued +1.8σ` / `Neutral`
- **COT** — Strick Index: `Extreme Bull 82` / `Extreme Bear 14` / `Neutral 45`
- **Seasonal** — up_frequency mes actual: `Strong Bull 74%` / `Strong Bear 28%` / `Neutral 52%`
- **S&D** — zonas activas: `3 Demand / 1 Supply` / `—`
- **Trend** — señales Turtle: `3/4 Long` / `3/4 Short` / `Mixed`
- **Score** — suma 0-5: badge con color por nivel

---

### NIVEL 2 — ASSET CARD (`/dashboard/asset/[name]`)

**Trigger:** Click en cualquier fila de la tabla del Nivel 1.

```
┌────────────────────────────────────────────────────────────────────┐
│  Gold                    Score: 4/5  BULLISH                       │
│  "Confluencias L1-L3 activas — buscar confirmación L4 (MSB)"       │
├────────────────────────────────────────────────────────────────────┤
│  TABS: [Overview] [Chart] [Supply & Demand] [Trend] [Volume]       │
├────────────────────────────────────────────────────────────────────┤
│                                                                      │
│  TAB Overview — 4 cards fundamentales (Layer 1-2):                 │
│  ┌──────────────┐ ┌──────────────┐ ┌──────────────┐ ┌───────────┐ │
│  │  VALUATION   │ │     COT      │ │   OI MOMENTUM│ │ SEASONAL  │ │
│  │              │ │              │ │              │ │           │ │
│  │ Undervalued  │ │ Extreme Bull │ │ Rising 13w   │ │ Apr: 72%  │ │
│  │ -2.1σ vs DXY │ │ Strick: 82  │ │ +21.6% 13w   │ │ Strong    │ │
│  │ BUY signal   │ │ BUY signal   │ │ BUY signal   │ │ Bullish   │ │
│  └──────────────┘ └──────────────┘ └──────────────┘ └───────────┘ │
│                                                                      │
│  TAB Chart — Lightweight Charts (Layer 3-4):                       │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │  [1D] [4H] [1H]   selector                                   │  │
│  │                                                               │  │
│  │  Candlestick OHLC                                            │  │
│  │  + MA 20 / MA 50 / MA 200 overlay                           │  │
│  │  + S&D zones marcadas como líneas horizontales              │  │
│  │  ───────────────────────────────────────────────────────    │  │
│  │  Panel inferior: Valuation Z-score como línea               │  │
│  └──────────────────────────────────────────────────────────────┘  │
│                                                                      │
│  TAB Supply & Demand — Zonas institucionales (Layer 3):            │
│  Lista de zonas activas: tipo, precio proximal/distal, reacción    │
│  Datos: `fact_supply_demand_zones`                                  │
│                                                                      │
│  TAB Trend — Señales Turtle (Layer 4):                             │
│  Señales 5d/10d/20d/50d con win rate histórico                     │
│  Datos: `fact_trend`                                                │
│                                                                      │
│  TAB Volume — Volume Profile (Layer 5):                            │
│  PENDIENTE — requiere datos intraday                               │
│                                                                      │
└────────────────────────────────────────────────────────────────────┘
```

**Lightweight Charts — integración:**
- Librería: `lightweight-charts` (TradingView, open source)
- Fuente de datos: API route `/api/asset/[name]/ohlc?tf=1d` — lee Parquet vía Python o pre-exporta a JSON
- Overlay S&D: líneas horizontales con color por dirección (demand=verde, supply=rojo)
- Panel inferior: z-score de valuación como `LineSeries`

---

## Sistema de Señales (texto, sin emojis de color)

Cada celda muestra: **valor numérico + label descriptivo**. El color de fondo es sutil.

| Nivel | Label | Fondo |
|-------|-------|-------|
| Señal fuerte alcista | `Undervalued · -2.1σ` / `Extreme Bull 82` / `Strong Bull 74%` | verde tenue |
| Señal moderada alcista | `Moderate · -0.9σ` / `Elevated 65` / `Moderate 66%` | verde muy tenue |
| Neutral / sin señal | `Neutral` / `—` | sin fondo |
| Señal moderada bajista | `Moderate · +0.9σ` / `Depressed 35` | rojo muy tenue |
| Señal fuerte bajista | `Overvalued · +2.3σ` / `Extreme Bear 12` / `Strong Bear 26%` | rojo tenue |

---

## Fuentes de Datos

| Componente | Tabla PostgreSQL | Notas |
|------------|-----------------|-------|
| RORO | `fact_roro` | último registro |
| Valuation | `fact_valuation` | último por asset, benchmark=dxy |
| COT | `fact_cot` | último por asset |
| Seasonality | `fact_seasonality` | mes actual, window=15y |
| S&D zones | `fact_supply_demand_zones` | is_active=true |
| Trend | `fact_trend` | último por asset |
| Signals/Score | `fact_signals` | strength ≥ 2 |
| Chart OHLC | Parquets en disco | via API route Python o pre-export |

---

## Flujo de Navegación

```
/dashboard/overview
    ↓ click fila
/dashboard/asset/Gold
    ↓ tab Chart
Lightweight Charts con S&D overlay
```

---

## Plan de Construcción — por fases

### FASE 1 — Nivel 1 base (ACTUAL)
- [x] API `/api/market` — RORO, valuation, COT, seasonality, signals, S&D, trend
- [x] Tipos TypeScript `src/types/market.ts`
- [x] Componente `RoroGauge`
- [x] Componente `AssetConfluenceTable`
- [ ] `page.tsx` en `/dashboard/overview` — ensambla todo
- [ ] Reemplazar `overview/layout.tsx` — eliminar demo de Revenue
- [ ] Dev server corriendo y visible

### FASE 2 — Nivel 1 completo
- [ ] Top Oportunidades cards (assets con score ≥ 3)
- [ ] Bloque Eventos económicos (hardcoded inicialmente)
- [ ] Sorting/filtering en la tabla de confluencias

### FASE 3 — Nivel 2 Asset Card
- [ ] Ruta `/dashboard/asset/[name]`
- [ ] 4 cards fundamentales (Valuation, COT, OI, Seasonal)
- [ ] Tabs con shadcn Tabs
- [ ] Tab S&D — lista zonas activas
- [ ] Tab Trend — señales turtle

### FASE 4 — Chart (Lightweight Charts)
- [ ] Instalar `lightweight-charts`
- [ ] API route `/api/asset/[name]/ohlc` — lee Parquet
- [ ] Candlestick 1d/4h/1h con selector
- [ ] MA 20/50/200 overlay
- [ ] S&D zones como líneas horizontales
- [ ] Panel inferior z-score

### FASE 5 — Extras
- [ ] Noticias (RSS feed externo)
- [ ] Calendario económico (API externa)
- [ ] Volume Profile (requiere datos intraday)

---

## Archivos Next.js

```
src/
├── app/
│   ├── api/
│   │   ├── market/route.ts           # RORO + all indicators (listo)
│   │   └── asset/[name]/
│   │       └── ohlc/route.ts         # OHLC para Lightweight Charts (Fase 4)
│   └── dashboard/
│       ├── overview/
│       │   ├── page.tsx              # Nivel 1 — Market Overview
│       │   └── layout.tsx            # Sin parallel routes demo
│       └── asset/
│           └── [name]/
│               └── page.tsx          # Nivel 2 — Asset Card
├── features/
│   └── market/
│       ├── roro-gauge.tsx            # RORO card + barras (listo)
│       ├── asset-confluence-table.tsx # Tabla 20 assets (listo)
│       ├── market-overview.tsx       # Ensamblador Nivel 1
│       ├── top-opportunities.tsx     # Cards assets score ≥ 3
│       ├── asset-card.tsx            # Nivel 2 — tabs
│       └── lightweight-chart.tsx     # Wrapper Lightweight Charts (Fase 4)
└── types/
    └── market.ts                     # Tipos (listo)
```

---

## Notas de Revisión — Sesión 2026-04-13 (tarde)

Observaciones tras primera sesión en vivo. Pendiente resolver antes de dar Fase 1 por terminada.

### Seasonality
- Los números se repiten demasiado (67, 33, 50, 67...) — sospechoso, puede ser artefacto del cálculo
- ¿De qué timeframe viene el `up_frequency_pct`? ¿Mensual, semanal? Hay que aclararlo en el tooltip o label
- Mostrar el mes/periodo al que corresponde, no solo el porcentaje

### COT
- "100 ↑" no dice nada por sí solo — hay que especificar: ¿es el Strick Index de comerciales, non-commercials, o retail?
- Definir qué percentil se usa exactamente y mostrarlo en tooltip o subtítulo de columna

### Trend
- "1L/1S" es opaco — nadie entiende qué significa sin contexto
- Necesita tooltip o leyenda: "Long signals en 5d/10d/20d/50d"
- Revisar si el score de trend tiene sentido con 1L/1S = 0 (correcto) vs 3L = 1

### Score General
- El sistema de scoring 0–5 necesita revisión de lógica antes de usarlo para decisiones
- Definir con precisión qué condición de cada pilar otorga el punto
- Añadir una pequeña leyenda debajo de la tabla explicando qué significa cada columna

### UX General
- Agregar tooltips en headers de tabla con descripción de cada indicador
- Considerar una fila de "leyenda" colapsable o un popover de ayuda por columna

### Mobile / Responsive (PRIORITARIO)
- El dashboard debe funcionar en celular desde el inicio — no dejarlo para después
- La confluence table es el mayor problema en mobile: demasiadas columnas → considerar vista de cards apiladas en pantallas < md
- Sidebar debe colapsar automáticamente en mobile (el template ya tiene esto con `useSidebar`)
- RORO card y Top Oportunidades están en grid responsive — ya deberían adaptarse
- Upcoming Events y News en columna única en mobile
- Testar en 390px (iPhone 14) como tamaño base

---

## Notas de Revisión — Sesión 2026-04-13 (mañana)

Observaciones tras primera sesión en vivo. Pendiente resolver antes de dar Fase 1 por terminada.

### COT — Problemas detectados
- El número que se muestra (ej. "45" para Gold) NO coincide con TradingView (comerciales 120, especuladores 73, retail 14)
- **Causa probable:** el Strick Index mostrado no está calculado sobre los grupos correctos, o hay un mismatch de asset en la query
- **Fix requerido:**
  - Mostrar los 3 grupos por separado: Comercial · Especuladores (Lev Money) · Retail
  - Verificar que el `strick_index` en PostgreSQL corresponde al grupo correcto (non-commercials / large specs)
  - Mostrar el índice de cada grupo, no solo uno
  - Añadir label explícito: "Strick Index (Non-Comm)"

### Valuation — Problemas detectados
- "Overvalued" sin número no sirve — el usuario necesita ver el z-score exacto
- **Fix requerido:** mostrar siempre el z-score numérico (ej. "+2.3σ") junto con el label
- Ya implementado en Asset Card pero falta en la Confluence Table

### Alertas diferenciadas por asset (CLAVE)
- Cada asset tiene comportamiento distinto según el análisis cuantitativo
- Las alertas NO pueden ser genéricas — deben reflejar las condiciones específicas de cada asset
- Ejemplo: una zona S&D en Gold tiene distinto significado que en Corn
- **Requerimiento:** sistema de alertas que lea los thresholds/condiciones por asset desde `signal_config.py` o YAML
- Esto es lo que hace valioso el sistema — alertas calibradas por asset

### Markdown Reports por template (PENDIENTE)
- Cada template (COT, Trend, S&D, Valuation, Seasonality) debe generar un markdown con resultados
- Trend y S&D ya generan algo — verificar formato
- COT, Valuation, Seasonality necesitan agregar output markdown
- **Formato:** `outputs/{Asset}/{template}_{fecha}.md` con resumen de señales
- Estos markdowns alimentarán a un agente LLM que generará reportes diarios

### Agente LLM — Visión futura
- El agente tendrá acceso a todos los markdowns por asset
- Generará un reporte diario: "estas son las oportunidades de hoy"
- Requiere que los markdowns estén estandarizados y completos
- No implementar aún — primero completar los markdowns de cada template

---

---

## Nivel 2 — Asset Card v2 (Diseño Aprobado 2026-04-20)

**Principios:**
- Una sola página vertical por asset — sin tabs, todo en scroll
- Alertas explicadas con edge, CI, n e interpretación — no solo un número
- VP y S&D al fondo con imagen + números clave debajo
- OI con detalle de longs/shorts y ROC, no solo regime
- Veredicto en texto: qué significa y qué hacer

```
┌─────────────────────────────────────────────────────────────────┐
│ GOLD  —  XAU/USD                              Score: 78 / 100  │
│                                         HIGH CONVICTION BULL    │
└─────────────────────────────────────────────────────────────────┘

━━━ ALERTAS ACTIVAS ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  TRADE ALERT — Confluencia de 3 señales alcistas

  COT EXTREME BULL         Strick Index 82/100
  ├─ Edge histórico:        +18pp vs baseline (WR 68%)
  ├─ Retail confirma:       Small Spec Index 78 (opuesto)
  └─ Flip detectado:        Sí — señal de reversión

  SUNDAY OPEN BIAS BULL    Abrió BELOW VAL W-1
  ├─ Edge histórico:        +26pp bullish esta semana (n=94)
  ├─ Confianza Wilson CI:   [+18pp, +34pp] — Tier 1
  └─ Asset actual:          Precio 2,315 vs VAL 2,334

  OI REGIME: HEALTHY BULL  OI creciendo con precio subiendo
  ├─ ROC 4w:                +8.2% (OI expandiéndose)
  ├─ ROC 13w:               +0.3%
  └─ Interpretación:        Longs genuinos — no short cover

  VEREDICTO:  3/4 módulos alineados BULL
              Probabilidad confluencia: Alta
              Acción sugerida: Monitorear entrada en pullback

━━━ WEEKLY BIAS ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  Bias general esta semana:  BULLISH
  Sunday Open vs VP W-1:     BELOW_VAL → +26pp edge
  COT regime:                Extreme Bull (Strick 82)
  OI trend:                  HEALTHY_BULL — expansión de longs
  Seasonality (Abril):       HIGH confidence UP — 72% histórico

━━━ ECONOMIC EVENTS — Próximos 7 días ━━━━━━━━━━━━━━━━━━━━━━━━━

  Mar 22  CPI US         HIGH    Reacción histórica Gold: +0.8%
          └─ Fade rate post-spike: 61% | Edge fade: +11pp
          └─ Evitar señales 2h antes

  Jue 24  Fed Minutes    HIGH    Fade rate: 68% | Edge: +18pp
          └─ Gold reacciona fuerte a dovish/hawkish pivot
          └─ Candidato fade post-spike

  Vie 25  GDP Prelim     MEDIUM  Impacto Gold indirecto (DXY)

━━━ OI — Open Interest Detail ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  Contratos totales:    502,479
  Cambio 1w:            +2,100  (+0.4%)
  Cambio 4w:            +38,200 (+8.2%)  ↑ expansión
  Cambio 13w:           +1,500  (+0.3%)

  Longs netos (LevMoney):  +48,200   ← creciendo
  Shorts netos (LevMoney): -12,400   ← reduciéndose
  Lev Money Flip:          Sí — señal confirmada

  Regime actual:        HEALTHY_BULL
  Interpretación:       OI sube + precio sube = acumulación real

━━━ SCORING DETALLE ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  COT              32.5 / 35    ████████████████████░  BULL
  Valuation        28.0 / 35    █████████████████░░░░  BULL
  Trend            15.0 / 20    ███████████████░░░░░░  BULL
  Seasonality       7.0 / 10    ███████░░░░░░░░░░░░░░  BULL
  ─────────────────────────────
  TOTAL            78.0 / 100   HIGH CONVICTION

━━━ VOLUME PROFILE ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  [Chart VP — imagen generada por generate_vp_chart.py]

  POC W-1:   2,334   ← precio debajo del POC (zona de interés)
  VAH W-1:   2,387
  VAL W-1:   2,298
  Reaction rate en POC W-1:  87.8%  (n=44, CI [78–94%])
  Setup activo:  PULLBACK_IN_UPTREND — WR más alto del backtest

━━━ SUPPLY & DEMAND ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  [Chart S&D — imagen generada por generate_sd_chart.py]

  Zona Demand activa:  2,280 – 2,295  (edad: 3 semanas, fresca)
  Zona Supply activa:  2,410 – 2,430  (próximo objetivo)
  Precio actual:       2,315  — dentro de zona demand

  OI en zona demand:   OI neutral → reaction rate +10pp vs baseline
```

**Fuentes de datos por sección:**

| Sección | Fuente |
|---------|--------|
| Alertas | `fact_scores` + `fact_cot` + `research/sunday_open/outputs/` + `research/open_interest/outputs/` |
| Weekly Bias | `research/sunday_open/outputs/{asset}/` + `fact_cot` + `fact_scores` |
| Economic Events | `research/economic_events/outputs/{asset}/` + calendario externo |
| OI Detail | `research/open_interest/outputs/{asset}/` + `fact_cot` (OI columns) |
| Scoring Detalle | `fact_scores` |
| Volume Profile | `research/volume_profile/outputs/{asset}/` + `generate_vp_chart.py` imagen |
| Supply & Demand | `fact_supply_demand_zones` + `generate_sd_chart.py` imagen |

---

---

## Arquitectura de Componentes (2026-05-04)

### Patrones de Diseño Implementados

#### 1. Compound Components Pattern

**Ubicación:** `components/dashboard/base/metric-card.tsx`

**Propósito:** Crear componentes reutilizables con composición automática, evitando duplicación de código entre cards.

**Componentes disponibles:**
- `MetricCard` — Contenedor principal
- `MetricCard.Header` — Título + badge + tooltip
- `MetricCard.Body` — Contenedor de métricas
- `MetricCard.Metric` — Fila de métrica (label + value + badge opcional)
- `MetricCard.Badge` — Badge con variantes (success, warning, danger, neutral, info)
- `MetricCard.Divider` — Separador horizontal

**Ejemplo de uso:**
```tsx
<MetricCard>
  <MetricCard.Header 
    title="Supply & Demand" 
    badge={<MetricCard.Badge variant="success">EDGE</MetricCard.Badge>}
  />
  <MetricCard.Body>
    <MetricCard.Metric label="Entry" value="2341.50" />
  </MetricCard.Body>
</MetricCard>
```

#### 2. Shared Formatters

**Ubicación:** `lib/utils/formatters.ts`

**Propósito:** Formateo inteligente con decimales automáticos por tipo de asset.

**Metadata de decimales:**
- **Indices:** 0 decimales (Nasdaq: 18450)
- **Forex:** 4 decimales (Euro: 1.0842)
- **Commodities:** 2 decimales (Gold: 2341.50)
- **Crypto:** 2 decimales (Bitcoin: 67234.50)

**Funciones disponibles:**
- `fmtPrice(value, assetName)` — Precio con decimales automáticos
- `fmtPercent(value, decimals, includeSign)` — Porcentaje
- `fmtDate(date, format)` — Fecha (short/long)
- `fmtDistance(value)` — Distancia porcentual con signo
- `fmtCompact(value, decimals)` — Números con K/M/B
- `daysAgo(dateStr)` — Días transcurridos

**Beneficio clave:** Cambios de formato se propagan automáticamente a todas las cards que usan las utilidades compartidas.

#### 3. Cards Refactorizadas

**Completadas (3/3 con formateo de precios):**
- ✅ `zones-metric-card.tsx` — 22 matches refactorizados, usa `fmtPrice(value, assetName)`
- ✅ `volume-profile-card.tsx` — 10 matches refactorizados, usa `fmtPrice(value, assetName)`
- ✅ `sr-metric-card.tsx` — 22 matches refactorizados, usa `fmtPrice(value, assetName)`

**No requieren refactorización (9 cards):**
- `valuation-card.tsx` — Solo z-scores
- `valuation-metric-card.tsx` — Solo z-scores
- `cot-card.tsx` — Solo índices 0-100
- `trend-metric-card.tsx` — Solo porcentajes y WR
- `seasonality-card.tsx` — Solo porcentajes
- `seasonality-metric-card.tsx` — Solo porcentajes
- `balance-gauge-card.tsx` — Solo porcentajes
- `verdict-card.tsx` — Solo scores
- `asset-card.tsx` — Solo scores

### Decisión de Arquitectura: Metadata Local vs Backend Config

**Problema:** El dashboard Next.js no puede importar módulos Python (`etl/config.py`).

**Solución:** Metadata de decimales duplicada en `formatters.ts` (frontend), sincronizada manualmente con `asset_mapping.yaml` (backend).

**Trade-off:**
- ✅ Separación de concerns (frontend independiente)
- ✅ Performance (no carga config completo del backend)
- ✅ Simplicidad (23 líneas de metadata vs complejidad de importación)
- ⚠️ Requiere sincronización manual (poco frecuente)

---

## Changelog

| Versión | Fecha | Cambios |
|---------|-------|---------|
| 1.0 | 2026-04-11 | Diseño inicial — Streamlit, 3 niveles |
| 2.0 | 2026-04-13 | Migración Next.js, texto en lugar de emojis, Lightweight Charts, bloque noticias/calendario, plan de fases |
| 2.1 | 2026-04-20 | Asset Card v2 — scroll vertical único, alertas con edge+CI+interpretación, VP/S&D al fondo, OI con longs/shorts detail |
| 2.2 | 2026-05-04 | Arquitectura de componentes — Compound Components pattern, Shared Formatters, decimales automáticos por asset |
