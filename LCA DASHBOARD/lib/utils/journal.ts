/**
 * journal.ts
 * Utility functions for journal P&L calculations and trade management
 */

export interface PnLResult {
  pnl_points: number
  pnl_percent: number  // R multiple
  pnl_usd: number | null
  outcome: 'win' | 'loss' | 'breakeven'
}

export interface CalculatePnLParams {
  entry_price: number
  exit_price: number
  stop_price: number
  direction: 'LONG' | 'SHORT'
  position_size?: number
  contract_multiplier?: number
}

/**
 * Calculate P&L for a closed trade
 * 
 * @param params - Trade parameters
 * @returns P&L in points, R multiple, and USD (if position_size provided)
 */
export function calculatePnL(params: CalculatePnLParams): PnLResult {
  const { entry_price, exit_price, stop_price, direction, position_size, contract_multiplier = 1 } = params

  // Validate inputs
  if (entry_price === stop_price) {
    throw new Error('Entry price cannot equal stop price (risk = 0)')
  }
  if (!exit_price || exit_price <= 0) {
    throw new Error('Invalid exit price')
  }

  // Calculate risk in points
  const risk_points = Math.abs(entry_price - stop_price)

  // Calculate P&L in points (direction-aware)
  let pnl_points: number
  if (direction === 'LONG') {
    pnl_points = exit_price - entry_price
  } else {
    pnl_points = entry_price - exit_price
  }

  // Calculate R multiple (P&L / Risk)
  const pnl_percent = pnl_points / risk_points

  // Calculate P&L in USD (if position_size provided)
  let pnl_usd: number | null = null
  if (position_size && position_size > 0) {
    pnl_usd = pnl_points * position_size * contract_multiplier
  }

  // Determine outcome
  let outcome: 'win' | 'loss' | 'breakeven'
  if (Math.abs(pnl_points) < 0.0001) {
    outcome = 'breakeven'
  } else if (pnl_points > 0) {
    outcome = 'win'
  } else {
    outcome = 'loss'
  }

  return {
    pnl_points: parseFloat(pnl_points.toFixed(4)),
    pnl_percent: parseFloat(pnl_percent.toFixed(2)),
    pnl_usd: pnl_usd ? parseFloat(pnl_usd.toFixed(2)) : null,
    outcome
  }
}

/**
 * Validate trade data before insert/update
 */
export function validateTradeData(data: any): { valid: boolean; errors: string[] } {
  const errors: string[] = []

  // Required fields for entry
  if (!data.journal_type || !['trader', 'agent'].includes(data.journal_type)) {
    errors.push('Invalid journal_type (must be trader or agent)')
  }
  if (!data.entry_date) {
    errors.push('entry_date is required')
  }
  if (!data.asset_name || typeof data.asset_name !== 'string') {
    errors.push('asset_name is required')
  }
  if (!data.direction || !['LONG', 'SHORT'].includes(data.direction)) {
    errors.push('Invalid direction (must be LONG or SHORT)')
  }
  if (!data.entry_price || data.entry_price <= 0) {
    errors.push('Invalid entry_price')
  }
  if (!data.stop_price || data.stop_price <= 0) {
    errors.push('Invalid stop_price')
  }
  if (data.entry_price === data.stop_price) {
    errors.push('entry_price cannot equal stop_price')
  }

  // Validate exit data if closing trade
  if (data.exit_price) {
    if (data.exit_price <= 0) {
      errors.push('Invalid exit_price')
    }
    if (!data.exit_reason) {
      errors.push('exit_reason required when exit_price provided')
    }
  }

  return {
    valid: errors.length === 0,
    errors
  }
}
