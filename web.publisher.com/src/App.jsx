import { BrowserRouter, Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { ClerkProvider } from '@clerk/clerk-react'
import { AuthProvider } from './contexts/AuthContext'
import { AppDataProvider } from './contexts/AppDataContext'
import ProtectedRoute from './routes/ProtectedRoute'
import AdminRoute from './routes/AdminRoute'
import AdminModulesPage from './pages/admin/AdminModulesPage'
import AdminPlansPage from './pages/admin/AdminPlansPage'
import AdminAiCreditsPage from './pages/admin/AdminAiCreditsPage'
import AdminIntegrationsPage from './pages/admin/AdminIntegrationsPage'
import AdminRolesPage from './pages/admin/AdminRolesPage'
import AdminSystemPage from './pages/admin/AdminSystemPage'
import AdminMaintenancePage from './pages/admin/AdminMaintenancePage'
import DashboardLayout from './layouts/DashboardLayout'
import AdminLayout from './layouts/AdminLayout'
import MarketingLayout from './layouts/MarketingLayout'
import AuthLayout from './layouts/AuthLayout'
import LandingPage from './pages/LandingPage'
import PricingPage from './pages/marketing/PricingPage'
import AboutPage from './pages/marketing/AboutPage'
import PrivacyPage from './pages/marketing/PrivacyPage'
import TermsPage from './pages/marketing/TermsPage'
import ContactPage from './pages/marketing/ContactPage'
import ProductsPage from './pages/marketing/ProductsPage'
import LoginPage from './pages/LoginPage'
import SignUpPage from './pages/SignUpPage'
import ComposePage from './pages/ComposePage'
import DraftsPage from './pages/DraftsPage'
import ScheduledPage from './pages/ScheduledPage'
import CalendarPage from './pages/CalendarPage'
import ApiConfigPage from './pages/ApiConfigPage'
import ConnectPage from './pages/ConnectPage'
import GuidePage from './pages/GuidePage'
import BulkUploadPage from './pages/BulkUploadPage'
import EmailPage from './pages/EmailPage'
import SalesPage from './pages/SalesPage'
import OverviewPage from './pages/OverviewPage'
import AdminLoginPage from './pages/admin/AdminLoginPage'
import AdminControlPanelPage from './pages/admin/AdminControlPanelPage'
import AdminPaymentsPage from './pages/admin/AdminPaymentsPage'
import AdminUsersListPage from './pages/admin/AdminUsersListPage'
import AdminSubscriptionsPage from './pages/admin/AdminSubscriptionsPage'
import AdminBankDetailsPage from './pages/admin/AdminBankDetailsPage'
import AdminAuditLogPage from './pages/admin/AdminAuditLogPage'
import BillingPage from './pages/BillingPage'
import AiStudioPage from './pages/AiStudioPage'
import UsagePage from './pages/UsagePage'
import MarketplacePage from './pages/MarketplacePage'
import AppToaster from './components/AppToaster'
import AppErrorBoundary from './components/AppErrorBoundary'
import UploadProgressOverlay from './components/UploadProgressOverlay'
import BrandLogo from './components/BrandLogo'
import { clerkAppearance } from './lib/clerkAppearance'

const PUBLISHABLE_KEY = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY?.trim()

const MARKETING_PATHS = ['/', '/pricing', '/products', '/about', '/privacy', '/terms', '/contact']

function isAuthPath(pathname) {
  return (
    pathname.startsWith('/sign-in') ||
    pathname.startsWith('/sign-up') ||
    pathname.startsWith('/admin-login') ||
    pathname.startsWith('/admin/sign-in')
  )
}

function isAdminAppPath(pathname) {
  return pathname === '/admin' || pathname.startsWith('/admin/')
}

function sectionKey(pathname) {
  if (isAuthPath(pathname)) return 'auth'
  if (MARKETING_PATHS.includes(pathname)) return 'marketing'
  if (isAdminAppPath(pathname)) return 'admin'
  return 'app'
}

function AppRoutes() {
  const location = useLocation()
  const isMarketing = MARKETING_PATHS.includes(location.pathname)
  const isAuth = isAuthPath(location.pathname)
  const isAdminApp = isAdminAppPath(location.pathname)

  if (isMarketing || isAuth) {
    return (
      <Routes location={location}>
        <Route element={<MarketingLayout />}>
          <Route path="/" element={<LandingPage />} />
          <Route path="/pricing" element={<PricingPage />} />
          <Route path="/products" element={<ProductsPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/privacy" element={<PrivacyPage />} />
          <Route path="/terms" element={<TermsPage />} />
          <Route path="/contact" element={<ContactPage />} />
        </Route>
        <Route element={<AuthLayout />}>
          <Route path="/sign-in/*" element={<LoginPage />} />
          <Route path="/sign-up/*" element={<SignUpPage />} />
          <Route path="/admin/sign-in/*" element={<Navigate to="/admin-login" replace />} />
        </Route>
        <Route path="/admin-login" element={<AdminLoginPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    )
  }

  if (isAdminApp) {
    return (
      <Routes location={location}>
        <Route element={<AdminRoute />}>
          <Route element={<AdminLayout />}>
            <Route path="admin" element={<Navigate to="/admin/control-panel" replace />} />
            <Route path="admin/control-panel" element={<AdminControlPanelPage />} />
            <Route path="admin/payments" element={<AdminPaymentsPage />} />
            <Route path="admin/users" element={<AdminUsersListPage />} />
            <Route path="admin/subscriptions" element={<AdminSubscriptionsPage />} />
            <Route path="admin/bank-details" element={<AdminBankDetailsPage />} />
            <Route path="admin/audit-log" element={<AdminAuditLogPage />} />
            <Route path="admin/modules" element={<AdminModulesPage />} />
            <Route path="admin/plans" element={<AdminPlansPage />} />
            <Route path="admin/ai-credits" element={<AdminAiCreditsPage />} />
            <Route path="admin/integrations" element={<AdminIntegrationsPage />} />
            <Route path="admin/roles" element={<AdminRolesPage />} />
            <Route path="admin/system" element={<AdminSystemPage />} />
            <Route path="admin/maintenance" element={<AdminMaintenancePage />} />
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/admin-login" replace />} />
      </Routes>
    )
  }

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={sectionKey(location.pathname)}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -6 }}
        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      >
        <Routes location={location}>
          <Route element={<ProtectedRoute />}>
            <Route element={<DashboardLayout />}>
              <Route index element={<Navigate to="/overview" replace />} />
              <Route path="overview" element={<OverviewPage />} />
              <Route path="compose" element={<ComposePage />} />
              <Route path="bulk" element={<BulkUploadPage />} />
              <Route path="email" element={<EmailPage />} />
              <Route path="sales" element={<SalesPage />} />
              <Route path="drafts" element={<DraftsPage />} />
              <Route path="scheduled" element={<ScheduledPage />} />
              <Route path="calendar" element={<CalendarPage />} />
              <Route path="api-config" element={<ApiConfigPage />} />
              <Route path="connect" element={<ConnectPage />} />
              <Route path="guide" element={<GuidePage />} />
              <Route path="billing" element={<BillingPage />} />
              <Route path="ai-studio" element={<AiStudioPage />} />
              <Route path="marketplace" element={<MarketplacePage />} />
              <Route path="usage" element={<UsagePage />} />
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/overview" replace />} />
        </Routes>
      </motion.div>
    </AnimatePresence>
  )
}

function ClerkWithRouter({ children }) {
  const navigate = useNavigate()
  return (
    <ClerkProvider
      publishableKey={PUBLISHABLE_KEY}
      appearance={clerkAppearance}
      routerPush={(to) => navigate(to)}
      routerReplace={(to) => navigate(to, { replace: true })}
      signInUrl="/sign-in"
      signUpUrl="/sign-up"
      signInFallbackRedirectUrl="/overview"
      signUpFallbackRedirectUrl="/overview"
      afterSignOutUrl="/sign-in"
    >
      {children}
    </ClerkProvider>
  )
}

function MissingKeyScreen() {
  return (
    <div className="flex h-dvh flex-col items-center justify-center gap-5 bg-[#06080f] px-6 text-center">
      <BrandLogo className="h-14 w-14" />
      <h1 className="font-display text-2xl font-bold text-white">Auth not configured</h1>
      <p className="max-w-md text-sm leading-relaxed text-[#3a2424]">
        Set <code className="rounded bg-white/10 px-1.5 py-0.5 text-[#6d0808]">VITE_CLERK_PUBLISHABLE_KEY</code> in{' '}
        <code className="rounded bg-white/10 px-1.5 py-0.5 text-[#6d0808]">web.publisher.com/.env.local</code>, then restart the
        dev server.
      </p>
      <a
        href="https://dashboard.clerk.com"
        target="_blank"
        rel="noreferrer"
        className="rounded-xl border border-white/10 px-4 py-2 text-sm text-slate-300 hover:bg-white/5"
      >
        Open Clerk dashboard
      </a>
    </div>
  )
}

export default function App() {
  if (!PUBLISHABLE_KEY) {
    return <MissingKeyScreen />
  }

  return (
    <BrowserRouter>
      <ClerkWithRouter>
        <AuthProvider>
          <AppErrorBoundary>
            <MarketingOrApp />
          </AppErrorBoundary>
        </AuthProvider>
      </ClerkWithRouter>
    </BrowserRouter>
  )
}

function MarketingOrApp() {
  const { pathname } = useLocation()
  const isMarketing = MARKETING_PATHS.includes(pathname)
  const isAuth =
    pathname.startsWith('/sign-in') ||
    pathname.startsWith('/sign-up') ||
    pathname.startsWith('/admin-login') ||
    pathname.startsWith('/admin/sign-in')
  const isAdminApp = pathname === '/admin' || pathname.startsWith('/admin/')

  if (isMarketing || isAuth || isAdminApp) {
    return (
      <>
        <AppToaster />
        <AppRoutes />
      </>
    )
  }

  return (
    <AppDataProvider>
      <UploadProgressOverlay />
      <AppToaster />
      <AppRoutes />
    </AppDataProvider>
  )
}
