'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { useUser } from '@/lib/useUser'
import { useToast } from '@/components/Toast'

// Users land here from the password-reset email (via /auth/callback, which
// signs them in). They choose a new password, then go to the dashboard.
export default function ResetPasswordPage() {
  const { user, loading: authLoading } = useUser()
  const router = useRouter()
  const { toast } = useToast()
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (password.length < 8) { setError('Use at least 8 characters.'); return }
    if (password !== confirmPassword) { setError('The two passwords do not match.'); return }
    setSaving(true)
    const { error } = await supabase.auth.updateUser({ password })
    setSaving(false)
    if (error) { setError(error.message); return }
    toast('Password updated')
    router.push('/dashboard')
  }

  if (authLoading || !user) return null

  const inputCls = 'w-full border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-3 text-sm bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all'

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <form onSubmit={handleSubmit}
        className="w-full max-w-md bg-white dark:bg-slate-900 p-8 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-xl space-y-5">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">Choose a new password</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-2">For {user.email}</p>
        </div>
        <div>
          <label className="text-sm font-semibold text-slate-700 dark:text-slate-300 block mb-1.5">New password</label>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} className={inputCls} />
        </div>
        <div>
          <label className="text-sm font-semibold text-slate-700 dark:text-slate-300 block mb-1.5">Confirm new password</label>
          <input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required className={inputCls} />
        </div>
        {error && <p className="text-sm text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 rounded-xl p-3">{error}</p>}
        <button type="submit" disabled={saving}
          className="w-full bg-indigo-600 dark:bg-indigo-500 text-white py-3 rounded-xl text-sm font-semibold hover:bg-indigo-700 dark:hover:bg-indigo-600 transition-all disabled:opacity-50">
          {saving ? 'Saving...' : 'Update password'}
        </button>
      </form>
    </div>
  )
}
