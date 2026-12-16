// Money formatting helpers for Indian rupees.

const toNumber = (value) => {
  const n = Number(value)
  return Number.isFinite(n) ? n : 0
}

// ₹1,23,456 (Indian digit grouping). Rounds to whole rupees by default.
export function formatINR(value, { decimals = 0 } = {}) {
  const n = toNumber(value)
  const sign = n < 0 ? '-' : ''
  const abs = Math.abs(n).toLocaleString('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })
  return `${sign}₹${abs}`
}

// Compact form for charts and tight spaces: ₹950, ₹12.5K, ₹3.4L, ₹1.2Cr.
export function formatINRCompact(value) {
  const n = toNumber(value)
  const sign = n < 0 ? '-' : ''
  const abs = Math.abs(n)
  const trim = (x) => x.toFixed(1).replace(/\.0$/, '')
  if (abs >= 1e7) return `${sign}₹${trim(abs / 1e7)}Cr`
  if (abs >= 1e5) return `${sign}₹${trim(abs / 1e5)}L`
  if (abs >= 1e3) return `${sign}₹${trim(abs / 1e3)}K`
  return `${sign}₹${Math.round(abs)}`
}

export const sumBy = (items, key) => items.reduce((s, i) => s + toNumber(i[key]), 0)

// { Stocks: 1200, Gold: 300, ... } from a list of investments.
export function totalsByType(investments) {
  return investments.reduce((acc, i) => {
    acc[i.type] = (acc[i.type] || 0) + toNumber(i.amount)
    return acc
  }, {})
}

// Parse a positive amount typed by the user; returns null when invalid.
export function parseAmount(raw) {
  const n = Number(String(raw).replace(/,/g, '').trim())
  return Number.isFinite(n) && n > 0 ? n : null
}
