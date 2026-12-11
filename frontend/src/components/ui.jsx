import { AlertTriangle, Loader2, RefreshCw } from 'lucide-react'

export function Logo({ className = '' }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <svg width="34" height="34" viewBox="0 0 32 32" aria-hidden>
        <rect width="32" height="32" rx="9" fill="#166534" />
        <path d="M9 21c0-7 5-11 14-11 0 8-4 13-11 13-1.2 0-2-.4-3-2z" fill="#10B981" />
        <path d="M9 23c3-5 6-8 10-10" stroke="#DCFCE7" strokeWidth="1.8" strokeLinecap="round" fill="none" />
      </svg>
      <span className="font-display text-xl font-extrabold tracking-tight text-forest">FoodResQ</span>
    </span>
  )
}

export function Loading({ label = 'Loading…' }) {
  return (
    <div className="flex items-center justify-center gap-2 py-24 text-sm text-slate-500" role="status">
      <Loader2 className="h-4 w-4 animate-spin text-emerald" /> {label}
    </div>
  )
}

export function ErrorBox({ message, onRetry }) {
  return (
    <div className="mx-auto my-16 max-w-lg rounded-2xl border border-red-200 bg-red-50 p-6 text-center" role="alert">
      <AlertTriangle className="mx-auto mb-2 h-6 w-6 text-red-600" />
      <p className="text-sm text-red-800">{message}</p>
      {onRetry && (
        <button onClick={onRetry} className="btn btn-ghost mt-4"><RefreshCw className="h-4 w-4" /> Try again</button>
      )}
    </div>
  )
}

export function PageHeader({ title, children }) {
  return (
    <header className="border-b border-slate-200/70 bg-mist">
      <div className="mx-auto max-w-7xl px-5 py-10 sm:py-12">
        <h1 className="text-3xl font-extrabold text-forest sm:text-4xl">{title}</h1>
        {children && <p className="mt-2 max-w-2xl text-slate-600">{children}</p>}
      </div>
    </header>
  )
}

export function Kpi({ icon: Icon, label, value, hint }) {
  return (
    <div className="panel p-5">
      <div className="flex items-center gap-2 text-sm font-medium text-slate-500">
        <span className="grid h-8 w-8 place-items-center rounded-lg bg-mint text-forest"><Icon className="h-4 w-4" /></span>
        {label}
      </div>
      <div className="mt-3 font-display text-3xl font-extrabold text-ink">{value}</div>
      {hint && <div className="mt-1 text-xs text-slate-500">{hint}</div>}
    </div>
  )
}

export const GREENS = ['#166534', '#10B981', '#4ade80', '#86efac', '#bbf7d0']
export const fmt = (n, d = 1) => Number(n).toLocaleString(undefined, { maximumFractionDigits: d, minimumFractionDigits: d })
export const tipStyle = { borderRadius: 12, border: '1px solid #e2e8f0', boxShadow: '0 8px 24px -12px rgba(22,101,52,.3)', fontSize: 13 }
