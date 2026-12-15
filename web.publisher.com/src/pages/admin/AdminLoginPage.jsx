import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import BrandLogo from '../../components/BrandLogo'
import { isAdminSession, loginAdmin } from '../../lib/adminSession'
import { FOCUS_RING } from '../../components/admin/adminUi'

/** Username/password gate for the separate Admin Panel. Default: admin / 123. */
export default function AdminLoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const [username, setUsername] = useState('admin')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  if (isAdminSession()) {
    const dest = location.state?.from?.pathname || '/admin/control-panel'
    return <Navigate to={dest} replace />
  }

  const onSubmit = (e) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    const res = loginAdmin(username, password)
    setBusy(false)
    if (!res.ok) {
      setError(res.error || 'Login failed')
      return
    }
    navigate(location.state?.from?.pathname || '/admin/control-panel', { replace: true })
  }

  return (
    <div className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-[#eeead7] px-4 py-10">
      <div
        className="pointer-events-none absolute inset-0 opacity-80"
        style={{
          background:
            'radial-gradient(ellipse at 15% 10%, rgba(109,8,8,0.12), transparent 42%), radial-gradient(ellipse at 85% 90%, rgba(45,0,0,0.08), transparent 45%)',
        }}
      />

      <div className="relative w-full max-w-[420px]">
        <div className="mb-8 text-center">
          <Link to="/" className="inline-flex flex-col items-center gap-3">
            <BrandLogo className="h-14 w-14" />
            <span className="font-[family-name:var(--font-display)] text-xl font-bold tracking-tight text-[#2D0000]">
              Publisher Suite
            </span>
          </Link>
          <p className="mt-2 text-[11px] font-bold uppercase tracking-[0.16em] text-[#6d0808]">Admin Panel</p>
        </div>

        <form
          onSubmit={onSubmit}
          className="rounded-2xl border border-[#2D0000]/10 bg-white p-6 shadow-[0_18px_50px_rgba(45,0,0,0.08)] sm:p-8"
        >
          <h1 className="font-[family-name:var(--font-display)] text-2xl font-bold tracking-tight text-[#2D0000]">
            Sign in
          </h1>
          <p className="mt-1.5 text-sm text-[#3a2424]">
            Manage users, payments, banks, modules, and system settings.
          </p>

          <label className="mt-6 block">
            <span className="field-label">Username</span>
            <input
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className={`saas-input mt-1.5 w-full ${FOCUS_RING}`}
              required
            />
          </label>

          <label className="mt-3.5 block">
            <span className="field-label">Password</span>
            <input
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={`saas-input mt-1.5 w-full ${FOCUS_RING}`}
              required
            />
          </label>

          {error ? (
            <p className="mt-3 rounded-lg border border-rose-500/25 bg-rose-500/5 px-3 py-2 text-xs font-semibold text-[#6d0808]" role="alert">
              {error}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={busy}
            className={`btn-primary mt-6 w-full py-2.5 text-sm font-bold disabled:opacity-50 ${FOCUS_RING}`}
          >
            {busy ? 'Signing in…' : 'Continue'}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-[#3a2424]">
          Workspace account?{' '}
          <Link to="/sign-in" className={`font-bold text-[#6d0808] underline-offset-2 hover:underline ${FOCUS_RING}`}>
            Sign in here
          </Link>
        </p>
      </div>
    </div>
  )
}
