import { useEffect } from 'react'
import { Navigate, Outlet, Route, Routes, useParams } from 'react-router-dom'
import { Overlays } from '@/components/Overlays'
import { AccountPage, BankingPage, DocumentsPage } from '@/pages/AccountPage'
import { FundingPage, MoneyPage } from '@/pages/FundingPage'
import { InvestmentsPage } from '@/pages/InvestmentsPage'
import { OverviewPage } from '@/pages/OverviewPage'
import { SecurityPage, SignedOutPage } from '@/pages/SecurityPage'
import { useWealth } from '@/wealth'

export default function App() {
  return (
    <>
      <Routes>
        <Route path="/signed-out" element={<SignedOutPage />} />
        <Route element={<Guard />}>
          <Route path="/" element={<OverviewPage />} />
          <Route path="/welcome" element={<OverviewPage empty />} />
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

function Guard() {
  const { data, loading, error, reload } = useWealth()
  if (loading && !data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f5f7fb] px-6">
        <p className="text-sm text-[#67758c]">Loading your portfolio…</p>
      </div>
    )
  }
  if (!data) {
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
  if (!data.session.signedIn) return <Navigate to="/signed-out" replace />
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
