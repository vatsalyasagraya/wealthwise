import { describe, it, expect } from 'vitest'
import { adjustTargets, computeRebalance, sanitizeTargets } from '@/lib/rebalance'
import { DEFAULT_TARGETS } from '@/lib/constants'

const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0)
const byType = (rows) => Object.fromEntries(rows.map((r) => [r.type, r]))

describe('adjustTargets', () => {
  it('keeps the total at 100 and spreads the rest proportionally', () => {
    const next = adjustTargets(DEFAULT_TARGETS, 'Stocks', 40)
    expect(next.Stocks).toBe(40)
    expect(sum(next)).toBe(100)
    expect(next['Mutual Funds']).toBe(20)
  })
  it('splits evenly when the other targets are all zero', () => {
    const next = adjustTargets({ Stocks: 100, 'Mutual Funds': 0, ETF: 0, Gold: 0 }, 'Stocks', 10)
    expect(sum(next)).toBe(100)
    expect(next).toEqual({ Stocks: 10, 'Mutual Funds': 30, ETF: 30, Gold: 30 })
  })
  it('clamps out-of-range input', () => {
    expect(adjustTargets(DEFAULT_TARGETS, 'Gold', 150).Gold).toBe(100)
    expect(adjustTargets(DEFAULT_TARGETS, 'Gold', -5).Gold).toBe(0)
  })
})

describe('sanitizeTargets', () => {
  it('falls back to defaults for missing or invalid data', () => {
    expect(sanitizeTargets(null, DEFAULT_TARGETS)).toEqual(DEFAULT_TARGETS)
    expect(sanitizeTargets({ Stocks: 90 }, DEFAULT_TARGETS)).toEqual(DEFAULT_TARGETS)
  })
  it('keeps valid targets', () => {
    const t = { Stocks: 50, 'Mutual Funds': 30, ETF: 10, Gold: 10 }
    expect(sanitizeTargets(t, DEFAULT_TARGETS)).toEqual(t)
  })
})

describe('computeRebalance', () => {
  const investments = [
    { type: 'Stocks', amount: 70000 },
    { type: 'Mutual Funds', amount: 10000 },
    { type: 'ETF', amount: 10000 },
    { type: 'Gold', amount: 10000 },
  ]

  it('full mode sells overweight and buys underweight, netting to zero', () => {
    const rows = byType(computeRebalance({ investments, targets: DEFAULT_TARGETS, thresholdPct: 5 }))
    expect(rows.Stocks.action).toBe('SELL')
    expect(rows.Stocks.amount).toBe(45000)
    expect(rows.Gold.action).toBe('BUY')
    expect(rows.Gold.amount).toBe(15000)
    const net = Object.values(rows).reduce((s, r) => s + r.gap, 0)
    expect(net).toBeCloseTo(0)
  })

  it('holds assets that are within the drift tolerance', () => {
    const near = [
      { type: 'Stocks', amount: 27000 },
      { type: 'Mutual Funds', amount: 24000 },
      { type: 'ETF', amount: 25000 },
      { type: 'Gold', amount: 24000 },
    ]
    const rows = computeRebalance({ investments: near, targets: DEFAULT_TARGETS, thresholdPct: 5 })
    expect(rows.every((r) => r.action === 'HOLD')).toBe(true)
  })

  it('new-money-only mode never sells and spends exactly the new money', () => {
    const rows = computeRebalance({ investments, targets: DEFAULT_TARGETS, newMoney: 30000, mode: 'newMoneyOnly' })
    expect(rows.some((r) => r.action === 'SELL')).toBe(false)
    expect(rows.reduce((s, r) => s + r.amount, 0)).toBeCloseTo(30000)
    expect(byType(rows).Stocks.action).toBe('HOLD')
    expect(byType(rows).Gold.amount).toBeCloseTo(10000)
  })

  it('copes with an empty portfolio', () => {
    const rows = computeRebalance({ investments: [], targets: DEFAULT_TARGETS })
    expect(rows.every((r) => r.action === 'HOLD' && r.actualPct === 0)).toBe(true)
  })
})
