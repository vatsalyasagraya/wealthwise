'use client'

import { useState, useEffect } from 'react'
import { useUser } from '@/lib/useUser'
import { useInvestments, useUserSettings } from '@/lib/data'
import { INVESTMENT_TYPES, colorFor } from '@/lib/constants'
import { formatINR } from '@/lib/format'
import { adjustTargets, computeRebalance } from '@/lib/rebalance'
import { useToast } from '@/components/Toast'
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, ResponsiveContainer } from 'recharts'
import { SkeletonCard } from '@/components/Skeleton'
import { ScaleIcon, ArrowUpIcon, ArrowDownIcon } from '@/components/Icons'

export default function RebalancerPage() {
  const { user, loading: authLoading } = useUser()
  const { investments, loading } = useInvestments(user?.id)
  const { settings, loading: settingsLoading, save } = useUserSettings(user?.id)
  const { toast } = useToast()

  const [targets, setTargets] = useState(settings.rebalance_targets)
  const [threshold, setThreshold] = useState(settings.rebalance_threshold_pct)
  const [mode, setMode] = useState('full')
  const [newMoney, setNewMoney] = useState('')
  const [savingTargets, setSavingTargets] = useState(false)

  // Once saved settings arrive, show them.
  useEffect(() => {
    if (settingsLoading) return
    setTargets(settings.rebalance_targets)
    setThreshold(settings.rebalance_threshold_pct)
  }, [settingsLoading, settings.rebalance_targets, settings.rebalance_threshold_pct])

  const dirty =
    JSON.stringify(targets) !== JSON.stringify(settings.rebalance_targets) ||
    Number(threshold) !== Number(settings.rebalance_threshold_pct)

  const handleSave = async () => {
    setSavingTargets(true)
    const { error } = await save({ rebalance_targets: targets, rebalance_threshold_pct: Number(threshold) })
    setSavingTargets(false)
    toast(error ? `Couldn't save targets: ${error}` : 'Targets saved', error ? 'error' : 'success')
  }

  const suggestions = computeRebalance({
    investments, targets, thresholdPct: Number(threshold) || 0, newMoney: Number(newMoney) || 0, mode,
  })
  const actual = Object.fromEntries(suggestions.map((s) => [s.type, s.actualPct]))

  const radarData = suggestions.map((s) => ({
    type: s.type, target: s.targetPct, actual: parseFloat(s.actualPct.toFixed(1)),
  }))

  if (authLoading) return (
    <div className="max-w-4xl mx-auto px-6 py-8 space-y-4"><SkeletonCard /><SkeletonCard /></div>
  )
  if (!user) return null

  return (
    <div className="max-w-4xl mx-auto px-6 py-8 space-y-6 fade-in">

      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Rebalancer</h2>
        <p className="text-slate-400 dark:text-slate-500 text-sm mt-1">Set target allocations and get buy/sell recommendations</p>
      </div>

      {loading ? (
        <div className="space-y-4"><SkeletonCard /><SkeletonCard /></div>
      ) : investments.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-lg p-12 text-center">
          <ScaleIcon className="w-10 h-10 text-slate-300 dark:text-slate-700 mx-auto mb-3" />
          <p className="text-slate-700 dark:text-slate-300 font-semibold">No investments to rebalance</p>
          <p className="text-slate-400 dark:text-slate-500 text-sm mt-1">Add some investments first to use the rebalancer.</p>
        </div>
      ) : (
        <div className="grid lg:grid-cols-2 gap-6">

          {/* ── Strategy controls ── */}
          <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-lg p-6 grid sm:grid-cols-3 gap-5">
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white mb-2">Strategy</p>
              <div className="inline-flex rounded-lg bg-slate-100 dark:bg-slate-800 p-1 text-xs font-medium">
                {[['full', 'Buy & sell'], ['newMoneyOnly', 'New money only']].map(([id, label]) => (
                  <button key={id} onClick={() => setMode(id)} aria-pressed={mode === id}
                    className={`px-3 py-1.5 rounded-md transition-colors ${mode === id ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-sm' : 'text-slate-500 dark:text-slate-400'}`}>
                    {label}
                  </button>
                ))}
              </div>
              <p className="text-xs text-slate-400 dark:text-slate-500 mt-2">
                {mode === 'full' ? 'Sell overweight assets and buy underweight ones.' : 'Never sell — just direct fresh money to underweight assets (no tax hit).'}
              </p>
            </div>
            <div>
              <label htmlFor="new-money" className="text-sm font-semibold text-slate-900 dark:text-white block mb-2">
                Money to invest ({'\u20B9'})
              </label>
              <input id="new-money" type="number" min="0" placeholder="e.g. 10000" value={newMoney}
                onChange={(e) => setNewMoney(e.target.value)}
                className="w-full border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-900 dark:text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
              <p className="text-xs text-slate-400 dark:text-slate-500 mt-2">Optional: this month's SIP or a bonus.</p>
            </div>
            <div>
              <label htmlFor="threshold" className="text-sm font-semibold text-slate-900 dark:text-white block mb-2">
                Drift tolerance: {threshold}%
              </label>
              <input id="threshold" type="range" min="0" max="20" step="1" value={threshold}
                onChange={(e) => setThreshold(Number(e.target.value))}
                disabled={mode === 'newMoneyOnly'}
                className="w-full h-1.5 cursor-pointer disabled:opacity-40" />
              <p className="text-xs text-slate-400 dark:text-slate-500 mt-2">Ignore assets within this many points of target, to avoid tiny trades.</p>
            </div>
          </div>

          {/* ── Target Allocation Sliders ── */}
          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-lg p-6">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-1">Target Allocation</h3>
            <div className="flex justify-between items-start gap-3 mb-5">
              <p className="text-xs text-slate-400 dark:text-slate-500">Adjust sliders — total always equals 100%</p>
              <button onClick={handleSave} disabled={!dirty || savingTargets}
                className="flex-shrink-0 text-xs font-semibold px-3 py-1.5 rounded-lg bg-indigo-600 dark:bg-indigo-500 text-white hover:bg-indigo-700 dark:hover:bg-indigo-600 transition-all disabled:opacity-40 disabled:cursor-not-allowed">
                {savingTargets ? 'Saving...' : dirty ? 'Save targets' : 'Saved'}
              </button>
            </div>

            <div className="space-y-5">
              {INVESTMENT_TYPES.map((type) => (
                <div key={type}>
                  <div className="flex justify-between items-center mb-1.5">
                    <div className="flex items-center gap-2">
                      <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: colorFor(type) }} />
                      <label className="text-sm font-medium text-slate-700 dark:text-slate-300">{type}</label>
                    </div>
                    <span className="text-sm font-bold text-slate-900 dark:text-white">{targets[type]}%</span>
                  </div>
                  <input type="range" min="0" max="100" value={targets[type]}
                    onChange={(e) => setTargets((t) => adjustTargets(t, type, e.target.value))}
                    className="w-full h-1.5 cursor-pointer"
                  />
                  <div className="flex justify-between text-xs text-slate-400 dark:text-slate-500 mt-1">
                    <span>Actual: {actual[type].toFixed(1)}%</span>
                    <span>Target: {targets[type]}%</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* ── Radar Chart ── */}
          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-lg p-6">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-4">Target vs. Actual</h3>
            <ResponsiveContainer width="100%" height={260}>
              <RadarChart data={radarData}>
                <PolarGrid stroke="#e2e8f0" strokeOpacity={0.2} />
                <PolarAngleAxis dataKey="type" tick={{ fontSize: 12, fill: '#64748b' }} />
                <Radar name="Target" dataKey="target" stroke="#6366f1" fill="#6366f1" fillOpacity={0.15} strokeWidth={2} />
                <Radar name="Actual" dataKey="actual" stroke="#94a3b8" fill="#94a3b8" fillOpacity={0.1} strokeWidth={1.5} strokeDasharray="4 3" />
              </RadarChart>
            </ResponsiveContainer>
            <div className="flex justify-center gap-6 mt-2">
              <div className="flex items-center gap-1.5">
                <div className="w-3 h-0.5 bg-indigo-500 rounded" />
                <span className="text-xs text-slate-500 dark:text-slate-400">Target</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-3 h-0.5 bg-slate-400 rounded" style={{ borderTop: '2px dashed #94a3b8' }} />
                <span className="text-xs text-slate-500 dark:text-slate-400">Actual</span>
              </div>
            </div>
          </div>

          {/* ── Recommendations Table ── */}
          <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Recommendations</h3>
            </div>

            {/* Table header */}
            <div className="hidden sm:grid sm:grid-cols-6 gap-4 px-6 py-2.5 bg-slate-50 dark:bg-slate-800/50 text-xs font-medium text-slate-400 dark:text-slate-500 uppercase tracking-wider">
              <div className="col-span-1">Type</div>
              <div className="col-span-1 text-right">Current</div>
              <div className="col-span-1 text-right">Target</div>
              <div className="col-span-1 text-right">Difference</div>
              <div className="col-span-1 text-center">Action</div>
              <div className="col-span-1 text-right">Amount</div>
            </div>

            <div className="divide-y divide-slate-50 dark:divide-slate-800">
              {suggestions.map((s) => (
                <div key={s.type} className="grid grid-cols-2 sm:grid-cols-6 gap-2 sm:gap-4 items-center px-6 py-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                  {/* Type */}
                  <div className="sm:col-span-1 flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full" style={{ background: colorFor(s.type) }} />
                    <span className="text-sm font-medium text-slate-800 dark:text-slate-200">{s.type}</span>
                  </div>

                  {/* Current */}
                  <div className="sm:col-span-1 text-right">
                    <span className="text-sm text-slate-600 dark:text-slate-400">{formatINR(s.actual)}</span>
                  </div>

                  {/* Target */}
                  <div className="sm:col-span-1 text-right">
                    <span className="text-sm text-slate-600 dark:text-slate-400">{formatINR(s.target)}</span>
                  </div>

                  {/* Diff */}
                  <div className="sm:col-span-1 text-right">
                    <span className={`text-sm font-medium ${s.gap > 0 ? 'text-emerald-600 dark:text-emerald-400' : s.gap < 0 ? 'text-red-500 dark:text-red-400' : 'text-slate-400 dark:text-slate-500'}`}>
                      {s.gap > 0 ? '+' : s.gap < 0 ? '-' : ''}{formatINR(Math.abs(s.gap))}
                    </span>
                  </div>

                  {/* Action badge */}
                  <div className="sm:col-span-1 flex justify-center">
                    {s.action === 'BUY' && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400">
                        <ArrowUpIcon className="w-3 h-3" /> BUY
                      </span>
                    )}
                    {s.action === 'SELL' && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400">
                        <ArrowDownIcon className="w-3 h-3" /> SELL
                      </span>
                    )}
                    {s.action === 'HOLD' && (
                      <span className="text-xs font-semibold px-2.5 py-1 rounded bg-slate-50 dark:bg-slate-800 text-slate-400 dark:text-slate-500">
                        HOLD
                      </span>
                    )}
                  </div>

                  {/* Amount */}
                  <div className="sm:col-span-1 text-right">
                    <span className={`text-sm font-semibold ${s.action === 'BUY' ? 'text-emerald-700 dark:text-emerald-500' : s.action === 'SELL' ? 'text-red-600 dark:text-red-500' : 'text-slate-400 dark:text-slate-500'}`}>
                      {s.action === 'HOLD' ? '—' : formatINR(s.amount)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <p className="lg:col-span-2 text-xs text-slate-400 dark:text-slate-500 leading-relaxed">
            These suggestions are simple arithmetic on the values you entered, not investment advice.
            Selling can trigger capital gains tax (STCG/LTCG) and exit loads — check before you act.
          </p>
        </div>
      )}
    </div>
  )
}
