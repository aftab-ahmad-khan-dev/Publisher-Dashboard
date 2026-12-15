import { SignIn, useAuth, useUser } from '@clerk/clerk-react'
import { Link, Navigate } from 'react-router-dom'
import BrandLogo from '../../components/BrandLogo'
import { isPlatformAdmin } from '../../lib/admin'
import { clerkAppearance } from '../../lib/clerkAppearance'

const BYPASS_AUTH = import.meta.env.DEV && import.meta.env.VITE_DEV_BYPASS_AUTH === 'true'

/** Dedicated Clerk sign-in for Platform Admin routes. */
export default function AdminSignInPage() {
  const { isLoaded, isSignedIn } = useAuth()
  const { user } = useUser()

  if (BYPASS_AUTH) {
    return <Navigate to="/admin/control-panel" replace />
  }

  if (isLoaded && isSignedIn) {
    const email = user?.primaryEmailAddress?.emailAddress || ''
    if (isPlatformAdmin(email)) {
      return <Navigate to="/admin/control-panel" replace />
    }
    return (
      <div className="relative flex min-h-[calc(100dvh-4rem)] items-center justify-center px-6 py-14">
        <div className="w-full max-w-md rounded-2xl border border-[#757D6F]/25 bg-[#eeead7] p-8 text-center shadow-xl">
          <BrandLogo className="mx-auto mb-4 h-12 w-12" />
          <h1 className="font-[family-name:var(--font-display)] text-xl font-bold text-[#2D0000]">
            Wrong account
          </h1>
          <p className="mt-2 text-sm text-[#3a2424]">
            You are signed in as <strong>{email || 'this account'}</strong>, which is not the
            platform admin. Sign out and use the admin login.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            <Link to="/overview" className="btn-secondary px-4 py-2 text-sm">
              Go to workspace
            </Link>
            <Link to="/sign-in" className="btn-primary px-4 py-2 text-sm">
              Switch account
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="relative flex min-h-[calc(100dvh-4rem)] overflow-hidden bg-[var(--bg-app)]">
      <div className="relative hidden w-[52%] flex-col justify-between border-r border-white/[0.06] p-14 xl:flex">
        <Link to="/" className="flex items-center gap-2.5">
          <BrandLogo className="h-10 w-10" />
          <span className="text-lg font-semibold tracking-tight text-white">Publisher Suite</span>
        </Link>

        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#eeead7]/70">
            Platform Admin
          </p>
          <h2 className="mt-3 max-w-lg text-[2.5rem] font-semibold leading-[1.12] tracking-tight text-white">
            Admin sign in
          </h2>
          <p className="mt-5 max-w-md text-sm leading-relaxed text-[#eeead7]/80">
            Payments, users, bank details, and audit logs. Only the platform owner account can
            continue.
          </p>
        </div>

        <p className="text-xs text-zinc-600">© 2026 Publisher Suite</p>
      </div>

      <div className="relative flex w-full flex-col justify-center px-6 py-14 lg:w-[48%] lg:px-14">
        <div className="mx-auto w-full max-w-[420px]">
          <div className="mb-8 lg:hidden">
            <BrandLogo className="mb-5 h-11 w-11" />
            <h1 className="text-2xl font-semibold tracking-tight text-white">Admin sign in</h1>
            <p className="mt-1 text-sm text-[#eeead7]/80">Platform owner only</p>
          </div>

          <div className="login-card p-6 sm:p-8">
            <SignIn
              routing="path"
              path="/admin/sign-in"
              signUpUrl="/sign-in"
              forceRedirectUrl="/admin/control-panel"
              fallbackRedirectUrl="/admin/control-panel"
              appearance={clerkAppearance}
            />
          </div>

          <p className="mt-6 text-center text-xs text-zinc-600">
            Not admin?{' '}
            <Link to="/sign-in" className="font-medium text-zinc-300 hover:text-white">
              Workspace sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
