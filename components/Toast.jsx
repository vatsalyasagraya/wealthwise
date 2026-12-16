'use client'

import { createContext, useCallback, useContext, useRef, useState } from 'react'
import { CheckIcon, AlertCircleIcon, XIcon } from '@/components/Icons'

const ToastContext = createContext({ toast: () => {} })

// Usage: const { toast } = useToast(); toast('Saved'); toast(error, 'error')
export function useToast() {
  return useContext(ToastContext)
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const nextId = useRef(0)

  const dismiss = useCallback((id) => setToasts((t) => t.filter((x) => x.id !== id)), [])

  const toast = useCallback((message, kind = 'success') => {
    const id = ++nextId.current
    setToasts((t) => [...t, { id, message, kind }])
    setTimeout(() => dismiss(id), kind === 'error' ? 6000 : 3000)
  }, [dismiss])

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div className="fixed bottom-4 right-4 z-[60] flex flex-col gap-2 w-[calc(100%-2rem)] max-w-sm" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} role={t.kind === 'error' ? 'alert' : 'status'}
            className={`fade-in flex items-start gap-2.5 rounded-lg border px-4 py-3 text-sm shadow-lg ${
              t.kind === 'error'
                ? 'bg-red-50 dark:bg-red-950 border-red-200 dark:border-red-900 text-red-700 dark:text-red-300'
                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200'
            }`}>
            {t.kind === 'error'
              ? <AlertCircleIcon className="w-4 h-4 mt-0.5 flex-shrink-0" />
              : <CheckIcon className="w-4 h-4 mt-0.5 flex-shrink-0 text-emerald-500" />}
            <span className="flex-1">{t.message}</span>
            <button onClick={() => dismiss(t.id)} aria-label="Dismiss" className="opacity-60 hover:opacity-100">
              <XIcon className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}
