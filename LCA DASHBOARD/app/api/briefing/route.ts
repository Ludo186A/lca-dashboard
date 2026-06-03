import { NextResponse } from 'next/server'
import { readFileSync, readdirSync } from 'fs'
import { join } from 'path'

export const dynamic = 'force-dynamic'

const REPORTS_DIR = process.env.NODE_ENV === 'production'
  ? '/workspace/reports'
  : join(process.cwd(), '..', 'reports')

function findLatestBriefing(): { path: string; date: string } | null {
  try {
    const files = readdirSync(REPORTS_DIR)
      .filter(f => f.startsWith('briefing_') && f.endsWith('.md'))
      .sort()
      .reverse()
    if (files.length === 0) return null
    const latest = files[0]
    const date = latest.replace('briefing_', '').replace('.md', '')
    return { path: join(REPORTS_DIR, latest), date }
  } catch {
    return null
  }
}

function parseBriefing(content: string) {
  // ── Regime label + emoji ──────────────────────────────────────────────────
  const labelMatch = content.match(/##\s*([\u{1F300}-\u{1FFFF}⚪🟢🟡🟠🔴]\s*.+?Macro Regime:\s*(.+))/u)
  const labelRaw   = content.match(/##.*Macro Regime:\s*(.+)/i)?.[1]?.trim() || 'N/A'
  // Extract emoji from the line
  const emojiMatch = content.match(/##\s*([^\w\s])\s*Macro Regime:/u)
  const emoji      = emojiMatch?.[1] || '⚪'

  // ── Regime narrative (paragraph immediately after Macro Regime header) ────
  // Use line-by-line approach to avoid encoding issues with ---
  const lines = content.split('\n')
  let regimeNarrative = ''
  let inRegimeBlock = false
  for (let i = 0; i < lines.length; i++) {
    if (/##.*Macro Regime:/i.test(lines[i])) { inRegimeBlock = true; continue }
    if (inRegimeBlock && lines[i].trim() === '') continue
    if (inRegimeBlock && lines[i].startsWith('---')) break
    if (inRegimeBlock && lines[i].startsWith('##')) break
    if (inRegimeBlock) { regimeNarrative += lines[i] + ' '; }
  }
  regimeNarrative = regimeNarrative.trim()

  // ── Signal Summary table ──────────────────────────────────────────────────
  // | **DXY** | weakening | bullish | moderate | 98.44 |
  const dxyRowMatch  = content.match(/\*\*DXY\*\*\s*\|\s*([^|]+)\|\s*([^|]+)\|\s*([^|]+)\|\s*([^|]+)/)
  const ycRowMatch   = content.match(/\*\*Yield Curve\*\*\s*\|\s*([^|]+)\|\s*([^|]+)\|\s*([^|]+)\|\s*([^|]+)/)
  const roroRowMatch = content.match(/\*\*RORO\*\*\s*\|\s*([^|]+)\|\s*([^|]+)\|\s*(z=[^|]+)\|/)

  const dxy = {
    regime:    dxyRowMatch?.[1]?.trim() || 'N/A',
    direction: dxyRowMatch?.[2]?.trim() || 'N/A',
    strength:  dxyRowMatch?.[3]?.trim() || 'N/A',
    value:     parseFloat(dxyRowMatch?.[4]?.trim() || '0') || 0,
  }
  const yc = {
    regime:    ycRowMatch?.[1]?.trim() || 'N/A',
    direction: ycRowMatch?.[2]?.trim() || 'N/A',
    strength:  ycRowMatch?.[3]?.trim() || 'N/A',
    value:     parseFloat(ycRowMatch?.[4]?.trim() || '0') || 0,
  }
  const roroZStr = roroRowMatch?.[3]?.trim() || 'z=0'
  const roro = {
    regime:    roroRowMatch?.[1]?.trim() || 'N/A',
    direction: roroRowMatch?.[2]?.trim() || 'N/A',
    z_score:   parseFloat(roroZStr.replace('z=', '')) || 0,
  }

  // ── Macro Narrative section — line-by-line extraction ─────────────────────
  const narrativeParagraphs: string[] = []
  let inNarrBlock = false
  let currentPara = ''
  for (let i = 0; i < lines.length; i++) {
    if (/## Macro Narrative/i.test(lines[i])) { inNarrBlock = true; continue }
    if (inNarrBlock && lines[i].startsWith('---')) break
    if (inNarrBlock && lines[i].startsWith('##')) break
    if (inNarrBlock) {
      if (lines[i].trim() === '') {
        if (currentPara.trim()) { narrativeParagraphs.push(currentPara.trim()); currentPara = '' }
      } else {
        currentPara += lines[i] + ' '
      }
    }
  }
  if (currentPara.trim()) narrativeParagraphs.push(currentPara.trim())

  // ── Liquidity Flow ────────────────────────────────────────────────────────
  const favorsMatch  = content.match(/\*\*Favors\*\*\s*\|\s*(.+)/)
  const againstMatch = content.match(/\*\*Under Pressure\*\*\s*\|\s*(.+)/)
  const favors  = (favorsMatch?.[1] || '').replace(/\|.*$/, '').trim().split(',').map(s => s.trim()).filter(Boolean)
  const against = (againstMatch?.[1] || '').replace(/\|.*$/, '').trim().split(',').map(s => s.trim()).filter(Boolean)

  // ── Alerts — line-by-line (emoji in header breaks regex) ───────────────────
  const alerts: string[] = []
  let inAlertBlock = false
  for (let i = 0; i < lines.length; i++) {
    if (/##.*Alert/i.test(lines[i])) { inAlertBlock = true; continue }
    if (inAlertBlock && lines[i].startsWith('---')) break
    if (inAlertBlock && lines[i].startsWith('##')) break
    if (inAlertBlock && lines[i].trim().startsWith('-')) {
      alerts.push(lines[i].trim().replace(/^-\s*/, ''))
    }
  }

  // ── Data freshness line ───────────────────────────────────────────────────
  const dataLineMatch = content.match(/\*Data: (.+)\*/)
  const dataLine      = dataLineMatch?.[1]?.trim() || ''

  return {
    label: labelRaw,
    emoji,
    regime_narrative: regimeNarrative,
    dxy,
    yc,
    roro,
    narrative_paragraphs: narrativeParagraphs,
    favors,
    against,
    alerts,
    data_line: dataLine,
  }
}

export async function GET() {
  try {
    const found = findLatestBriefing()
    if (!found) {
      return NextResponse.json(
        { error: 'No briefing found. Run generate_briefing.py first.' },
        { status: 404 }
      )
    }

    const content = readFileSync(found.path, 'utf-8')
    const parsed  = parseBriefing(content)

    return NextResponse.json({
      date: found.date,
      ...parsed,
    })
  } catch (error) {
    console.error('[api/briefing] Error:', error)
    return NextResponse.json(
      { error: 'Failed to load briefing' },
      { status: 500 }
    )
  }
}
