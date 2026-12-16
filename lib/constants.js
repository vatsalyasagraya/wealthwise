// Shared constants used across pages. Change an asset type or colour here once.

export const INVESTMENT_TYPES = ['Stocks', 'Mutual Funds', 'ETF', 'Gold']

export const TYPE_COLORS = {
  Stocks: '#6366f1',
  'Mutual Funds': '#a855f7',
  ETF: '#22c55e',
  Gold: '#eab308',
}

export const FALLBACK_COLOR = '#94a3b8'

export const TYPE_BADGE = {
  Stocks: 'bg-indigo-50 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-400',
  'Mutual Funds': 'bg-purple-50 dark:bg-purple-500/10 text-purple-700 dark:text-purple-400',
  ETF: 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
  Gold: 'bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-400',
}

export const colorFor = (type) => TYPE_COLORS[type] || FALLBACK_COLOR

// Default rebalancer settings for a user who has saved none.
export const DEFAULT_TARGETS = { Stocks: 25, 'Mutual Funds': 25, ETF: 25, Gold: 25 }
export const DEFAULT_THRESHOLD_PCT = 5

// Routes that need a signed-in user (checked in middleware.js).
export const PROTECTED_ROUTES = ['/dashboard', '/portfolio', '/goals', '/rebalancer', '/reset-password']
