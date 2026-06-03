# Dashboard Methodology — LCA Framework
## Qué muestra cada card, cómo leerla y qué significa para el trader

**Última actualización:** 2026-05-15  
**Propósito:** Documento de referencia para entender qué aparece en cada card del dashboard, de dónde vienen los datos y cómo interpretarlos correctamente.

---

## Estructura general del dashboard

El dashboard tiene dos niveles:
- **Nivel 1 — Market Overview:** tabla con todos los assets ordenados por score. Vista rápida.
- **Nivel 2 — Asset Detail:** página por asset con todas las cards de análisis en scroll vertical.

La lógica de lectura es siempre top-down:
1. Score total + dirección dominante → ¿vale la pena mirar este asset hoy?
2. Cards individuales → ¿qué módulos están alineados? ¿por qué el score es ese?
3. VP + S&D → ¿en qué nivel exacto operar si decido entrar?

---

## CARD: Score Total

### Qué muestra
- Número de 0 a 100+
- Badge de convicción: `HIGH_CONVICTION` / `MODERATE` / `LOW` / `NO_EDGE`
- Dirección dominante: `BULL` / `BEAR` / `NEUTRAL`
- Cuántos módulos están alineados (ej: "4/7 módulos alineados BULL")
- Narrativa generada automáticamente por el scoring engine

### De dónde viene
Tabla `fact_scores`. El scoring engine (`scoring_engine.py`) lo calcula diariamente.

### Cómo leerlo
| Score | Interpretación |
|-------|---------------|
| 70+ | Alta convicción — múltiples módulos alineados |
| 50-70 | Convicción moderada — algunos módulos confirman |
| 30-50 | Baja convicción — señales mixtas |
| <30 | Sin edge claro |

### Composición del score
| Módulo | Peso máximo |
|--------|------------|
| COT | 35 pts |
| Valuation | 35 pts |
| Trend | 20 pts |
| Seasonality | 10 pts |
| Volume Profile | 10 pts |
| Open Interest | bonus |
| Sunday Open | bonus |
| Balance Gauge | bonus |

**Importante:** el score puede superar 100 si hay múltiples bonuses activos.

---

## CARD: COT (Commitment of Traders)

### Qué muestra
- **Strick Index** (0-100): posición relativa de los comerciales en su rango histórico
- Posiciones netas de los 3 grupos: Comerciales, Leveraged Money (fondos), Retail
- Cambios de Open Interest (1w, 4w, 13w) con flechas direccionales
- Badges de señales especiales: FLIP, Divergencia, Crowded

### De dónde viene
Tabla `fact_cot`. Datos semanales del reporte CFTC (Commitment of Traders). Procesados por `cot_template.py`.

### Cómo leerlo

**Strick Index:**
- >80 → Comerciales en extremo comprador → señal BULLISH fuerte
- <20 → Comerciales en extremo vendedor → señal BEARISH fuerte
- 40-60 → Zona neutral, sin edge claro

**Los 3 grupos tienen roles diferentes:**
- **Comerciales (Producers/Hedgers):** los que más saben del activo (productores de oro, bancos, etc.). Cuando compran fuerte = acumulación institucional. Señal contrarian: compran en extremos bajistas del precio.
- **Leveraged Money (fondos):** siguen la tendencia. Útil para ver si están "crowded" (todos posicionados igual = reversión inminente).
- **Retail (Small Specs):** suelen estar del lado equivocado en extremos. Cuando están máximo bullish = señal bajista.

**La señal más fuerte:** Comerciales en extremo + Retail en lado opuesto = confluencia de máxima convicción.

**FLIP:** Comerciales cruzaron de net short a net long (o viceversa). Señal de reversión de tendencia, históricamente potente.

**OI Changes:**
- OI subiendo + precio subiendo = acumulación real (HEALTHY_BULL)
- OI bajando + precio subiendo = short covering (menos confiable, puede revertir)
- OI subiendo + precio bajando = distribución (HEALTHY_BEAR)

### Limitaciones
- Reporte semanal (martes cierre, publicado viernes). Lag de 3 días.
- No todos los assets tienen COT (solo futures con reportes CFTC).
- El Strick Index compara contra historial — en asset nuevo el historial es corto.

---

## CARD: Valuation

### Qué muestra
- **Z-score** del precio del asset vs su benchmark histórico (ej: Gold vs DXY)
- Timeframe: 1D (fundamental) y 4H (timing)
- Label de estado: UNDERVALUED / OVERVALUED / NEUTRAL
- Señal de edge si está en extremo

### De dónde viene
Tabla `fact_valuation`. Calculado por `valuation_template.py`.

### Cómo leerlo
El z-score mide cuántas desviaciones estándar está el precio relativo a su norma histórica.

| Z-score | Interpretación |
|---------|---------------|
| < -2.0σ | Extremo barato históricamente → BULLISH |
| -2.0 a -1.0σ | Ligeramente barato |
| -1.0 a +1.0σ | Zona normal / neutral |
| +1.0 a +2.0σ | Ligeramente caro |
| > +2.0σ | Extremo caro históricamente → BEARISH |

**1D vs 4H:**
- **1D (Fundamental):** señal de mediano plazo. "¿Está el asset barato/caro en la escala de semanas/meses?"
- **4H (Timing):** señal de entrada más precisa. Cuando 1D dice undervalued y 4H confirma → confluencia de timing.

### Limitaciones
- Valuation mide precio relativo, no absoluto. Un asset puede estar "barato vs DXY" y seguir cayendo si hay crisis sistémica.
- El z-score no dice cuándo va a regresar a la media — solo que está lejos de ella.

---

## CARD: Seasonality (Estacionalidad)

### Qué muestra
- Gráfico de barras de los 12 meses del año
- Por cada mes: % de años históricos en que el precio cerró arriba (up_frequency)
- Retorno promedio de cada mes
- Mes actual destacado
- "Runs" marcados: meses donde históricamente hay sesgo fuerte (≥70% bullish o ≤30%)

### De dónde viene
Tabla `fact_seasonality`. Calculado por `seasonality_template.py`. Usa 15 años y 5 años de historia.

### Cómo leerlo
- **Barra verde alta (>50%):** ese mes cierra arriba más veces que abajo históricamente
- **Barra roja (≤50%):** ese mes cierra abajo más veces
- **Línea punteada verde brillante (≥70%):** "Run" alcista fuerte — históricamente confiable
- **Línea punteada verde tenue (≥59%):** Run alcista moderado
- **Línea punteada roja tenue (≤41%):** Run bajista moderado
- **Línea punteada roja brillante (≤30%):** Run bajista fuerte

**Tooltip de cada mes:** muestra up_frequency % + retorno promedio histórico.

**Narrativa al pie:** interpreta automáticamente si el mes actual es bullish, bearish o neutral.

### Importante
- Estacionalidad NO es una señal de entrada por sí sola. Es un **sesgo de fondo** que aumenta o reduce la probabilidad de que otras señales funcionen.
- Confirmar siempre con COT y Trend antes de operar basándose en estacionalidad.
- El patrón de 15 años pesa más que el de 5 años. Si ambos coinciden → mayor confianza.

---

## CARD: Trend (Turtle Signals)

### Qué muestra
- Estado de 4 timeframes: 5d, 10d, 20d, 50d → LONG / SHORT / NEUTRAL
- Resumen: cuántos están en LONG vs SHORT (ej: "3L / 1S")
- Fuerza de cada señal: STRONG / MODERATE / WEAK

### De dónde viene
Tabla `fact_trend`. Calculado por `turtle_template.py` (sistema Turtle clásico con breakouts).

### Cómo leerlo
Cada timeframe dice si el precio está en un breakout alcista (LONG) o bajista (SHORT) en esa ventana temporal.

| Configuración | Interpretación |
|---------------|---------------|
| 4L / 0S | Tendencia alcista fuerte en todos los timeframes |
| 3L / 1S | Tendencia alcista dominante — el corto puede ser pullback |
| 2L / 2S | Mixto — sin tendencia clara |
| 0L / 4S | Tendencia bajista fuerte en todos los timeframes |

**El 50d es el más importante:** marca la tendencia macro. Si 50d = LONG, los trades LONG tienen el viento a favor.

### Limitaciones
- Señales de tendencia son **lagging** — confirman después de que el movimiento empezó.
- Útil para confirmar dirección, no para encontrar entrada exacta. Para entrada usar VP y S&D.

---

## CARD: Supply & Demand Zones

### Qué muestra
- Zonas de demanda activas (debajo del precio actual) — las 3 más cercanas
- Zonas de supply activas (encima del precio actual) — las 3 más cercanas
- Por cada zona: precio proximal, precio distal, tipo (DBR/RBD), distancia al precio actual, win rate histórico
- Zona más cercana destacada con su probabilidad de reacción

### De dónde viene
Tabla `fact_supply_demand_zones`. Detectadas por `sd_template_v2.py`. Win rates calculados por backtesting histórico de reacciones en cada zona.

**Clasificación pre-computada (2026-05-08):** El extractor `extract_supply_demand.py` clasifica las zonas relativas al precio actual en tres columnas: `valid_for_price` (zona válida para el precio del día), `nearest_supply` (supply más cercano por encima), `nearest_demand` (demand más cercano por debajo). El dashboard lee estas columnas directamente — no hace ningún cálculo en runtime.

**Order Flow Scoring (NUEVO 2026-05-25):**
Cada zona tiene un **grado de calidad** basado en volumen y ATR durante la formación:
- **A++** (≥86 pts): Premium — volumen extremadamente alto, rango muy compacto, participación institucional masiva
- **A** (≥72 pts): Strong — volumen alto, buena eficiencia, clara acumulación/distribución
- **B+** (≥60 pts): Good — volumen por encima del promedio, formación válida
- **B** (≥48 pts): Ok — volumen moderado, zona usable con cautela
- **C** (<48 pts): Weak — volumen bajo, zona de baja confiabilidad

**Score breakdown (0-100):**
- **Volume Intensity (0-40):** Volumen de formación vs promedio 40 días. Ratio ≥3.0 = 40pts (institucional heavy)
- **Range Efficiency (0-35):** Volumen por unidad de ATR. Ratio ≥4.0 = 35pts (volumen concentrado en rango tight)
- **Formation vs Impulse (0-25):** Ratio de volumen formación/volumen impuesto. Ratio ≥5.0 = 25pts (posicionamiento antes del movimiento)

**Uso:** Priorizar zonas A++ y A para entradas. Zonas B+ y B válidas pero con sizing reducido. Evitar zonas C a menos que tengan confluencia con otros factores (VP, COT extremo, etc.).


### Cómo leerlo

**Demand zones (debajo del precio):** el precio bajó desde ahí en forma de impulso → esa área tiene compradores institucionales. Cuando el precio regresa, tiende a rebotar.

**Supply zones (encima del precio):** el precio subió desde ahí en forma de impulso → esa área tiene vendedores institucionales. Cuando el precio sube hacia ahí, tiende a rechazar.

**Tipos de zona:**
- **DBR (Drop-Base-Rally):** precio bajó → consolidó → subió. Zona de demanda.
- **RBD (Rally-Base-Drop):** precio subió → consolidó → bajó. Zona de supply.

**Proximidad:** las zonas se ordenan por cercanía al precio actual. La más cercana es la más relevante para el trading intraday/diario.

**Win rate histórico:** % de veces que el precio reaccionó en esa zona en el pasado. Calculado por backtesting sobre toda la historia disponible. Un WR de 76% significa que de cada 10 veces que el precio tocó esa zona, 7-8 veces hubo una reacción favorable.

### Dirección de la flecha
La flecha muestra si el precio está **bajando hacia demanda** (flecha verde abajo) o **subiendo hacia supply** (flecha roja arriba). Indica cuál zona es la más probable próxima reacción.

### Limitaciones
- Las zonas más antiguas (varios meses) pierden eficacia. Preferir zonas recientes.
- Una zona tocada múltiples veces pierde fuerza — el "combustible" institucional se agota.
- No operar zonas durante eventos HIGH impact (CPI, FOMC, NFP) — el spike puede romperlas.
- La clasificación (`valid_for_price`, `nearest_supply`, `nearest_demand`) se actualiza cada vez que corre el extractor. Si el precio del mercado se mueve significativamente entre ejecuciones, la clasificación puede estar desactualizada hasta el próximo run del pipeline.

---

## CARD: Volume Profile

### Qué muestra
- Imagen PNG del Volume Profile de W-1 y W-2 (últimas 2 semanas completas)
- Niveles clave: POC (Point of Control), VAH (Value Area High), VAL (Value Area Low) de cada semana
- Win rate histórico del nivel más cercano al precio actual
- Flecha desde precio actual hacia el próximo nivel proyectado
- Narrativa con contexto: régimen macro, n_touches, reaction_rate, distancia

### De dónde viene
- Imagen: generada por `generate_vp_chart.py`, guardada en `storage/charts/{Asset}/vp/{Asset}_vp.png` (GCS-ready). Servida via `/api/asset/{name}/charts/vp/{Asset}_vp.png`.
- Niveles: tabla `fact_vp_levels` (PostgreSQL) — 6 niveles (POC/VAH/VAL × W-1/W-2)
- Win rates: columna `rate_8h` en `fact_vp_levels`, calculado por backtesting histórico

### Qué es el Volume Profile
El Volume Profile muestra a qué precios se transaccionó más volumen durante una semana. Las zonas de alto volumen son niveles de "equilibrio" — el mercado estuvo de acuerdo con ese precio. Los niveles de bajo volumen son zonas de "desequilibrio" — el precio los pasó rápido.

**Niveles clave:**
- **POC (Point of Control):** el precio donde más volumen se transaccionó. Es el nivel de mayor equilibrio. El precio tiende a gravitar hacia él y a rebotar desde él.
- **VAH (Value Area High):** límite superior del 70% del volumen. Actúa como resistencia.
- **VAL (Value Area Low):** límite inferior del 70% del volumen. Actúa como soporte.

**W-1 vs W-2:**
- W-1 = semana anterior completa (más relevante)
- W-2 = dos semanas atrás (contexto adicional, especialmente si un nivel de W-2 coincide con W-1)

### Cómo leer el win rate mostrado
El porcentaje que aparece es el **win rate histórico de backtesting** del nivel más cercano al precio actual. Significa: de todas las veces históricas que el precio se acercó a ese nivel específico, en X% de los casos hubo una reacción en la dirección esperada en las próximas 8 horas.

**La dirección esperada depende del tipo de nivel:**
- VAL → rebote hacia arriba (BULLISH) — precio está en el piso del value area
- VAH → rechazo hacia abajo (BEARISH) — precio está en el techo del value area
- POC → depende del régimen macro (uptrend = BULLISH, downtrend = BEARISH, range = intraday momentum)

**El win rate varía por contexto (régimen macro × dirección semanal):**
- Mismo nivel puede tener 87% en PULLBACK_IN_UPTREND y 61% en RANGE
- El card muestra el WR del contexto actual, no un WR promedio genérico

### Frecuencia de visitas vs reacción (ambos importan)
- **n_touches:** cuántas veces históricamente el precio visitó ese nivel → dice qué tan "testado" está
- **reaction_rate:** qué % de esas visitas resultó en reacción → dice la calidad del nivel
- Un nivel con 5 toques y 90% WR es un nivel fuerte pero raro — relevante cuando aparece
- Un nivel con 200 toques y 55% WR es frecuente pero débil — menos confiable para entrada

### La flecha en el chart
La flecha dibujada en el PNG va desde el precio actual hasta el nivel proyectado más probable como próxima reacción. No es una predicción de que el precio va a llegar — es el nivel donde, SI llega, hay mayor probabilidad de reacción según el historial.

### Limitaciones
- El VP se recalcula semanalmente. Entre lunes y viernes de la semana actual, W-1 es fija.
- Assets con solo datos de 1 día (sin 1 minuto) tienen VP menos preciso — flaggeado en el backtest.
- No operar VP levels durante eventos HIGH impact.

---

## CARD: Open Interest (OI)

### Qué muestra
- OI total actual (contratos)
- Cambios porcentuales: 1w, 4w, 13w
- Régimen actual: HEALTHY_BULL / SHORT_COVER / HEALTHY_BEAR / LIQUIDATION
- Posiciones netas de Leveraged Money (longs vs shorts)

### De dónde viene
`fact_cot` (columnas OI) + `research/open_interest/outputs/`. Calculado por `oi_analysis.py`.

### Cómo leerlo

| OI | Precio | Régimen | Interpretación |
|----|--------|---------|---------------|
| ↑ sube | ↑ sube | HEALTHY_BULL | Acumulación real — longs genuinos entrando |
| ↓ baja | ↑ sube | SHORT_COVER | Shorts saliendo — menos confiable, puede revertir |
| ↑ sube | ↓ baja | HEALTHY_BEAR | Distribución real — shorts genuinos entrando |
| ↓ baja | ↓ baja | LIQUIDATION | Longs saliendo — puede ser capitulación (señal contraria) |

**LIQUIDATION** en extremo = posible señal de reversión alcista (todos los longs débiles ya salieron).

---

## CARD: Sunday Open

### Qué muestra
- Gap del domingo al lunes: tamaño en puntos y %
- Dirección del gap: UP / DOWN
- Dirección de las primeras 2 horas: UP / DOWN / FLAT
- Posición del Sunday Open vs VP W-1 (ABOVE_VAH / WITHIN_VA / BELOW_VAL)
- Edge histórico de la configuración actual

### De dónde viene
`research/sunday_open/outputs/`. Calculado por `sunday_open_analysis.py`.

### Cómo leerlo
El edge más fuerte (Tier 1) es la posición del Sunday Open vs el Value Area de la semana anterior:

| Posición | Edge histórico |
|----------|---------------|
| BELOW_VAL | +14 a +26pp bullish esta semana |
| WITHIN_VA | Neutral — sin edge claro |
| ABOVE_VAH | -5 a -19pp bearish esta semana |

Si abre BELOW_VAL → el mercado está "de oferta" bajo el value area → institucionales tenderán a comprar para llevarlo de vuelta dentro del VA → sesgo alcista para la semana.

---

## CARD: Balance Gauge

### Qué muestra
- Score combinado de desbalance de mercado (0-100)
- Deviation % del ratio actual up/down vs norma histórica
- Señal: IMMINENT_CORRECTION / PREPARE_FOR_MAJOR_CORRECTION / NEUTRAL
- Confluencia con Valuation (si ambos dicen lo mismo = señal más fuerte)

### De dónde viene
`research/balance_gauge/outputs/`. Calculado por `balance_gauge_template.py`.

### Cómo leerlo
Mide si el mercado ha tenido demasiados días consecutivos en una dirección vs su norma histórica. Un desequilibrio extremo aumenta la probabilidad de corrección.

- Deviation semanal > +50% = mercado sobreextendido alcista → aumenta probabilidad de corrección
- Confluencia con valuation overvalued = señal de reversión muy fuerte

---

## CARD: Economic Events

### Qué muestra
- Próximos eventos HIGH impact relevantes para el asset (próximos 7 días)
- Fade rate histórica post-spike para ese tipo de evento en ese asset
- Ventanas recomendadas: evitar 2h antes, posible fade opportunity después

### De dónde viene
`research/economic_events/outputs/` + API Finnhub (calendario forward). Calculado por `economic_event_template.py`.

### Cómo leerlo
Los eventos HIGH impact (CPI, NFP, FOMC) causan spikes de volatilidad. El análisis mide:
- **Fade rate:** % de veces que el spike inicial se revirtió en la hora siguiente
- **Drift:** si el precio ya se movía en una dirección antes del evento
- **Edge de fade:** si el fade rate supera el baseline → oportunidad de operar la reversión post-spike

**Regla general:** no entrar en posiciones nuevas en las 2h antes de un evento HIGH. Evaluar fade opportunity después del spike si hay edge histórico.

---

## CARD: Playbook Setups (PB001 + PB002)

### Qué muestra
- Setups activos detectados automáticamente por PB001 (VP VAL/VAH + LVN Reaction) y PB002 (S&D Zone Reaction)
- Por cada setup: dirección (LONG/SHORT), nivel VP (VAL/VAH), entry price, stop price, T1 (POC), T2 (VAH/VAL opuesto), R:R ratio calculado
- **Narrativa dinámica** que se actualiza automáticamente según movimiento del precio (implementado 2026-05-15)
- **Badge de estado dinámico** (APPROACHING, AT_LEVEL, REACTED, WAITING) con colores visuales
- Checklist 6 bloques (A-F) con estado pass/fail/pending y descripción específica del setup
- Imagen VP del asset (misma que VP card) — clickeable para fullscreen
- HR% histórico del nivel (tasa de reacción en los últimas 8h post-toque)
- Badge de convicción: `AAA` (≥3 bonus) / `NORMAL` (1-2 bonus) / `MIN` (0 bonus)

### De dónde viene
Tabla `fact_setups`.
- **PB001:** Detectados por `detect_pb001_setup()` en `etl/extract_vp.py`.
- **PB002:** Detectados por `detect_playbook_setups_pb002()` en `etl/extract_supply_demand.py`.

Ambos corren como parte del pipeline diario.

**Campos clave (PB001 — VP/LVN):**
- `entry_price` — nivel VP exacto (VAL o VAH)
- `stop_price` — `entry ± 1.5 × ATR1d` (de `fact_atr`)
- `target_t1` — POC del perfil W-1 (tomar 50% de la posición)
- `target_t2` — VAH (LONG) o VAL (SHORT) del perfil W-1 (salir resto)
- `rr_ratio` — `|T1 - entry| / |entry - stop|` — calculado en el extractor
- `rate_8h` — HR% almacenado como porcentaje (ej: `62.9`, no `0.629`)
- `playbook_id` — `LVN_VAL_BOUNCE` / `LVN_VAH_REJECTION` / `LVN_DOUBLE_DIST`

**Campos clave (PB002 — S&D Zone Reaction):**
- `entry_price` — precio proximal de la zona (demand: `base_high`; supply: `base_low`)
- `stop_price` — `proximal ± 1.5 × ATR1h` (de `fact_atr`)
- `target_t1` — precio distal de la zona (demand: `base_low`; supply: `base_high`)
- `dist_pct` — distancia % del precio actual al proximal (gate: ≤ 1%)
- `rr_ratio` — `|distal - proximal| / |proximal - stop|` — calculado en el extractor
- `playbook_id` — `SD_DEMAND_REACTION` (LONG/DBR) / `SD_SUPPLY_REACTION` (SHORT/RBD)

### Lógica de filtrado — solo setups válidos llegan

**PB001 (VP/LVN):** El extractor valida 3 requisitos antes de escribir a DB:
1. Asset en lista de válidos para la dirección (HR ≥ 65% histórico)
2. Precio dentro del ±1.5% del VAL/VAH con LVN del tipo correcto
3. **R:R ≥ 2.0** — si el ratio reward/risk es menor, el setup no se crea

**Snapshot VP utilizado (actualizado 2026-05-21):**
- **W-1 (midweek):** `this_sunday → today` — solo la semana en curso (ej: domingo 17-mayo → jueves 21-mayo). Perfil parcial de la semana activa.
- **W-2 (weekly):** semana anterior completa (domingo → viernes). Perfil maduro.
- Los niveles mostrados en el setup (`entry_price`, `target_t1`) corresponden **siempre a la semana en curso** (W-1 midweek).

**Shapes y su playbook asociado:**
| Shape | Descripción | Playbook |
|-------|-------------|----------|
| `P` | POC arriba, cola abajo del VAL (tail_below) | `LVN_VAL_BOUNCE` LONG |
| `b` | POC abajo, cola arriba del VAH (tail_above) | `LVN_VAH_REJECTION` SHORT |
| `double_dist` | 2 HVNs separados por LVN central (bimodalidad real) | `LVN_DOUBLE_DIST` bidireccional |
| `D` | Perfil balanceado, sin forma dominante | Sin playbook activo |

Detección de `double_dist` usa `scipy.signal.find_peaks` — requiere 2 picos HVN con valley ratio < 35% del menor pico y cada distribución > 8% del volumen total.

**PB002 (S&D Zone Reaction):** El extractor valida:
1. Zona activa (`is_active=TRUE`) y no completamente rota
2. Precio dentro del 1% del proximal (`dist_pct ≤ 0.01`)
3. Context Tier: bonuses de COT extremo, valuation extrema, Balance Gauge y bg_direction
4. **R:R ≥ 1.5** — stop sizing ATR1h desde proximal

### Checklist de 6 bloques (PB001 — VP/LVN)
| Bloque | Validación | Fuente |
|--------|-----------|--------|
| A — Contexto macro | Asset válido para dirección + sin HIGH impact | `block_a_pass` en DB |
| B — Nivel VP + LVN | Precio en VAL/VAH con LVN adyacente intact | `block_b_pass` en DB |
| C — Entry model | `entry_price` existe en DB | calculado en frontend |
| D — Stop + Targets | `stop_price` y `target_t1` existen, R:R ≥ 2.0 | calculado en frontend |
| E — Convicción bonus | `bonus_count > 0` (COT / S&D / OI / Seas) | `bonus_count` en DB |
| F — Sin invalidación | No hay `invalidation_reason` en DB | `invalidation_reason` en DB |

### Checklist de 6 bloques (PB002 — S&D Zone Reaction)
| Bloque | Validación | Fuente |
|--------|-----------|--------|
| A — Zona válida | `is_active=TRUE`, zona no rota, proximal intacto | `block_a_pass` en DB |
| B — Proximidad | Precio ≤ 1% del proximal (`dist_pct`) | `block_b_pass` en DB |
| C — Entry model | `entry_price = proximal` calculado | calculado en frontend |
| D — Stop + Targets | `stop_price` (proximal ± ATR1h) y `target_t1` (distal), R:R ≥ 1.5 | calculado en frontend |
| E — Context Tier bonus | `bonus_count > 0` (COT extremo / Val extrema / Gauge / bg_direction) | `bonus_count` en DB |
| F — Sin invalidación | No hay `invalidation_reason` en DB | `invalidation_reason` en DB |

### Sizing por convicción — PB001
```
0 bonus (MIN)    → arriesgar 0.5% del capital
1-2 bonus (NORMAL) → arriesgar 1.0% del capital
3+ bonus (AAA)   → arriesgar 1.5% del capital
```

### Assets con edge confirmado — PB001 (HR ≥ 65%)
- **LONG (VAL + tail_below):** Wheat, Crude Oil, Platinum, Bitcoin, Ethereum, Dow Jones, Palladium, Gold, Nasdaq, S&P 500, Silver, Russell 2000, Euro, AUD, GBP
- **SHORT (VAH + tail_above):** Corn, Wheat, Crude Oil, Bitcoin, Platinum, Ethereum, Palladium, NZD, US T-Bonds

### Assets con edge confirmado — PB002 (reaction_5d/10d/20d ≥ 50%, favorable ≥ 40%)
PB002 no usa lista fija — cualquier asset con zona activa válida y precio en proximidad puede generar setup. La confianza (`MIN` / `NORMAL` / `AAA`) escala con el número de Context Tier bonuses:
```
0 bonus (MIN)    → arriesgar 0.25% del capital
1-2 bonus (NORMAL) → arriesgar 0.5% del capital
3+ bonus (AAA)   → arriesgar 1.0% del capital
```

### Narrativa Dinámica (implementado 2026-05-15)

La narrativa del setup se actualiza automáticamente cada vez que corre el pipeline (3×/día) para reflejar la posición actual del precio vs niveles VP.

**Estados dinámicos:**
- 🎯 **AT_LEVEL** (amarillo) — Precio EN el nivel (±0.5%). Ejemplo: "Precio EN VAL 1.3503 (±0.2%). Monitoreando confirmación de bounce con EM1..."
- → **APPROACHING** (azul) — Precio acercándose (0.5%-2%). Ejemplo: "Precio acercándose a VAL 1.3503 (+1.31%). Nivel ideal — esperando bounce long..."
- ✓ **REACTED** (verde) — Precio tocó nivel y rebotó. Ejemplo: "Precio tocó VAL 1.3503 y rebotó +0.5%. Bounce confirmado..."
- ⏳ **WAITING** (gris) — Precio lejos del nivel (>2%). Ejemplo: "Precio a +2.8% de VAL. Esperando acercamiento..."

**Invalidación automática:**
Los setups se marcan como INVALIDATED automáticamente si:
- **STALE_LEVEL** — El `entry_price` del setup difiere >2% del VAL/VAH actual de W-1. Ocurre cuando se genera un nuevo snapshot VP midweek y los niveles cambian. El setup viejo se invalida y el extractor puede generar uno nuevo con los niveles correctos.
- **OUT_OF_VALUE_AREA** — Precio rompió VAH (LONG) o VAL (SHORT) y salió del área de juego
- **CROSSED_NO_REACTION** — Precio cruzó nivel de entrada >0.8% sin reaccionar
- **EXPIRED** — Setup activo >14 días sin ejecutarse (ventana ampliada para cubrir ciclo semanal)

**Fuente de datos:**
- Narrativa almacenada en `fact_setups.conditions_detail->scenario_narrative` (JSONB)
- Actualizada por `update_active_setups()` en `etl/extract_vp.py`
- Integra distancia al nivel, ATR consumed, y contexto macro

### Cómo leerlo
1. Si aparece un setup → los 3 filtros automáticos ya pasaron. El checklist muestra el estado detallado.
2. **Badge de estado** (AT_LEVEL, APPROACHING, etc.) → indica qué está pasando AHORA con el precio
3. **Narrativa dinámica** → explica distancia al nivel, dirección esperada, y próximos pasos
4. **Bloques A y B en verde** = el nivel VP es válido y el precio está en zona.
5. **Bloque D con R:R** = stop y targets calculados. R:R ≥ 2.0 siempre (filtro del extractor).
6. **Bloque C (entry model)** = el precio de entrada está calculado, pero la confirmación visual en chart (EM1/EM2/EM4) es responsabilidad del trader antes de ejecutar.
7. **Si 0 setups activos** = no hay asset con geometría VP favorable y R:R ≥ 2.0 hoy. No forzar entrada.

### Limitaciones
- El setup detecta el nivel VP válido, pero la **confirmación de entrada** (double wick, internal swing, candle flip) requiere revisión manual del chart en 1H/15M.
- `stop_price = 1.5 × ATR1d` puede ser amplio en assets muy volátiles (Ethereum, Bitcoin). Validar siempre que la distancia esté en rango 1×–2.5× ATR antes de entrar.
- Los setups se recalculan diariamente al correr el pipeline. Si el precio se aleja del nivel durante el día, el setup puede seguir mostrando como activo hasta el próximo run.

---

## Open Interest Context (Trend Metric Card — Sección D)

**Fuente de datos:** `fact_oi_signals` (calculado por `etl/extract_oi.py` v2.0 desde `fact_cot`)

**Señales generadas:**
- `OI_TREND_HEALTH` — régimen actual basado en precio × OI direction (4 semanas)
- `OI_MOMENTUM` — percentil histórico del nivel de OI absoluto en ventana 13w

### Régimen (precio × OI)

| Régimen | Precio 4w | OI 4w | Interpretación |
|---|---|---|---|
| `HEALTHY_BULL` | ↑ | ↑ | Nuevo dinero entrando en longs — trend respaldado institucionalmente |
| `SHORT_COVER` | ↑ | ↓ | Shorts cerrando posiciones, no nuevos longs — trend puede debilitarse |
| `HEALTHY_BEAR` | ↓ | ↑ | Nuevo dinero entrando en shorts — presión vendedora genuina |
| `LIQUIDATION` | ↓ | ↓ | Longs capitulando — posible zona de acumulación próxima |
| `NEUTRAL` | flat | flat | Sin dirección clara — esperar confirmación |

Umbral flat: ±0.5% en 4 semanas. Precio proxy: delta del `strick_index` en 4 semanas.

### Posicionamiento histórico (13w)

Percentil del nivel de `open_interest` absoluto dentro de las últimas 13 semanas (0–100).

- **≥ 80** → EXTREMO BULL (OI en máximos históricos del período — participación muy alta)
- **≤ 20** → EXTREMO BEAR (OI en mínimos históricos del período — participación muy baja)
- **20–80** → Zona neutral — sin señal de momentum

### Interpretación combinada

Cuando el régimen es `NEUTRAL` + momentum `EXTREMO BEAR/BULL`: el OI está en extremos históricos sin dirección de precio confirmada — zona de potencial agotamiento o acumulación, no operar sin confirmación adicional.

### Ciclo de actualización

Semanal — cada viernes post-publicación CFTC (Thursday 3:30pm ET). El extractor calcula directamente desde `fact_cot` sin dependencia de CSVs intermedios.

---

## Notas de uso general

### Confluencia es clave
Ninguna card por sí sola es señal de entrada. El valor del dashboard está en ver cuántas cards apuntan en la misma dirección. El score total lo resume, pero siempre revisar las cards individualmente para entender el "por qué".

### La imagen VP es la guía de niveles
Para decidir exactamente dónde entrar, la imagen del Volume Profile es la referencia principal. Muestra visualmente los niveles más relevantes de las últimas 2 semanas con el contexto de precio histórico reciente.

### Supply & Demand + VP = confluencia de entrada
Si una zona S&D coincide con un nivel VP (ej: VAL W-1 está dentro de una zona DBR demand) → nivel de confluencia extremadamente fuerte. Máxima probabilidad de reacción.

### Win rates son probabilidades, no garantías
Un WR de 80% significa que 8 de cada 10 veces funcionó históricamente. El 20% restante no funcionó. Siempre usar stop loss y gestión de riesgo independientemente del WR mostrado.

---

**FIN DEL DOCUMENTO**

Ver también:
- `docs/DASHBOARD_DATA_INVENTORY.md` — inventario técnico de tablas y campos
- `docs/DASHBOARD_DESIGN.md` — diseño visual y arquitectura del dashboard
- `docs/METHODOLOGY_SCORING_ENGINE.md` — cómo se calcula el score total
