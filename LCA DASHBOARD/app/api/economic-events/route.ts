import { sql } from '@/lib/db'
import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

// ─── Events that are US-only (filter out if country != 'US') ──────────────────
const US_ONLY_EVENTS = new Set([
  'Non-Farm Employment Change', 'Nonfarm Payrolls', 'Unemployment Rate',
  'Unemployment Claims', 'Initial Jobless Claims',
  'CPI', 'Consumer Price Index', 'Core CPI', 'PPI', 'Core PPI', 'PCE',
  'FOMC', 'Federal Funds Rate', 'Fed Interest Rate',
  'GDP', 'Retail Sales', 'ISM Manufacturing', 'ISM Services',
  'ADP Non-Farm', 'Durable Goods', 'Building Permits', 'Housing Starts',
])

// ─── Event → affected assets map (same as weekly_economic_calendar.py) ────────
const EVENT_ASSET_IMPACT: Record<string, string[]> = {
  'Non-Farm Employment Change':   ['SP_Index', 'Nasdaq', 'Dow_Jones', 'Gold', 'Euro_Dollar', 'British_Pound', 'Japanese_Yen', 'Australian_Dollar'],
  'Nonfarm Payrolls':             ['SP_Index', 'Nasdaq', 'Dow_Jones', 'Gold', 'Euro_Dollar', 'British_Pound', 'Japanese_Yen'],
  'Unemployment Rate':            ['SP_Index', 'Nasdaq', 'Dow_Jones', 'Gold', 'Euro_Dollar', 'British_Pound'],
  'Unemployment Claims':          ['SP_Index', 'Nasdaq', 'Gold', 'US_T_Bonds'],
  'Initial Jobless Claims':       ['SP_Index', 'Nasdaq', 'Gold', 'US_T_Bonds'],
  'CPI':                          ['SP_Index', 'Nasdaq', 'Gold', 'Euro_Dollar', 'British_Pound', 'US_T_Bonds'],
  'Consumer Price Index':         ['SP_Index', 'Nasdaq', 'Gold', 'Euro_Dollar', 'US_T_Bonds'],
  'Core CPI':                     ['SP_Index', 'Nasdaq', 'Gold', 'Euro_Dollar', 'US_T_Bonds'],
  'PPI':                          ['SP_Index', 'Nasdaq', 'Gold'],
  'Core PPI':                     ['SP_Index', 'Nasdaq'],
  'PCE':                          ['SP_Index', 'Nasdaq', 'Gold', 'US_T_Bonds'],
  'FOMC':                         ['SP_Index', 'Nasdaq', 'Dow_Jones', 'Gold', 'Euro_Dollar', 'British_Pound', 'Japanese_Yen', 'US_T_Bonds'],
  'Federal Funds Rate':           ['SP_Index', 'Nasdaq', 'Gold', 'Euro_Dollar', 'US_T_Bonds'],
  'Fed Interest Rate':            ['SP_Index', 'Nasdaq', 'Gold', 'Euro_Dollar', 'US_T_Bonds'],
  'GDP':                          ['SP_Index', 'Nasdaq', 'Gold', 'US_T_Bonds'],
  'Retail Sales':                 ['SP_Index', 'Nasdaq', 'Gold', 'Euro_Dollar'],
  'ISM Manufacturing':            ['SP_Index', 'Nasdaq', 'Gold', 'Euro_Dollar', 'Copper_High_Grade'],
  'ISM Services':                 ['SP_Index', 'Nasdaq', 'Gold', 'Euro_Dollar'],
  'PMI':                          ['SP_Index', 'Nasdaq', 'Gold', 'Euro_Dollar'],
  'ADP Non-Farm':                 ['SP_Index', 'Nasdaq', 'Gold'],
  'Durable Goods':                ['SP_Index', 'Nasdaq'],
  'Building Permits':             ['SP_Index'],
  'Housing Starts':               ['SP_Index'],
  'Trade Balance':                ['Australian_Dollar', 'Japanese_Yen', 'Gold'],
  'Main Refinancing Rate':        ['Euro_Dollar', 'Gold', 'British_Pound'],
  'ECB':                          ['Euro_Dollar', 'Gold', 'British_Pound'],
  'BOJ':                          ['Japanese_Yen', 'Gold'],
  'BOE':                          ['British_Pound', 'Euro_Dollar'],
  'SNB':                          ['Swiss_Franc', 'Gold', 'Euro_Dollar'],
  'RBA':                          ['Australian_Dollar'],
  'RBNZ':                         ['NZD'],
  'Employment Change':            ['Australian_Dollar', 'British_Pound', 'Canadian_Dollar'],
  'Caixin':                       ['Gold', 'Silver', 'Copper_High_Grade', 'Australian_Dollar'],
  'Manufacturing PMI':            ['Gold', 'Silver', 'Copper_High_Grade'],
  'Crude Oil Inventories':        ['Crude_Oil'],
  'API Weekly Crude Oil':         ['Crude_Oil'],
  'Tokyo Core CPI':               ['Japanese_Yen'],
}

// ─── Event name → internal type bucket (mirrors extract_economic_events.py) ──
const EVENT_TYPE_BUCKETS: Record<string, string> = {
  'Non-Farm Employment Change': 'NFP',  'Nonfarm Payrolls': 'NFP',
  'Unemployment Rate':          'NFP',  'ADP Non-Farm':      'NFP',
  'CPI':    'CPI',  'Consumer Price Index': 'CPI',  'Core CPI': 'CPI',
  'FOMC':   'FOMC', 'Federal Funds Rate':   'FOMC', 'Fed Interest Rate': 'FOMC',
  'GDP':    'GDP',
  'Retail Sales': 'Retail',
  'Initial Jobless Claims': 'Claims', 'Unemployment Claims': 'Claims',
  'PCE':    'PCE',
  'PPI':    'PPI',
  'ISM Manufacturing': 'ISM/PMI', 'ISM Services': 'ISM/PMI', 'PMI': 'ISM/PMI',
}

function normalizeEventType(name: string): string {
  for (const [key, bucket] of Object.entries(EVENT_TYPE_BUCKETS)) {
    if (name.toLowerCase().includes(key.toLowerCase())) return bucket
  }
  return 'Other'
}

function getAffectedAssets(eventName: string, country?: string): string[] {
  for (const [pattern, assets] of Object.entries(EVENT_ASSET_IMPACT)) {
    if (eventName.toLowerCase().includes(pattern.toLowerCase())) {
      // US-only events: skip if country is not US
      if (US_ONLY_EVENTS.has(pattern) && country && country.toUpperCase() !== 'US') return []
      return assets
    }
  }
  return []
}

// ─── Finnhub fetch ────────────────────────────────────────────────────────────
interface FinnhubEvent {
  country: string
  time: string   // e.g. "2026-04-30 12:30:00" or "2026-04-3012:30:00"
  event: string
  actual: number | null
  estimate: number | null
  prev: number | null
  impact?: string
  unit?: string
}

async function fetchFinnhubWeek(finnhubKey: string): Promise<FinnhubEvent[]> {
  const now = new Date()
  // Monday of current week
  const dayOfWeek = now.getDay() === 0 ? 6 : now.getDay() - 1  // Mon=0
  const monday = new Date(now)
  monday.setDate(now.getDate() - dayOfWeek)
  const sunday = new Date(monday)
  sunday.setDate(monday.getDate() + 6)

  const fmt = (d: Date) => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`
  const url = `https://finnhub.io/api/v1/calendar/economic?from=${fmt(monday)}&to=${fmt(sunday)}&token=${finnhubKey}`

  try {
    const res = await fetch(url, { next: { revalidate: 3600 } })
    if (!res.ok) return []
    const data = await res.json()
    const events: FinnhubEvent[] = data?.economicCalendar ?? []
    // Keep only HIGH impact events that affect our assets
    return events.filter(ev => {
      const isHigh = ev.impact?.toLowerCase() === 'high'
      const affected = getAffectedAssets(ev.event, ev.country)
      return isHigh && affected.length > 0
    })
  } catch {
    return []
  }
}

function parseFinnhubDate(raw: string): { date: string; time: string } {
  // Finnhub 'time' field: "2026-04-30 12:30:00" or "2026-04-3012:30:00" or "2026-04-30T12:30:00"
  const clean = raw.replace('T', '').replace(' ', '')
  const date = clean.slice(0, 10)
  const timePart = clean.length >= 16 ? clean.slice(10, 16) : '00:00'
  return { date, time: timePart }
}

// ─── DB analytical signals for the current week ───────────────────────────────
interface DbSignal {
  asset_name: string
  signal_type: string
  value: string | null
  notes: string | null
  timeframe: string | null  // stores event_type bucket e.g. "NFP", "CPI"
  date: string
}

// ─── Main handler ─────────────────────────────────────────────────────────────
export async function GET() {
  try {
    const finnhubKey = process.env.FINNHUB_API_KEY ?? ''

    // 1. Fetch raw calendar from Finnhub
    const rawEvents = finnhubKey ? await fetchFinnhubWeek(finnhubKey) : []

    // 2. Fetch latest analytical signals from DB (last 14 days to cover weekly runs)
    const dbSignals = await sql`
      SELECT
        da.asset_name,
        fs.signal_type,
        fs.value,
        fs.notes,
        fs.timeframe,
        fs.date
      FROM fact_signals fs
      JOIN dim_assets da ON da.asset_id = fs.asset_id
      WHERE fs.signal_type IN ('EV_FADE_BIAS', 'EV_VOL_SPIKE', 'EV_DRIFT_BULL', 'EV_DRIFT_BEAR')
        AND fs.date >= CURRENT_DATE - INTERVAL '14 days'
      ORDER BY fs.date DESC
    ` as unknown as DbSignal[]

    // Build lookup: bucket -> asset_name -> signal
    const signalMap = new Map<string, Map<string, DbSignal>>()
    for (const sig of dbSignals) {
      const bucket = sig.timeframe ?? 'Other'
      if (!signalMap.has(bucket)) signalMap.set(bucket, new Map())
      const inner = signalMap.get(bucket)!
      // Keep the most recent signal per asset+bucket
      if (!inner.has(sig.asset_name)) inner.set(sig.asset_name, sig)
    }

    // 3. Build unified event list
    const calendarEvents = rawEvents.map((ev, idx) => {
      const { date, time } = parseFinnhubDate(ev.time ?? '')
      const affectedAssets = getAffectedAssets(ev.event, ev.country)
      const bucket = normalizeEventType(ev.event)
      const bucketSignals = signalMap.get(bucket)

      // Collect analytical signals for assets affected by this event
      const analyticalSignals: Array<{
        asset_name: string
        signal_type: string
        value: number | null
        notes: string | null
      }> = []

      if (bucketSignals) {
        for (const assetName of affectedAssets) {
          const sig = bucketSignals.get(assetName)
          if (sig) {
            analyticalSignals.push({
              asset_name: assetName,
              signal_type: sig.signal_type,
              value: sig.value ? Number(sig.value) : null,
              notes: sig.notes,
            })
          }
        }
      }

      const impactLevel = affectedAssets.length >= 5 ? 'high'
        : affectedAssets.length >= 2 ? 'medium' : 'low'

      return {
        id:                idx,
        event:             ev.event,
        country:           ev.country,
        date,
        time,
        affected_assets:   affectedAssets,
        impact_level:      impactLevel,
        actual:            ev.actual ?? null,
        forecast:          ev.estimate ?? null,
        previous:          ev.prev ?? null,
        analytical_signals: analyticalSignals,
        has_signal:        analyticalSignals.length > 0,
      }
    })

    // Sort by date then time
    calendarEvents.sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`))

    return NextResponse.json({
      events: calendarEvents,
      count: calendarEvents.length,
      has_finnhub: Boolean(finnhubKey),
      week_range: getWeekRange(),
    })
  } catch (error) {
    console.error('[api/economic-events] Error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch economic events' },
      { status: 500 }
    )
  }
}

function getWeekRange(): { from: string; to: string } {
  const now = new Date()
  const dayOfWeek = now.getDay() === 0 ? 6 : now.getDay() - 1
  const monday = new Date(now)
  monday.setDate(now.getDate() - dayOfWeek)
  const sunday = new Date(monday)
  sunday.setDate(monday.getDate() + 6)
  const fmt = (d: Date) => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`
  return { from: fmt(monday), to: fmt(sunday) }
}
