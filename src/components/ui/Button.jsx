
import { LoaderCircle } from 'lucide-react'

const variants = {
  primary: 'bg-[var(--accent-strong)] text-white shadow-[0_6px_16px_var(--accent-glow)] hover:brightness-105 hover:shadow-[0_9px_22px_var(--accent-glow)]',
  secondary: 'border border-[var(--border)] bg-[var(--surface)] text-[var(--app-text)] hover:bg-[var(--surface-muted)]',
  ghost: 'text-[var(--text-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--app-text)]',
  danger: 'bg-[#d94d68] text-white hover:bg-[#c53b57]',
}

const sizes = {
  sm: 'min-h-8 px-3 text-xs',
  md: 'min-h-10 px-4 text-xs',
  lg: 'min-h-11 px-5 text-sm',
}

export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  type = 'button',
  className = '',
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-50 ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {loading && <LoaderCircle size={15} className="animate-spin" />}
      {children}
    </button>
  )
}
