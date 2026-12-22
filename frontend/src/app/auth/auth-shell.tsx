import Link from 'next/link'
import { TrendingUp } from 'lucide-react'
import { signInWithGoogle } from './actions'

export function AuthShell({ title, intro, error, message, children, footer }: {
  title: string
  intro?: React.ReactNode
  error?: string
  message?: string
  children: React.ReactNode
  footer?: React.ReactNode
}) {
  return (
    <div className="min-h-screen bg-mesh-light flex flex-col items-center justify-center px-4 py-10">
      <Link href="/" className="mb-8 flex items-center gap-2 rounded-lg focus-visible:outline-2 focus-visible:outline-indigo-600">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600"><TrendingUp className="h-5 w-5 text-white" /></span>
        <span className="font-display text-xl font-bold tracking-tight text-slate-900">StockScout</span>
      </Link>
      <main className="w-full max-w-sm rounded-3xl bg-white p-7 shadow-[0_8px_30px_rgb(15,23,42,0.06)] ring-1 ring-slate-200/70">
        <h1 className="font-display text-2xl font-bold text-slate-900">{title}</h1>
        {intro && <p className="mt-1.5 text-sm text-slate-500">{intro}</p>}
        {message && <p role="status" className="mt-4 rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{message}</p>}
        {error && <p role="alert" className="mt-4 rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}
        <div className="mt-5">{children}</div>
      </main>
      {footer && <div className="mt-6 text-center text-sm text-slate-500">{footer}</div>}
    </div>
  )
}

/** Shown once Google sign-in is switched on in Supabase (NEXT_PUBLIC_GOOGLE_SIGNIN=1); until then the pages are email-only. */
export function GoogleButton() {
  if (process.env.NEXT_PUBLIC_GOOGLE_SIGNIN !== '1') return null
  return (
    <>
      <form action={signInWithGoogle}>
        <button type="submit" className="flex h-11 w-full items-center justify-center gap-2.5 rounded-xl border border-slate-200 bg-white font-semibold text-slate-800 transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600">
          <svg viewBox="0 0 48 48" className="h-5 w-5" aria-hidden="true">
            <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
            <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
            <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
            <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
          </svg>
          Continue with Google
        </button>
      </form>
      <div className="my-4 flex items-center gap-3 text-xs text-slate-400"><span className="h-px flex-1 bg-slate-200" />or with email<span className="h-px flex-1 bg-slate-200" /></div>
    </>
  )
}

export function Field({ label, ...props }: { label: string } & React.ComponentProps<'input'>) {
  return (
    <div className="grid gap-1.5">
      <label htmlFor={props.id} className="text-sm font-medium text-slate-700">{label}</label>
      <input {...props} className="h-11 rounded-xl border border-slate-200 bg-white px-3 text-base text-slate-900 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-200" />
    </div>
  )
}

export function Submit({ children }: { children: React.ReactNode }) {
  return (
    <button type="submit" className="h-11 w-full rounded-xl bg-indigo-600 font-semibold text-white transition hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600">
      {children}
    </button>
  )
}
