import { useEffect } from 'react'
import { Navigate, Outlet, Route, Routes, useLocation, useParams } from 'react-router-dom'
import { Overlays } from '@/components/Overlays'
import { AccountPage, BankingPage, DocumentsPage } from '@/pages/AccountPage'
import { AdminBonds, AdminClient, AdminClients, AdminHome, AdminInvestments, AdminReports, AdminSettings, AdminStocks, AdminTransactions } from '@/pages/admin/AdminPages'
import { LoginPage } from '@/pages/AuthPage'
import { FundingPage, MoneyPage } from '@/pages/FundingPage'
import { InvestmentsPage } from '@/pages/InvestmentsPage'
import { OverviewPage } from '@/pages/OverviewPage'
import { SecurityPage } from '@/pages/SecurityPage'
import { useWealth } from '@/wealth'

export default function App() {
  return (
    <>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<Navigate to="/login" replace />} />
        <Route path="/signed-out" element={<Navigate to="/login" replace />} />
        <Route path="/welcome" element={<Navigate to="/" replace />} />
        <Route element={<AdminGuard />}>
          <Route path="/admin" element={<AdminHome />} />
          <Route path="/admin/clients" element={<AdminClients />} />
          <Route path="/admin/clients/:id" element={<AdminClient />} />
          <Route path="/admin/transactions" element={<AdminTransactions />} />
          <Route path="/admin/investments" element={<AdminInvestments />} />
          <Route path="/admin/bonds" element={<AdminBonds />} />
          <Route path="/admin/stocks" element={<AdminStocks />} />
          <Route path="/admin/reports" element={<AdminReports />} />
          <Route path="/admin/settings" element={<AdminSettings />} />
        </Route>
        <Route element={<Guard />}>
          <Route path="/" element={<OverviewPage />} />
          <Route path="/investments" element={<InvestmentsPage />} />
          <Route path="/investments/:focus" element={<InvestmentsPage />} />
          <Route path="/funding" element={<FundingPage />} />
          <Route path="/add-funds" element={<MoneyPage mode="deposit" />} />
          <Route path="/withdraw" element={<MoneyPage mode="withdrawal" />} />
          <Route path="/account" element={<AccountPage />} />
          <Route path="/documents" element={<DocumentsPage />} />
          <Route path="/documents/:slug" element={<DocumentRoute />} />
          <Route path="/banking" element={<BankingPage />} />
          <Route path="/security" element={<SecurityPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
      <Overlays />
    </>
  )
}

function AdminGuard() {
  const location = useLocation()
  const { data, auth, error, reload } = useWealth()
  if (auth === 'loading') return <Status label="Loading the administration desk…" />
  if (auth === 'error' && !data) return <Status label={error || 'Check that the API is running, then try again.'} onRetry={() => void reload()} />
  if (auth !== 'ready' || !data) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  if (data.session.role !== 'ADMIN') return <Navigate to="/" replace />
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
  const { data, auth, error, reload } = useWealth()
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
  if (auth !== 'ready' || !data) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  return <Outlet />
}

function DocumentRoute() {
  const { slug } = useParams()
  const { openDocument } = useWealth()
  useEffect(() => {
    if (slug) void openDocument(slug)
  }, [slug])
  return <DocumentsPage />
}
