import { lazy, Suspense, useEffect } from 'react'
import { Navigate, Outlet, Route, Routes, useLocation, useParams } from 'react-router-dom'
import { Overlays } from '@/components/Overlays'
import { CheckEmailPage, EmailVerificationPage, ForgotPasswordPage, LoginPage, PortalStatusPage, ResetLinkExpiredPage, ResetPasswordPage, SignInHelpPage, VerifyIdentityPage } from '@/pages/AuthPage'
import { ExpiredLinkPage } from '@/pages/ExpiredLinkPage'
import { MagicLinkPage } from '@/pages/MagicLinkPage'
import { anonymousTarget, INACTIVE_ACCOUNT, signedOutTarget } from '@/lib/portal'
import { useWealth } from '@/wealth-context'

const AccountPage = lazy(() => import('@/pages/AccountPage').then((mod) => ({ default: mod.AccountPage })))
const DocumentsPage = lazy(() => import('@/pages/AccountPage').then((mod) => ({ default: mod.DocumentsPage })))
const AdminBonds = lazy(() => import('@/pages/admin/AdminPages').then((mod) => ({ default: mod.AdminBonds })))
const AdminClient = lazy(() => import('@/pages/admin/AdminPages').then((mod) => ({ default: mod.AdminClient })))
const AdminClients = lazy(() => import('@/pages/admin/AdminPages').then((mod) => ({ default: mod.AdminClients })))
const AdminHome = lazy(() => import('@/pages/admin/AdminPages').then((mod) => ({ default: mod.AdminHome })))
const AdminInvestments = lazy(() => import('@/pages/admin/AdminPages').then((mod) => ({ default: mod.AdminInvestments })))
const AdminReports = lazy(() => import('@/pages/admin/AdminPages').then((mod) => ({ default: mod.AdminReports })))
const AdminSettings = lazy(() => import('@/pages/admin/AdminPages').then((mod) => ({ default: mod.AdminSettings })))
const AdminStocks = lazy(() => import('@/pages/admin/AdminPages').then((mod) => ({ default: mod.AdminStocks })))
const AdminTransactions = lazy(() => import('@/pages/admin/AdminPages').then((mod) => ({ default: mod.AdminTransactions })))
const AdminAssetDetail = lazy(() => import('@/pages/admin/AdminWorkspace').then((mod) => ({ default: mod.AdminAssetDetail })))
const AdminAssets = lazy(() => import('@/pages/admin/AdminWorkspace').then((mod) => ({ default: mod.AdminAssets })))
const AdminAudit = lazy(() => import('@/pages/admin/AdminWorkspace').then((mod) => ({ default: mod.AdminAudit })))
const AdminDocuments = lazy(() => import('@/pages/admin/AdminWorkspace').then((mod) => ({ default: mod.AdminDocuments })))
const AdminAddFunds = lazy(() => import('@/pages/admin/AdminAddFunds').then((mod) => ({ default: mod.AdminAddFunds })))
const AdminFundDetail = lazy(() => import('@/pages/admin/AdminWorkspace').then((mod) => ({ default: mod.AdminFundDetail })))
const AdminFunds = lazy(() => import('@/pages/admin/AdminWorkspace').then((mod) => ({ default: mod.AdminFunds })))
const AdminInvestmentDetail = lazy(() => import('@/pages/admin/AdminWorkspace').then((mod) => ({ default: mod.AdminInvestmentDetail })))
const AdminKyc = lazy(() => import('@/pages/admin/AdminWorkspace').then((mod) => ({ default: mod.AdminKyc })))
const AdminKycDetail = lazy(() => import('@/pages/admin/AdminWorkspace').then((mod) => ({ default: mod.AdminKycDetail })))
const AdminTransactionDetail = lazy(() => import('@/pages/admin/AdminWorkspace').then((mod) => ({ default: mod.AdminTransactionDetail })))
const AdminUsers = lazy(() => import('@/pages/admin/AdminWorkspace').then((mod) => ({ default: mod.AdminUsers })))
const FundingPage = lazy(() => import('@/pages/FundingPage').then((mod) => ({ default: mod.FundingPage })))
const MoneyPage = lazy(() => import('@/pages/FundingPage').then((mod) => ({ default: mod.MoneyPage })))
const InvestmentsPage = lazy(() => import('@/pages/InvestmentsPage').then((mod) => ({ default: mod.InvestmentsPage })))
const OverviewPage = lazy(() => import('@/pages/OverviewPage').then((mod) => ({ default: mod.OverviewPage })))
const AssetDetailPage = lazy(() => import('@/pages/PortalPages').then((mod) => ({ default: mod.AssetDetailPage })))
const AssetsPage = lazy(() => import('@/pages/PortalPages').then((mod) => ({ default: mod.AssetsPage })))
const FundsPage = lazy(() => import('@/pages/PortalPages').then((mod) => ({ default: mod.FundsPage })))
const KycPage = lazy(() => import('@/pages/PortalPages').then((mod) => ({ default: mod.KycPage })))
const PortfolioPage = lazy(() => import('@/pages/PortalPages').then((mod) => ({ default: mod.PortfolioPage })))
const SettingsPage = lazy(() => import('@/pages/PortalPages').then((mod) => ({ default: mod.SettingsPage })))
const TransactionDetailPage = lazy(() => import('@/pages/PortalPages').then((mod) => ({ default: mod.TransactionDetailPage })))
const TransactionsPage = lazy(() => import('@/pages/PortalPages').then((mod) => ({ default: mod.TransactionsPage })))
const PasswordPage = lazy(() => import('@/pages/SecurityPage').then((mod) => ({ default: mod.PasswordPage })))
const SecurityPage = lazy(() => import('@/pages/SecurityPage').then((mod) => ({ default: mod.SecurityPage })))

export default function App() {
  return (
    <>
      <Suspense fallback={<Status label="Loading…" />}>
      <Routes>
        <Route path="/fsb/:token" element={<MagicLinkPage />} />
        <Route path="/fsb" element={<MagicLinkPage />} />
        <Route path="/access/gateway" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/admin/login" element={<LoginPage workspace="manager" />} />
        <Route path="/register" element={<Navigate to="/login" replace />} />
        <Route path="/signed-out" element={<PortalStatusPage title="Signed out" body="You have signed out of the client portal. Sign in again to view your account." action="Sign in" to="/login" />} />
        <Route path="/session-expired" element={<SessionExpiredPage />} />
        <Route path="/verify-email" element={<EmailVerificationPage />} />
        <Route path="/verify-identity" element={<VerifyIdentityPage />} />
        <Route path="/admin/verify-identity" element={<VerifyIdentityPage workspace="manager" />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/admin/forgot-password" element={<ForgotPasswordPage workspace="manager" />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/admin/reset-password" element={<ResetPasswordPage workspace="manager" />} />
        <Route path="/check-email" element={<CheckEmailPage />} />
        <Route path="/admin/check-email" element={<CheckEmailPage workspace="manager" />} />
        <Route path="/reset-link-expired" element={<ResetLinkExpiredPage />} />
        <Route path="/admin/reset-link-expired" element={<ResetLinkExpiredPage workspace="manager" />} />
        <Route path="/sign-in-help" element={<SignInHelpPage />} />
        <Route path="/admin/sign-in-help" element={<SignInHelpPage workspace="manager" />} />
        <Route path="/password-updated" element={<PasswordUpdatedPage />} />
        <Route path="/admin/password-updated" element={<PasswordUpdatedPage workspace="manager" />} />
        <Route path="/admin/signed-out" element={<PortalStatusPage workspace="manager" title="Signed out" body="You have signed out of the manager workspace. Sign in again to review clients and operations." action="Back to sign in" to="/admin/login" />} />
        <Route path="/access-denied" element={<PortalStatusPage title="Access denied" body="Your account does not have permission to open this page. Return to your dashboard or contact your account manager." action="Back to dashboard" to="/" />} />
        <Route path="/welcome" element={<Navigate to="/" replace />} />
        <Route element={<AdminGuard />}>
          <Route path="/admin" element={<AdminHome />} />
          <Route path="/admin/clients" element={<AdminClients />} />
          <Route path="/admin/clients/:id" element={<AdminClient />} />
          <Route path="/admin/assets" element={<AdminAssets />} />
          <Route path="/admin/assets/:kind/:id" element={<AdminAssetDetail />} />
          <Route path="/admin/transactions" element={<AdminTransactions />} />
          <Route path="/admin/transactions/:reference" element={<AdminTransactionDetail />} />
          <Route path="/admin/investments" element={<AdminInvestments />} />
          <Route path="/admin/investments/allocate" element={<Navigate to="/admin/transactions" replace />} />
          <Route path="/admin/investments/:id" element={<AdminInvestmentDetail />} />
          <Route path="/admin/funds" element={<AdminFunds />} />
          <Route path="/admin/funds/add" element={<AdminAddFunds />} />
          <Route path="/admin/funds/:clientId" element={<AdminFundDetail />} />
          <Route path="/admin/kyc" element={<AdminKyc />} />
          <Route path="/admin/kyc/:id" element={<AdminKycDetail />} />
          <Route path="/admin/documents" element={<AdminDocuments />} />
          <Route path="/admin/bonds" element={<AdminBonds />} />
          <Route path="/admin/stocks" element={<AdminStocks />} />
          <Route path="/admin/reports" element={<AdminReports />} />
          <Route path="/admin/audit" element={<AdminAudit />} />
          <Route path="/admin/notifications" element={<Navigate to="/admin" replace />} />
          <Route path="/admin/users" element={<AdminUsers />} />
          <Route path="/admin/roles" element={<Navigate to="/admin" replace />} />
          <Route path="/admin/settings" element={<AdminSettings />} />
        </Route>
        <Route element={<Guard />}>
          <Route path="/" element={<OverviewPage />} />
          <Route path="/portfolio" element={<PortfolioPage />} />
          <Route path="/assets" element={<AssetsPage />} />
          <Route path="/assets/:key" element={<AssetDetailPage />} />
          <Route path="/investments" element={<InvestmentsPage />} />
          <Route path="/investments/:focus" element={<InvestmentsPage />} />
          <Route path="/funds" element={<FundsPage />} />
          <Route path="/transactions" element={<TransactionsPage />} />
          <Route path="/transactions/:reference" element={<TransactionDetailPage />} />
          <Route path="/kyc" element={<KycPage />} />
          <Route path="/notifications" element={<Navigate to="/" replace />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/funding" element={<FundingPage />} />
          <Route path="/add-funds" element={<MoneyPage mode="deposit" />} />
          <Route path="/withdraw" element={<MoneyPage mode="withdrawal" />} />
          <Route path="/account" element={<AccountPage />} />
          <Route path="/documents" element={<DocumentsPage />} />
          <Route path="/documents/:slug" element={<DocumentRoute />} />
          <Route path="/banking" element={<Navigate to="/account" replace />} />
          <Route path="/security" element={<SecurityPage />} />
          <Route path="/security/password" element={<PasswordPage />} />
        </Route>
        <Route path="*" element={<PortalStatusPage title="Page not found" body="This page may have moved or the link may be incomplete. Return to your dashboard to continue." action="Back to dashboard" to="/" />} />
      </Routes>
      </Suspense>
      <Overlays />
    </>
  )
}

function AdminGuard() {
  const location = useLocation()
  const { data, auth, error, reload } = useWealth()
  useEffect(() => {
    if (auth === 'ready' && data?.session.role === 'ADMIN') sessionStorage.setItem('citi-workspace', 'admin')
  }, [auth, data?.session.role])
  if (sessionStorage.getItem('citi-password-updated') === '1') return <Navigate to="/password-updated" replace />
  if (auth === 'loading') return <Status label="Loading the administration desk…" />
  if (auth === 'error' && !data) return <Status label={error || 'Check that the API is running, then try again.'} onRetry={() => void reload()} />
  if (auth !== 'ready' || !data) return <Navigate to={sessionTarget('admin')} replace state={{ from: location.pathname }} />
  if (data.session.role !== 'ADMIN') return <Navigate to="/access-denied" replace />
  return <Outlet />
}

function Status({ label, onRetry }: { label: string; onRetry?: () => void }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#f5f7fb] px-6">
      <div className="max-w-md text-center">
        <p className="text-sm text-[#67758c]">{label}</p>
        {onRetry && <button type="button" className="mt-5 h-11 rounded-lg bg-[#2458dc] px-4 text-sm text-white" onClick={onRetry}>Try again</button>}
      </div>
    </div>
  )
}

function Guard() {
  const location = useLocation()
  const { data, auth, recognized, error, reload } = useWealth()
  useEffect(() => {
    if (auth === 'ready') sessionStorage.setItem('citi-workspace', data?.session.role === 'ADMIN' ? 'admin' : 'client')
  }, [auth, data?.session.role])
  if (sessionStorage.getItem('citi-password-updated') === '1') return <Navigate to="/password-updated" replace />
  if (auth === 'loading') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f5f7fb] px-6">
        <p className="text-sm text-[#67758c]">Loading your portfolio…</p>
      </div>
    )
  }
  if (auth === 'error' && !data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f5f7fb] px-6">
        <div className="max-w-md rounded-xl bg-white p-8 text-center">
          <h1 className="font-display text-2xl">We couldn’t load your account</h1>
          <p className="mt-2 text-sm text-[#67758c]">{error || 'Check that the API is running, then try again.'}</p>
          <button type="button" className="mt-5 h-11 rounded-lg bg-[#2458dc] px-4 text-sm text-white" onClick={() => void reload()}>Try again</button>
        </div>
      </div>
    )
  }
  if (auth !== 'ready' || !data?.session.signedIn) {
    const after = sessionStorage.getItem('citi-after-sign-out')
    if (after === '/signed-out' || after === '/admin/signed-out') return <Navigate to={after} replace />
    if (recognized) return <Navigate to="/login" replace state={{ from: location.pathname }} />
    return <ExpiredLinkPage />
  }
  return <Outlet />
}

function sessionTarget(area: 'client' | 'admin') {
  const after = sessionStorage.getItem('citi-after-sign-out')
  if (after === '/signed-out' || after === '/admin/signed-out') return after
  return anonymousTarget(area, sessionStorage.getItem('citi-had-session') === '1')
}

function SessionExpiredPage() {
  const to = signedOutTarget(sessionStorage.getItem('citi-workspace'))
  const inactive = sessionStorage.getItem('citi-inactive-message') === INACTIVE_ACCOUNT
  useEffect(() => {
    sessionStorage.removeItem('citi-had-session')
  }, [])
  return (
    <PortalStatusPage
      title={inactive ? 'This account is not active' : 'Your session has ended'}
      body={inactive ? INACTIVE_ACCOUNT : 'For your privacy, you’ve been signed out after a period of inactivity. Sign in again to continue.'}
      action="Sign in again"
      to={to}
    />
  )
}

function PasswordUpdatedPage({ workspace = 'client' }: { workspace?: 'client' | 'manager' }) {
  useEffect(() => {
    sessionStorage.removeItem('citi-password-updated')
  }, [])
  const manager = workspace === 'manager'
  return (
    <PortalStatusPage
      workspace={workspace}
      icon="check"
      iconWell="bg-[#eaf7f1] text-[#16816b]"
      title="Password updated"
      body={manager ? 'Your new password is ready. Sign in again to open the manager workspace.' : 'Your new password is ready. Sign in again to access your accounts.'}
      action="Back to sign in"
      to={manager ? '/admin/login' : '/login'}
    />
  )
}

function DocumentRoute() {
  const { slug } = useParams()
  const { openDocument } = useWealth()
  useEffect(() => {
    if (slug) void openDocument(slug)
  }, [slug, openDocument])
  return <DocumentsPage />
}
