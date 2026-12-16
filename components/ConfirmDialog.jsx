'use client'

import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'

const ConfirmContext = createContext(async () => true)

// Usage:
//   const confirm = useConfirm()
//   if (await confirm({ title: 'Delete goal?', message: '…', confirmLabel: 'Delete' })) { … }
export function useConfirm() {
  return useContext(ConfirmContext)
}

export function ConfirmProvider({ children }) {
  const [request, setRequest] = useState(null)
  const resolver = useRef(null)
  const cancelRef = useRef(null)

  const confirm = useCallback((options) => new Promise((resolve) => {
    resolver.current = resolve
    setRequest(options)
  }), [])

  const close = useCallback((result) => {
    resolver.current?.(result)
    resolver.current = null
    setRequest(null)
  }, [])

  useEffect(() => {
    if (!request) return
    cancelRef.current?.focus()
    const onKey = (e) => { if (e.key === 'Escape') close(false) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [request, close])

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      {request && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/50" onClick={() => close(false)} />
          <div role="alertdialog" aria-modal="true" aria-labelledby="confirm-title"
            className="fade-in relative w-full max-w-sm rounded-xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-6 shadow-xl">
            <h3 id="confirm-title" className="text-base font-semibold text-slate-900 dark:text-white">
              {request.title || 'Are you sure?'}
            </h3>
            {request.message && (
              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{request.message}</p>
            )}
            <div className="mt-6 flex justify-end gap-2">
              <button ref={cancelRef} onClick={() => close(false)}
                className="px-4 py-2 rounded-lg text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
                Cancel
              </button>
              <button onClick={() => close(true)}
                className={`px-4 py-2 rounded-lg text-sm font-semibold text-white transition-colors ${
                  request.danger === false ? 'bg-indigo-600 hover:bg-indigo-700' : 'bg-red-600 hover:bg-red-700'
                }`}>
                {request.confirmLabel || 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}
    </ConfirmContext.Provider>
  )
}
