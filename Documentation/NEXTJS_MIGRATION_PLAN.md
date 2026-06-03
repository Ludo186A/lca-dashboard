# Plan de Migración — Next.js LCA Dashboard

**Fecha:** 2026-04-12  
**Template base:** [Kiranism/next-shadcn-dashboard-starter](https://github.com/Kiranism/next-shadcn-dashboard-starter)  
**Stack:** Next.js 16 + App Router + TypeScript + Tailwind + shadcn/ui + Tremor  
**Estado:** Pendiente inicio FASE 0

---

## 🎯 VISIÓN

Migrar el dashboard LCA desde Streamlit a Next.js 15/16 manteniendo **todas las features del template** y adaptándolas:
- **Kanban** → Tablero personal de seguimiento (watchlist, ideas, tareas)
- **Chat** → Reemplazar mock por **agente IA Gemini** con tool calling
- **Notifications** → Sistema de alertas del dashboard (señales, cambios de régimen)
- **Products** → Renombrar/reusar para **Assets** (CRUD de assets favoritos)
- **Overview** → **Market Dashboard** (RORO + Heatmap + Confluence)

---

## 📁 ESTRUCTURA FINAL DEL PROYECTO

```
lca-dashboard/
├── src/
│   ├── app/
│   │   ├── auth/                      # Sign-in/sign-up (Clerk)
│   │   ├── dashboard/
│   │   │   ├── overview/              # ✅ RORO + Heatmap + Alerts (Nivel 1)
│   │   │   ├── asset/[id]/            # 🆕 Asset Detail (Nivel 2-3)
│   │   │   ├── products/              # 🔄 Renombrar a "favorites"
│   │   │   ├── kanban/                # ✅ Watchlist personal / Trading journal
│   │   │   ├── chat/                  # 🔄 Agente IA Gemini (reemplaza mock)
│   │   │   ├── notifications/         # 🔄 Alertas del sistema LCA
│   │   │   ├── users/                 # ✅ Gestión de usuarios (si multi-tenant)
│   │   │   ├── workspaces/            # ✅ Organizaciones/equipos
│   │   │   └── billing/               # ✅ (futuro: suscripción premium)
│   │   └── api/
│   │       ├── chat/                  # 🆕 API route streaming Gemini
│   │       └── sheets/                # 🆕 Google Sheets integration
│   │
│   ├── components/
│   │   ├── ui/                        # shadcn/ui components
│   │   ├── layout/                    # Sidebar, header, etc.
│   │   └── charts/                    # Tremor wrappers
│   │
│   ├── features/                        # Feature-based modules
│   │   ├── market/                      # 🆕 NUEVO: Nivel 1 LCA
│   │   │   ├── components/
│   │   │   │   ├── roro-gauge.tsx
│   │   │   │   ├── z-metrics.tsx
│   │   │   │   ├── asset-heatmap.tsx    # TanStack Table
│   │   │   │   └── confluence-alerts.tsx
│   │   │   ├── lib/
│   │   │   │   └── queries.ts         # Server Actions PostgreSQL
│   │   │   └── types/
│   │   │       └── market.ts
│   │   │
│   │   ├── asset-detail/              # 🆕 NUEVO: Nivel 2-3 LCA
│   │   │   ├── components/
│   │   │   │   ├── overview-cards.tsx # Valuation/COT/OI/Seasonality
│   │   │   │   ├── lightweight-chart.tsx # Chart técnico
│   │   │   │   └── sd-zones.tsx       # Supply/Demand (futuro)
│   │   │   └── lib/
│   │   │       └── queries.ts
│   │   │
│   │   ├── kanban/                    # 🔄 ADAPTAR: Watchlist/Trading journal
│   │   │   └── components/
│   │   │       └── board.tsx          # Columnas: Watchlist | Ideas | In Progress | Done
│   │   │
│   │   ├── chat/                      # 🔄 REEMPLAZAR: Agente IA
│   │   │   ├── components/
│   │   │   │   ├── chat-widget.tsx    # Floating widget (fixed bottom-right)
│   │   │   │   └── message-bubble.tsx
│   │   │   └── lib/
│   │   │       └── gemini-stream.ts   # Vercel AI SDK + tools
│   │   │
│   │   └── notifications/           # 🔄 ADAPTAR: Sistema de alertas
│   │       └── components/
│   │           └── notification-center.tsx
│   │
│   ├── lib/
│   │   ├── db.ts                      # 🆕 PostgreSQL connection
│   │   ├── google-sheets.ts           # 🆕 Google Sheets API
│   │   └── utils.ts                   # Already exists
│   │
│   └── hooks/                         # Custom React hooks
│
├── .env.local                         # Variables de entorno
└── docs/
    └── this-file.md
```

---

## 🔧 FASES DE IMPLEMENTACIÓN

### FASE 0: Setup Inicial (30 min)
**Responsable:** Cascade (heavy lifting) + Ludwig (configuración)

| Paso | Acción | Output |
|------|--------|--------|
| 0.1 | Clonar repo: `git clone https://github.com/Kiranism/next-shadcn-dashboard-starter.git lca-dashboard` | Repo local en `D:\indicators\lca-dashboard` |
| 0.2 | `cd lca-dashboard && npm install` | `node_modules/` listo |
| 0.3 | `cp env.example.txt .env.local` | Archivo de env creado |
| 0.4 | **Instalar Lightweight Charts + plugins:** `npm install lightweight-charts` | Charts de TradingView listos |
| 0.5 | Instalar extras: `npm install pg @vercel/postgres ai @ai-sdk/google` | Dependencias LCA agregadas |
| 0.6 | `npm run dev` → test en `localhost:3000` | Dashboard corriendo con datos mock |

**Nota sobre Clerk:** Para uso single-user (solo vos), Clerk es opcional. Podemos deshabilitar auth inicialmente y agregarlo después si querés compartir el dashboard.

**Checklist FASE 0:**
- [ ] Repo clonado
- [ ] `npm install` sin errores
- [ ] `npm run dev` muestra el dashboard
- [ ] Login con Clerk funciona (necesita configurar keys)

---

### FASE 1: PostgreSQL Connection (45 min)
**Responsable:** Cascade

| Paso | Acción | Detalle |
|------|--------|---------|
| 1.1 | Crear `src/lib/db.ts` | Connection pool con `pg` |
| 1.2 | Crear queries esenciales | `getRoroCurrent()`, `getAssetsData()`, `getConfluenceAlerts()` |
| 1.3 | Test query | Crear página `/test-db` temporal para verificar datos |
| 1.4 | TypeScript types | Definir interfaces para `Asset`, `RoroData`, `Alert` |

**Queries a implementar:**
```typescript
// src/lib/db.ts
export async function getRoroCurrent() { ... }
export async function getAssetsData() { ... }
export async function getConfluenceAlerts() { ... }
export async function getAssetDetail(assetId: string) { ... }
```

**Checklist FASE 1:**
- [ ] `src/lib/db.ts` creado
- [ ] Página `/test-db` muestra datos reales de PostgreSQL
- [ ] No errores de TypeScript

---

### FASE 2: Market Dashboard — Nivel 1 (4 horas)
**Responsable:** Cascade (UI) + Ludwig (review/ajustes visuales)

**Estructura:** `src/features/market/`

| Componente | Propósito | Librería |
|------------|-----------|----------|
| `roro-gauge.tsx` | Gauge RORO con valor Z numérico | Tremor `Card` + `ProgressBar` |
| `z-metrics.tsx` | 4 cards: Equities, Spreads, Liquidity, Date | Tremor `Metric` (números directos) |
| `asset-data-table.tsx` | Tabla 17 assets × 4 indicadores con VALORES | TanStack Table (números, no colores) |
| `confluence-alerts.tsx` | Lista alerts con STRENGTH numérico | shadcn `Card` + valor directo |

**Enfoque: NÚMEROS, no colores**
- Val Z: `-1.45` (no 🟢🔴)
- COT Index: `23.5` (no <20/>80)
- OI Change: `+12.3%` (valor directo)
- Seasonality: `67%` (frecuencia exacta)
- Confluence Strength: `4.2` (número, no 🔥🔥�)

**Notificaciones informativas reales:**
- "Gold: Val Z = -1.45, COT = 23.5, OI = +12.3%, Seas = 67%"
- Datos crudos para interpretación propia.

**Checklist FASE 2:**
- [ ] `/dashboard/overview` muestra RORO con valor Z numérico
- [ ] Tabla con números directos (sin color coding forzado)
- [ ] Alerts muestran strength numérico
- [ ] Dark mode se ve bien (estilo screenshot que pasaste)

---

### FASE 3: Kanban Adaptado — Watchlist Personal (1.5 horas)
**Responsable:** Cascade (adaptar existente)

**Cambios al kanban existente:**
- Renombrar columnas: `To Do` → `Watchlist`, `In Progress` → `Active Trades`, `Done` → `Closed`
- Agregar columna `Ideas/Research`
- Permitir adjuntar símbolo de asset a cada card
- Guardar en localStorage (o PostgreSQL si queremos persistencia)

**Checklist FASE 3:**
- [ ] Kanban accesible en `/dashboard/kanban`
- [ ] Columnas renombradas a trading terminology
- [ ] Puede crear cards con ticker vinculado

---

### FASE 4: Chat → Agente IA Gemini (3 horas)
**Responsable:** Cascade

**Reemplazo completo del chat mock:**

| Paso | Acción | Detalle |
|------|--------|---------|
| 4.1 | Instalar Vercel AI SDK | `npm install ai @ai-sdk/google` |
| 4.2 | Crear API Route `/api/chat` | `streamText()` con `google('gemini-pro')` |
| 4.3 | Definir tools | `queryDatabase()`, `queryGoogleSheets()` |
| 4.4 | Adaptar UI chat | Usar hook `useChat()` del SDK |
| 4.5 | Widget flotante | Fixed bottom-right (como Intercom) |

**Tools del agente:**
```typescript
const tools = {
  queryAssetData: {
    description: 'Get current data for an asset (COT, Valuation, OI)',
    parameters: z.object({ assetName: z.string() }),
    execute: async ({ assetName }) => { ... }
  },
  queryGoogleSheets: {
    description: 'Query Google Sheets for trading journal or notes',
    parameters: z.object({ sheetId: z.string(), range: z.string() }),
    execute: async ({ sheetId, range }) => { ... }
  }
};
```

**Checklist FASE 4:**
- [ ] Chat widget flotante visible en todas las páginas
- [ ] Streaming de respuestas funciona (typewriter effect)
- [ ] Puede preguntar "¿Qué señales hay para Gold?" y responde con datos reales

---

### FASE 5: Notifications → Sistema de Alertas (1.5 horas)
**Responsable:** Cascade

**Adaptar notification center existente:**
- Conectar a `fact_signals` (nuevas señales)
- Badge rojo en header cuando hay alerts sin leer
- Tipos: `CONFLUENCE_HIGH` (strength≥4), `REGIME_CHANGE` (RORO cambia), `OI_EXTREME`

**Checklist FASE 5:**
- [ ] Badge de notificaciones en header
- [ ] Lista de notificaciones con timestamps
- [ ] Click en notificación → navega al asset

---

### FASE 6: Products → Favorites/Watchlist (1 hora)
**Responsable:** Cascade

**Simple renombrado y adaptación:**
- Cambiar "Products" → "Favorites" en navegación
- Tabla de assets favoritos (guardados en localStorage o DB)
- Quick access desde sidebar

**Checklist FASE 6:**
- [ ] Página `/dashboard/favorites` lista assets guardados
- [ ] Puede agregar/quitar desde el heatmap (⭐ icon)

---

### FASE 7: Asset Detail — Nivel 2-3 (4 horas)
**Responsable:** Cascade

**Nueva página:** `/dashboard/asset/[id]/`

| Tab | Contenido | Estado |
|-----|-----------|--------|
| **Overview** | 4 cards: Valuation, COT, OI, Seasonality | FASE 7.1 |
| **Chart** | **Lightweight Charts + Drawing Tools** (candlesticks + anotaciones) | FASE 7.2 |
| **S&D** | Supply/Demand zones (placeholder) | FUTURO |
| **Trend** | Market structure (placeholder) | FUTURO |

**Lightweight Charts Setup (FASE 7.2):**

```typescript
// src/components/charts/lwc-chart.tsx
import { createChart } from 'lightweight-charts';

export function LWCChart({ data, annotations }) {
  const chart = createChart(container, {
    layout: { background: { color: '#1a1a1a' }, textColor: '#d1d5db' },
    grid: { vertLines: { color: '#2d2d2d' }, horzLines: { color: '#2d2d2d' } },
  });
  
  const candleSeries = chart.addCandlestickSeries();
  candleSeries.setData(data);
  
  // Drawing tools (rectángulos, líneas)
  // Guardar en localStorage o PostgreSQL
  // Plugin de anotaciones personalizado
}
```

**Features de dibujo:**
- Rectángulos para marcar zonas S&D
- Líneas de tendencia
- Texto/labels en el chart
- Guardar/load dibujos por símbolo
- Persistencia en localStorage (o PostgreSQL si multi-user después)

**Checklist FASE 7:**
- [ ] Click en asset del heatmap → navega a detail
- [ ] Overview con 4 cards informativas (números directos)
- [ ] Chart técnico funcional con Lightweight Charts
- [ ] **Drawing tools:** Poder dibujar rectángulos/líneas sobre el chart
- [ ] **Persistencia:** Guardar/load dibujos por símbolo en localStorage

---

### FASE 8: Polish & Deploy (1 hora)
**Responsable:** Cascade + Ludwig (testeo)

| Paso | Acción |
|------|--------|
| 8.1 | Dark mode como default (estilo screenshot) |
| 8.2 | Logo LCA en header |
| 8.3 | Vercel deploy |
| 8.4 | Environment variables en Vercel Dashboard |
| 8.5 | Testeo completo flujo usuario |

**Checklist FASE 8:**
- [ ] URL pública funciona
- [ ] Login protege rutas
- [ ] Datos de PostgreSQL se ven correctamente

---

## 📊 TIMELINE ESTIMADO

| Fase | Tiempo | Acumulado | Responsable |
|------|--------|-----------|-------------|
| 0. Setup | 30 min | 30 min | Cascade |
| 1. PostgreSQL | 45 min | 1h 15m | Cascade |
| 2. Market Dashboard | 4h | 5h 15m | Cascade |
| 3. Kanban | 1.5h | 6h 45m | Cascade |
| 4. Chat IA | 3h | 9h 45m | Cascade |
| 5. Notifications | 1.5h | 11h 15m | Cascade |
| 6. Favorites | 1h | 12h 15m | Cascade |
| 7. Asset Detail | 4h | 16h 15m | Cascade |
| 8. Deploy | 1h | **17h 15m** | Cascade |

**En días de trabajo:** ~2-3 días intensivos (asumiendo 6-8 horas/día de mi parte)

---

## ✅ CHECKLIST DE INICIO

Antes de empezar FASE 0, necesito que confirmes:

### Configuración tuya (Ludwig):
- [ ] **Clerk:** Crear cuenta en [clerk.com](https://clerk.com) → obtener `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` y `CLERK_SECRET_KEY`
- [ ] **Gemini:** Obtener API key en [Google AI Studio](https://aistudio.google.com/app/apikey)
- [ ] **PostgreSQL:** Confirmar que `postgresql://ludwig:indicators2025@localhost:5432/indicators` es accesible desde Node.js (mismo host o network)

### Decisiones de diseño:
- [ ] **Nombre del workspace:** ¿"LCA Dashboard" o personalizado?
- [ ] **Logo:** ¿Tienes uno o usamos texto "LCA"?
- [ ] **Primary color:** ¿Azul (como screenshot), verde (trading), otro?

### Requerimientos clave confirmados:
- [ ] **Números directos** (sin color coding forzado)
- [ ] **Lightweight Charts** con drawing tools (rectángulos, líneas)
- [ ] **Single-user** (Clerk opcional por ahora)

---

## 🚀 PRÓXIMO PASO

**¿Confirmamos el plan y empezamos FASE 0 ahora?**

Dame:
1. Key de Gemini (o la creamos juntos) — **requerido para chat IA**
2. Confirmación de que PostgreSQL está accesible — **requerido para datos**
3. Decisiones de diseño (nombre, color, logo)
4. ¿Querés Clerk ahora o single-user sin auth? — **opcional**

Y yo inmediatamente empiezo:
```bash
cd D:\indicators
git clone https://github.com/Kiranism/next-shadcn-dashboard-starter.git lca-dashboard
