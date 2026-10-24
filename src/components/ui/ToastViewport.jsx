
import { useEffect, useState } from 'react'
import { CheckCircle2, XCircle, Info, X } from 'lucide-react'

const icons = {
  success: CheckCircle2,
  error: XCircle,
  info: Info,
}

const styles = {
  success: 'border-[var(--border)] bg-[var(--surface)] text-[var(--app-text)]',
  error: 'border-[var(--border)] bg-[var(--surface)] text-[var(--app-text)]',
  info: 'border-[var(--border)] bg-[var(--surface)] text-[var(--app-text)]',
}

export default function ToastViewport() {
  const [toasts, setToasts] = useState([])

  useEffect(() => {
    function handleToast(event) {
      const detail = event.detail || {}
      const id = `${Date.now()}-${Math.random()}`

      const toast = {
        id,
        type: ['success', 'error', 'info'].includes(detail.type)
          ? detail.type
          : 'info',
        message: String(detail.message || 'Something happened.'),
        actionLabel: typeof detail.actionLabel === 'string' ? detail.actionLabel : '',
        onAction: typeof detail.onAction === 'function' ? detail.onAction : null,
      }

      setToasts((current) => [...current, toast].slice(-4))

      window.setTimeout(() => {
        setToasts((current) =>
          current.filter((item) => item.id !== id),
        )
      }, 3500)
    }

    window.addEventListener('flowforge:toast', handleToast)

    return () => {
      window.removeEventListener('flowforge:toast', handleToast)
    }
  }, [])

  function dismissToast(id) {
    setToasts((current) =>
      current.filter((item) => item.id !== id),
    )
  }

  return (
    <div
      aria-live="polite"
      aria-atomic="false"
      className="pointer-events-none fixed right-4 top-4 z-[100] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-3"
    >
      {toasts.map((toast) => {
        const Icon = icons[toast.type]

        return (
          <div
            key={toast.id}
            role={toast.type === 'error' ? 'alert' : 'status'}
            className={`pointer-events-auto flex items-start gap-3 rounded-2xl border p-4 shadow-xl ${styles[toast.type]}`}
          >
            <Icon size={20} className="mt-0.5 shrink-0" />

            <p className="min-w-0 flex-1 text-sm font-medium leading-5">
              {toast.message}
            </p>

            {toast.actionLabel && toast.onAction && (
              <button
                type="button"
                onClick={() => {
                  try { toast.onAction() } finally { dismissToast(toast.id) }
                }}
                className="shrink-0 rounded-lg px-2 py-1 text-xs font-bold text-[var(--accent-strong)] transition hover:bg-[var(--accent-soft)]"
              >
                {toast.actionLabel}
              </button>
            )}

            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="rounded-lg p-1 opacity-60 transition hover:bg-black/5 hover:opacity-100"
            >
              <X size={16} />
            </button>
          </div>
        )
      })}
    </div>
  )
}
