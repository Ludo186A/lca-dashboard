# PROMPT PARA VERCEL AI — DISEÑO DASHBOARD LCA

**Instrucción principal:** Implementar diseño visual del dashboard. No tocar backend. Usar datos que ya están disponibles en el proyecto.

---

## CONTEXTO

Este es un dashboard de trading financiero. Estética: **TradingView moderno + glassmorphism 3D sutil**. Dark mode principal. Layout denso, informativo, profesional.

**Stack:** Next.js 16, shadcn/ui, TailwindCSS, Recharts. Usar Lucide para iconos.

---

## ESTRUCTURA GENERAL

### HOME DASHBOARD (Overview)
Layout vertical, scrolling. Orden de arriba hacia abajo:

1. **Briefing Section** — Narrativa macro del día
2. **Economic Events** — Próximos 48 horas HIGH impact
3. **RORO Gauge** — Risk-on/Risk-off (ya existe componente)
4. **Asset List** — Lista vertical, sortable por drag-and-drop

### ASSET CARD (Página de detalle `/dashboard/asset/[name]`)
**Layout: Una sola página vertical scroll. Cero tabs.**

Orden de secciones de arriba hacia abajo:

---

## HEADER DE ASSET

**Diseño:**
- Nombre del asset grande (ej: "Gold")
- **Score Total** a la derecha: número grande 78/100 con barra de progreso circular
- **Conviction Badge**: "HIGH CONVICTION" / "MODERATE" / "LOW" / "NO EDGE" — con colores distintivos
- **Dominant Direction**: Flecha ↑ o ↓ + palabra "BULLISH" / "BEARISH" / "NEUTRAL"
- **Modules Aligned**: Texto "6 de 9 módulos alineados alcistas"

**Estilo:** Glassmorphism card, borde sutil, sombra 3D suave.

---

## SECCIÓN: VEREDICTO (Primera sección después del header)

**Diseño:** Card destacada, fondo ligeramente diferente (más opaco o con borde acentuado).

**Contenido:**
- Título: "VEREDICTO"
- Párrafo narrativo que resume la oportunidad:
  - Cuántos módulos alineados y en qué dirección
  - Qué dicen los fundamentales principales
  - Qué dice el timing
  - Acción recomendada

**Ejemplo de contenido:**
> "Seis de nueve módulos alineados alcistas. Commitment of Traders muestra institucionales en extremo comprador. Valuación diaria indica precio barato vs dólar. Balance Gauge señala comportamiento 45% más alcista que la norma histórica del activo. En timing: cuatro horas no sobrevalorado, Market Structure Break confirmado, precio descendiendo hacia zona de demanda semanal. Próximo nivel Volume Profile VAL W-1 en 2,301 con 68% probabilidad. Evento NFP mañana 8:30 — evitar entradas antes. Acción: monitorear entrada en zona de demanda con confirmación de rechazo."

---

## SECCIÓN: FUNDAMENTALES

**Título de sección:** "ANÁLISIS FUNDAMENTAL"

Cada módulo es una card. Dentro de cada card:

### 1. COMMITMENT OF TRADERS (COT)

**Número grande arriba:** Strick Index (0-100) + flecha dirección
- Si bullish: número en verde, flecha ↑
- Si bearish: número en rojo, flecha ↓

**Contenido debajo:**
- Dirección: BULL / BEAR
- Comercial Net: número en miles (ej: +45.2K)
- Lev Money Net: número en miles (ej: -38.1K)  
- Retail Net: número en miles (ej: -12.3K)
- OI Change 4 semanas: porcentaje con flecha

**Narrativa (texto explicativo):**
> "Institucionales en extremo comprador desde hace 3 semanas. Retail en lado opuesto confirma dirección. Edge histórico: +18 puntos porcentuales vs baseline."

### 2. SUNDAY OPEN

**Número grande arriba:** Porcentaje de sesgo semanal histórico + flecha
- Ej: "58%" con ↑ verde (si bullish)

**Contenido debajo:**
- Gap: "+0.4% UP"
- Dirección 2 horas: "UP" o "DOWN" o "FLAT"
- Sesgo semanal: "58% históricamente alcista"

**Narrativa:**
> "Apertura con gap alcista de 0.4%. Continuación alcista en primeras 2 horas. Sesgo semanal histórico: 58% de las semanas con esta configuración cierran alcistas."

### 3. BALANCE GAUGE

**Número grande arriba:** Desviación porcentual + flecha
- Ej: "+45%" con ↑ (indica cuánto más alcista que la norma histórica)

**Contenido debajo:**
- Ratio actual vs histórico
- Nivel de desbalance: "NORMAL" / "EXTENDED" / "OVEREXTENDED"
- Dirección implícita

**Narrativa:**
> "Comportamiento actual 45% más alcista que la norma histórica del activo. Esto indica momentum fuerte pero también posible sobreextensión a mediano plazo."

### 4. SEASONALITY

**Número grande arriba:** Porcentaje histórico alcista del mes + flecha
- Ej: "72%" con ↑ verde

**Contenido debajo:**
- Mes actual
- Frecuencia alcista histórica: "72% de los años sube"
- Retorno promedio: "+2.1% promedio"
- Nivel de confianza: "HIGH" / "MODERATE" / "LOW"

**Narrativa:**
> "Abril históricamente alcista para este activo. 72% de los años sube, con retorno promedio de +2.1%. Patrón estacional favorable."

### 5. VALUACIÓN DIARIA

**Número grande arriba:** Z-score (desviaciones) + flecha
- Ej: "-2.1σ" con ↓ verde (negativo = barato = bullish)
- Si positivo (caro): rojo

**Contenido debajo:**
- Benchmark: vs DXY
- Estado: "UNDERVALUED" / "OVERVALUED" / "NEUTRAL"
- Z-score numérico

**Narrativa:**
> "Precio 2.1 desviaciones estándar por debajo de la valuación justa vs dólar. Zona de compra desde perspectiva de valuación fundamental."

---

## SECCIÓN: TIMING

**Título de sección:** "ANÁLISIS DE TIMING"

### 1. VALUACIÓN 4 HORAS

**Número grande arriba:** Z-score 4H + flecha
- Ej: "-0.8σ" con ↓ verde

**Contenido debajo:**
- Mismo formato que valuación diaria pero para timeframe 4 horas

**Narrativa:**
> "En timeframe de 4 horas no está sobrevalorado. Timing favorable para entrada en este timeframe."

### 2. OVEREXTENSION

**Número grande arriba:** Porcentaje desde último swing + flecha
- Ej: "3.2%" con ↑ verde (si está subiendo desde swing low)

**Contenido debajo:**
- Distancia desde último swing low
- Distancia desde último swing high
- Estado: "NOT OVEREXTENDED" / "OVEREXTENDED"

**Narrativa:**
> "Precio 3.2% arriba del último swing low. No está sobreextendido, espacio para continuar movimiento."

### 3. ECONOMIC EVENTS

**Número grande arriba:** Cantidad de eventos HIGH próximos 48H
- Ej: "2" con ⚠️ amarillo (si hay eventos) o "0" con ✓ verde (si no hay)

**Contenido debajo:**
- Lista de próximos eventos (máximo 3):
  - Nombre del evento
  - Fecha/hora
  - Impacto: "HIGH"
  - Forecast vs Previous (si disponible)

**Narrativa:**
> "NFP mañana 8:30 — evitar entradas 2 horas antes y 1 hora después del evento. Alto impacto esperado en dólar y commodities."

### 4. TREND / MARKET STRUCTURE

**Número grande arriba:** Porcentaje de timeframes alcistas
- Ej: "75%" con ↑ verde (3 de 4 timeframes long)

**Contenido debajo:**
- 5 días: LONG / SHORT / NEUTRAL
- 10 días: LONG / SHORT / NEUTRAL  
- 20 días: LONG / SHORT / NEUTRAL
- 50 días: LONG / SHORT / NEUTRAL
- MSB (Market Structure Break): "CONFIRMED" / "PENDING" / "NONE"

**Narrativa:**
> "Tres de cuatro timeframes alcistas. Market Structure Break confirmado en timeframe de 4 horas. Estructura de mercado favorable."

### 5. SUPPLY & DEMAND ZONES

**Número grande arriba:** Probabilidad de reacción en próxima zona + flecha
- Ej: "72%" con ↓ verde (si bajando hacia demanda = oportunidad long)

**Contenido debajo:**
- **Próxima zona destacada:**
  - Tipo: "VAL W-1" (Demand) o "VAH W-1" (Supply)
  - Precio: 2,301
  - Distancia: "-45 puntos" o "+12 puntos"
  - Dirección: "Precio descendiendo hacia zona"
  
- Otras zonas activas (lista compacta):
  - Zona 2: tipo, precio, distancia
  - Zona 3: tipo, precio, distancia

**Narrativa:**
> "Precio descendiendo hacia zona de demanda semanal en 2,301. Distancia: 45 puntos. Probabilidad histórica de reacción: 72%. Favorable para entrada long en touch con confirmación."

### 6. VOLUME PROFILE

**Número grande arriba:** Probabilidad de reacción en nivel más cercano + flecha
- Ej: "68%" con ↑ verde

**Contenido debajo:**
- **IMAGEN PNG grande:** `static/charts/{Asset}_vp.png`
  - Mostrar imagen centrada, clickable para expandir
  - Leyenda: "Volume Profile W-1 y W-2"

- **Todos los niveles W-1 listados:**
  - POC W-1: precio, distancia actual
  - VAH W-1: precio, distancia actual  
  - VAL W-1: precio, distancia actual, **destacado si es el más cercano**
  
- Probabilidad histórica de reacción por nivel

**Narrativa:**
> "Volume Profile muestra POC W-1 en 2,356 como nivel de referencia. Próximo nivel VAL W-1 en 2,301 con 68% probabilidad histórica de reacción. Considerar entrada en approach al nivel con confirmación de rechazo."

---

## ESPECIFICACIONES VISUALES

### Cards
- Glassmorphism: `bg-white/5 backdrop-blur-md border border-white/10`
- Bordes redondeados: `rounded-xl` o `rounded-2xl`
- Sombras sutiles 3D: `shadow-lg shadow-black/20`
- Hover: ligero lift `hover:translate-y-[-2px]`

### Números grandes
- Tamaño: `text-5xl font-bold`
- Colores:
  - Verde (bullish): `text-emerald-400`
  - Rojo (bearish): `text-rose-400`
  - Amarillo (neutral/alerta): `text-amber-400`
  - Blanco/gris (neutral puro): `text-slate-200`

### Flechas
- Usar iconos de Lucide: `ArrowUp`, `ArrowDown`, `ArrowRight`, `TrendingUp`, `TrendingDown`
- Tamaño proporcional al número
- Animación sutil en hover

### Layout
- Gap entre cards: `gap-6` o `gap-8`
- Padding interno cards: `p-6`
- Max-width container: `max-w-4xl` centrado

### Tooltips
- Cada indicador debe tener tooltip explicativo (ícono ⓘ al lado del título)
- Tooltip muestra breve explicación de qué significa el indicador

---

## COMPONENTES EXISTENTES A REUTILIZAR

Ya existen estos componentes en `components/dashboard/`:
- `ROROGauge` — usar en overview
- `AssetCard` / `AssetListRow` — adaptar con nuevo diseño
- `NarrativeCard` — usar para veredicto y narrativas por sección

---

## LO QUE SE ELIMINA

- **Price Chart (TradingViewChart):** Remover completamente
- **Tabs:** Cero tabs en asset detail page, todo vertical scroll

---

## LO QUE SE AGREGA

- **Economic Events en overview:** Card al inicio con eventos globales próximos 48H
- **Economic Events en cada asset:** Al inicio de sección Timing, filtrado por asset
- **Volume Profile imagen PNG:** Mostrar imagen generada por backend
- **Tooltips explicativos:** En todos los indicadores técnicos

---

## RESPONSIVE

- Desktop: Cards en grid de 2 columnas por sección
- Tablet: Cards en grid de 2 columnas
- Mobile: Cards apiladas verticalmente, una por fila

---

## CÓDIGO DE REFERENCIA

Usar como base el proyecto en `frontend_analysis/`:
- `app/dashboard/overview/page.tsx` — estructura overview
- `app/dashboard/asset/[name]/page.tsx` — estructura asset detail
- `components/dashboard/` — componentes existentes
- `lib/db.ts` — tipos de datos

---

## ENTREGABLE ESPERADO

1. Overview page actualizada con nueva estructura
2. Asset detail page con layout vertical, 0 tabs
3. Cards con diseño glassmorphism, números grandes, flechas
4. Tooltips explicativos funcionales
5. Imagen PNG de Volume Profile visible
6. Todas las secciones en orden especificado
7. Dark mode funcionando correctamente

---

**RECUERDA:**
- NO modificar backend
- NO agregar nuevas queries SQL
- Usar datos que ya están disponibles
- Foco 100% en diseño visual y UX
- Todos los textos completos, sin abreviaciones
