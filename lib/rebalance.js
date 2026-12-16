// Pure rebalancing maths, kept free of React so it can be unit-tested.
import { INVESTMENT_TYPES } from './constants'
import { totalsByType } from './format'

// When one slider moves, spread the remainder across the other types in
// proportion to their current targets, so the total stays exactly 100.
export function adjustTargets(targets, changedType, rawValue, types = INVESTMENT_TYPES) {
  const newVal = Math.min(100, Math.max(0, parseInt(rawValue, 10) || 0))
  const remaining = 100 - newVal
  const others = types.filter((t) => t !== changedType)
  const othersTotal = others.reduce((s, t) => s + (targets[t] || 0), 0)

  const next = { ...targets, [changedType]: newVal }
  let assigned = 0
  others.forEach((t, i) => {
    let share
    if (i === others.length - 1) {
      share = Math.max(0, remaining - assigned)
    } else if (othersTotal === 0) {
      share = Math.floor(remaining / others.length) + (i < remaining % others.length ? 1 : 0)
    } else {
      share = Math.floor(((targets[t] || 0) / othersTotal) * remaining)
    }
    next[t] = share
    assigned += share
  })
  return next
}

// Make saved targets safe to use: every type present, integers, summing to 100.
export function sanitizeTargets(raw, defaults, types = INVESTMENT_TYPES) {
  if (!raw || typeof raw !== 'object') return { ...defaults }
  const cleaned = Object.fromEntries(
    types.map((t) => [t, Math.max(0, Math.round(Number(raw[t]) || 0))])
  )
  const total = types.reduce((s, t) => s + cleaned[t], 0)
  return total === 100 ? cleaned : { ...defaults }
}

/**
 * Work out what to buy or sell.
 *
 * mode 'full'          – buy and sell so each type lands on its target, after
 *                        adding `newMoney`. Types within `thresholdPct`
 *                        percentage points of target are left alone (HOLD).
 * mode 'newMoneyOnly'  – never sell. Split `newMoney` across underweight
 *                        types in proportion to how far below target they are.
 */
export function computeRebalance({
  investments,
  targets,
  thresholdPct = 5,
  newMoney = 0,
  mode = 'full',
  types = INVESTMENT_TYPES,
}) {
  const byType = totalsByType(investments)
  const current = types.reduce((s, t) => s + (byType[t] || 0), 0)
  const cash = Math.max(0, Number(newMoney) || 0)
  const total = current + cash

  const rows = types.map((type) => {
    const actual = byType[type] || 0
    const targetPct = targets[type] || 0
    const target = (targetPct / 100) * total
    const actualPct = current > 0 ? (actual / current) * 100 : 0
    return { type, actual, actualPct, targetPct, target, gap: target - actual }
  })

  if (mode === 'newMoneyOnly') {
    const shortfall = rows.reduce((s, r) => s + Math.max(0, r.gap), 0)
    return rows.map((r) => {
      const amount = shortfall > 0 && r.gap > 0 ? (cash * r.gap) / shortfall : 0
      return { ...r, amount, action: amount >= 1 ? 'BUY' : 'HOLD' }
    })
  }

  return rows.map((r) => {
    const driftPts = total > 0 ? Math.abs((r.actual / total) * 100 - r.targetPct) : 0
    const withinBand = driftPts < thresholdPct
    const action = withinBand || Math.abs(r.gap) < 1 ? 'HOLD' : r.gap > 0 ? 'BUY' : 'SELL'
    return { ...r, amount: action === 'HOLD' ? 0 : Math.abs(r.gap), action }
  })
}
