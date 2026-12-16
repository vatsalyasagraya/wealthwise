'use client'

// Data hooks: one place for every Supabase read and write.
// Each mutation returns { error } so pages can show a toast, and every
// write also filters by user_id as a second line of defence behind RLS.

import { useState, useEffect, useCallback } from 'react'
import { supabase } from '@/lib/supabase'
import { DEFAULT_TARGETS, DEFAULT_THRESHOLD_PCT } from '@/lib/constants'
import { sanitizeTargets } from '@/lib/rebalance'

function useTable(table, userId, { orderBy = 'created_at', ascending = false, limit } = {}) {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const refresh = useCallback(async () => {
    if (!userId) return
    setLoading(true)
    let query = supabase.from(table).select('*').eq('user_id', userId).order(orderBy, { ascending })
    if (limit) query = query.limit(limit)
    const { data, error: err } = await query
    setError(err?.message ?? null)
    setRows(data || [])
    setLoading(false)
  }, [table, userId, orderBy, ascending, limit])

  useEffect(() => { refresh() }, [refresh])

  const run = useCallback(async (promise) => {
    const { error: err } = await promise
    if (!err) await refresh()
    return { error: err?.message ?? null }
  }, [refresh])

  const add = useCallback(
    (values) => run(supabase.from(table).insert({ ...values, user_id: userId })),
    [run, table, userId]
  )
  const update = useCallback(
    (id, values) => run(supabase.from(table).update(values).eq('id', id).eq('user_id', userId)),
    [run, table, userId]
  )
  const remove = useCallback(
    (id) => run(supabase.from(table).delete().eq('id', id).eq('user_id', userId)),
    [run, table, userId]
  )

  return { rows, loading, error, refresh, add, update, remove }
}

export function useInvestments(userId, options) {
  const { rows, ...rest } = useTable('investments', userId, options)
  return { investments: rows, ...rest }
}

export function useGoals(userId, options) {
  const { rows, ...rest } = useTable('goals', userId, options)
  return { goals: rows, ...rest }
}

// Per-user preferences (rebalancer targets and drift threshold).
export function useUserSettings(userId) {
  const [settings, setSettings] = useState({
    rebalance_targets: DEFAULT_TARGETS,
    rebalance_threshold_pct: DEFAULT_THRESHOLD_PCT,
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!userId) return
    let cancelled = false
    supabase.from('user_settings').select('*').eq('user_id', userId).maybeSingle()
      .then(({ data }) => {
        if (cancelled) return
        if (data) {
          setSettings({
            ...data,
            rebalance_targets: sanitizeTargets(data.rebalance_targets, DEFAULT_TARGETS),
            rebalance_threshold_pct: Number(data.rebalance_threshold_pct ?? DEFAULT_THRESHOLD_PCT),
          })
        }
        setLoading(false)
      })
    return () => { cancelled = true }
  }, [userId])

  const save = useCallback(async (values) => {
    const { error } = await supabase.from('user_settings').upsert(
      { user_id: userId, ...values, updated_at: new Date().toISOString() },
      { onConflict: 'user_id' }
    )
    if (!error) setSettings((s) => ({ ...s, ...values }))
    return { error: error?.message ?? null }
  }, [userId])

  return { settings, loading, save }
}
