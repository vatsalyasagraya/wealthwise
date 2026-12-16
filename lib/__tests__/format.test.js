import { describe, it, expect } from 'vitest'
import { formatINR, formatINRCompact, parseAmount, sumBy, totalsByType } from '@/lib/format'

describe('formatINR', () => {
  it('uses Indian digit grouping', () => {
    expect(formatINR(1234567)).toBe('₹12,34,567')
  })
  it('rounds to whole rupees by default and handles negatives and junk', () => {
    expect(formatINR(999.6)).toBe('₹1,000')
    expect(formatINR(-2500)).toBe('-₹2,500')
    expect(formatINR(undefined)).toBe('₹0')
  })
})

describe('formatINRCompact', () => {
  it('uses K, lakh and crore', () => {
    expect(formatINRCompact(950)).toBe('₹950')
    expect(formatINRCompact(12500)).toBe('₹12.5K')
    expect(formatINRCompact(340000)).toBe('₹3.4L')
    expect(formatINRCompact(12000000)).toBe('₹1.2Cr')
    expect(formatINRCompact(100000)).toBe('₹1L')
  })
})

describe('parseAmount', () => {
  it('accepts positive numbers, with commas', () => {
    expect(parseAmount('25,000')).toBe(25000)
    expect(parseAmount('12.5')).toBe(12.5)
  })
  it('rejects zero, negatives and text', () => {
    expect(parseAmount('0')).toBeNull()
    expect(parseAmount('-5')).toBeNull()
    expect(parseAmount('abc')).toBeNull()
    expect(parseAmount('')).toBeNull()
  })
})

describe('sums', () => {
  const investments = [
    { type: 'Stocks', amount: 1000 },
    { type: 'Gold', amount: 500 },
    { type: 'Stocks', amount: '250' },
  ]
  it('sums a column, coercing numeric strings', () => {
    expect(sumBy(investments, 'amount')).toBe(1750)
  })
  it('groups totals by type', () => {
    expect(totalsByType(investments)).toEqual({ Stocks: 1250, Gold: 500 })
  })
})
