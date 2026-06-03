/**
 * Shared formatting utilities for dashboard components
 * Uses asset metadata for intelligent formatting
 */

// Asset metadata mapping (synced with backend asset_mapping.yaml)
const ASSET_DECIMALS: Record<string, number> = {
  // Indices
  'SP_Index': 0,
  'Nasdaq': 0,
  'Russell_2000': 0,
  'Dow_Jones': 0,
  'Dollar_Index': 2,
  // Forex
  'Euro_Dollar': 4,
  'British_Pound': 4,
  'Japanese_Yen': 4,
  'Australian_Dollar': 4,
  'Swiss_Franc': 4,
  'NZD': 4,
  // Commodities
  'Gold': 2,
  'Silver': 2,
  'Copper_High_Grade': 2,
  'Crude_Oil': 2,
  'Palladium': 2,
  'Platinum': 2,
  'Corn': 2,
  'Wheat': 2,
  // Bonds
  'US_T_Bonds': 2,
  'TNotes_10Y': 2,
  // Crypto
  'Bitcoin': 2,
  'Ethereum': 2,
}

/**
 * Format price with asset-specific decimal places
 * @param value - The numeric value to format
 * @param assetName - Asset name (e.g., 'Euro_Dollar', 'Gold', 'Nasdaq')
 * @param overrideDecimals - Optional override for specific use cases
 * @returns Formatted price string with proper decimals and thousand separators
 */
export function fmtPrice(
  value: number | string | null | undefined,
  assetName: string,
  overrideDecimals?: number
): string {
  if (value == null) return '—'
  
  const n = Number(value)
  if (isNaN(n)) return '—'
  
  // Get decimals from metadata
  const decimals = overrideDecimals ?? ASSET_DECIMALS[assetName] ?? 2
  
  // Use Intl.NumberFormat for proper localization
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  }).format(n)
}

/**
 * Format percentage with optional decimal places
 * @param value - The numeric value (e.g., 0.65 for 65%)
 * @param decimals - Number of decimal places (default: 1)
 * @param includeSign - Whether to include + sign for positive values
 * @returns Formatted percentage string (e.g., '65.0%', '+2.5%')
 */
export function fmtPercent(
  value: number | null | undefined,
  decimals: number = 1,
  includeSign: boolean = false
): string {
  if (value == null) return '—'
  if (isNaN(value)) return '—'
  
  const pct = value * 100
  const sign = includeSign && pct > 0 ? '+' : ''
  
  return `${sign}${pct.toFixed(decimals)}%`
}

/**
 * Format date with configurable format
 * @param date - Date string or Date object
 * @param format - 'short' (MM/DD) or 'long' (MMM DD, YYYY)
 * @returns Formatted date string
 */
export function fmtDate(
  date: string | Date | null | undefined,
  format: 'short' | 'long' = 'short'
): string {
  if (!date) return '—'
  
  const d = typeof date === 'string' ? new Date(date) : date
  if (isNaN(d.getTime())) return '—'
  
  if (format === 'short') {
    return new Intl.DateTimeFormat('en-US', {
      month: '2-digit',
      day: '2-digit'
    }).format(d)
  }
  
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  }).format(d)
}

/**
 * Format distance percentage (e.g., for proximity to levels)
 * @param value - The distance as decimal (e.g., 0.025 for 2.5%)
 * @returns Formatted distance with sign (e.g., '+2.5%', '-1.2%')
 */
export function fmtDistance(value: number | null | undefined): string {
  if (value == null) return '—'
  if (isNaN(value)) return '—'
  
  const pct = value * 100
  const sign = pct >= 0 ? '+' : ''
  
  return `${sign}${pct.toFixed(2)}%`
}

/**
 * Format large numbers with K/M/B suffixes
 * @param value - The numeric value
 * @param decimals - Number of decimal places (default: 1)
 * @returns Formatted string (e.g., '1.2K', '5.3M', '2.1B')
 */
export function fmtCompact(
  value: number | null | undefined,
  decimals: number = 1
): string {
  if (value == null) return '—'
  if (isNaN(value)) return '—'
  
  const abs = Math.abs(value)
  const sign = value < 0 ? '-' : ''
  
  if (abs >= 1e9) return `${sign}${(abs / 1e9).toFixed(decimals)}B`
  if (abs >= 1e6) return `${sign}${(abs / 1e6).toFixed(decimals)}M`
  if (abs >= 1e3) return `${sign}${(abs / 1e3).toFixed(decimals)}K`
  
  return `${sign}${abs.toFixed(decimals)}`
}

/**
 * Calculate days ago from a date string
 * @param dateStr - Date string (ISO format)
 * @returns Number of days ago
 */
export function daysAgo(dateStr: string | null | undefined): number {
  if (!dateStr) return 0
  
  const d = new Date(dateStr)
  if (isNaN(d.getTime())) return 0
  
  return Math.floor((Date.now() - d.getTime()) / 86400000)
}

/**
 * Format signal type with descriptive labels
 * Maps technical signal_type codes to human-readable names
 * @param signalType - Signal type code (e.g., 'FIB_PULLBACK', 'VP_POC_W1')
 * @returns Formatted signal name
 */
export function fmtSignalType(signalType: string): string {
  // Playbook signals (specific labels)
  const PLAYBOOK_LABELS: Record<string, string> = {
    'FIB_PULLBACK': 'Fib 78.6% Pullback',
    'LVN_VAL_BOUNCE': 'LVN VAL Bounce',
    'LVN_VAH_REJECTION': 'LVN VAH Rejection',
    'LVN_DOUBLE_DIST': 'LVN Double Dist',
  }
  
  if (PLAYBOOK_LABELS[signalType]) {
    return PLAYBOOK_LABELS[signalType]
  }
  
  // Edge signals (generic formatting: edge_cot_extreme → COT Extreme)
  if (signalType.startsWith('edge_')) {
    return signalType
      .replace('edge_', '')
      .split('_')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ')
  }
  
  // Other signals (generic formatting: VP_POC_W1 → VP POC W1)
  return signalType
    .split('_')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}
