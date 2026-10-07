import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { SummaryStrip } from '@/pages/OverviewPage'
import { ContactManager } from '@/components/AccountAlert'
import { Shell } from '@/components/Shell'
import { ApiError, api, type FundingRequest } from '@/lib/api'
import { money } from '@/lib/format'
import { accountActionMessage, statusLabel } from '@/lib/portal'
import { useWealth } from '@/wealth-context'

export function FundingPage() {
  const { data } = useWealth()
  const [requests, setRequests] = useState<FundingRequest[]>([])
  const [listError, setListError] = useState('')
  const client = data?.session.role === 'CLIENT'
  useEffect(() => {
    if (!client) return
    let live = true
    api.fundingRequests()
      .then((rows) => { if (live) { setRequests(rows); setListError('') } })
      .catch((cause: unknown) => {
        if (!live) return
        const code = cause instanceof ApiError ? cause.code : undefined
        const message = cause instanceof Error ? cause.message : undefined
        setListError(accountActionMessage(code, message, 'Unable to load funding history.'))
      })
    return () => { live = false }
  }, [client])
  if (!data) return null
  const rows = data.transactions.filter((row) => row.funding)
  const admin = data.session.role === 'ADMIN'
  return (
    <Shell
      crumb="Funds"
      title="Funds"
      subtitle="Deposits and withdrawals recorded on this account."
      actions={admin ? <Link to="/admin/funds/add" className="inline-flex h-11 items-center rounded-lg bg-[#2458dc] px-4 text-sm font-medium text-white">Add funds</Link> : undefined}
    >
      <SummaryStrip summary={data.account.summary} />
      <div className="mt-8">
        {admin ? null : <ContactManager />}
      </div>
      {client && (
        <section className="mt-6 rounded-xl border border-[#e3e8f0] bg-white p-6">
          <h2 className="font-display text-xl">Request history</h2>
          <p className="text-xs text-[#67758c]">Read only. Contact your account manager to change a deposit, withdrawal, or allocation.</p>
          {listError && <p className="mt-3 text-sm text-[#896b24]" role="alert">{listError}</p>}
          {requests.length === 0 && !listError && <p className="mt-4 text-sm text-[#67758c]">No funding requests on this account.</p>}
          <ul className="mt-4 divide-y divide-[#e3e8f0]">
            {requests.map((row) => (
              <li key={row.reference} className="py-3 text-sm">
                <span className="block font-medium">{row.title}</span>
                <span className="text-xs text-[#67758c]">{row.reference} · {statusLabel(row.status)} · {money(row.amount)} · {row.dateLabel}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
      <section className="mt-6 rounded-xl border border-[#e3e8f0] bg-white p-6">
        <h2 className="font-display text-xl">Funding history</h2>
        <p className="text-xs text-[#67758c]">Status only. Available cash changes when an administrator completes a record.</p>
        <FundingHistory rows={rows} />
      </section>
    </Shell>
  )
}

export function MoneyPage({ mode }: { mode: 'deposit' | 'withdrawal' }) {
  const { data } = useWealth()
  if (!data) return null
  if (data.session.role === 'ADMIN') {
    return <Navigate to={`/admin/funds/add?mode=${mode === 'withdrawal' ? 'withdrawal' : 'deposit'}`} replace />
  }
  const rows = data.transactions.filter((row) => row.funding && (mode === 'deposit' ? row.deposit || row.amount > 0 : !row.deposit || row.amount < 0))
  return (
    <Shell crumb="Funds" title="Funds" subtitle="This history is read only.">
      <SummaryStrip summary={data.account.summary} />
      <div className="mt-8">
        <ContactManager
          title="Contact your account manager"
          body={mode === 'deposit'
            ? 'Clients cannot add funds in this portal. Contact your account manager. Completed deposits appear in the history below.'
            : 'Clients cannot withdraw in this portal. Contact your account manager. Completed withdrawals appear in the history below.'}
        />
      </div>
      <section className="mt-6 rounded-xl border border-[#e3e8f0] bg-white p-6">
        <h2 className="font-display text-xl">{mode === 'deposit' ? 'Deposit history' : 'Withdrawal history'}</h2>
        <FundingHistory rows={rows} />
      </section>
    </Shell>
  )
}

function FundingHistory({ rows }: { rows: { reference: string; title: string; dateLabel: string; investment: string; amount: number; status: string }[] }) {
  if (rows.length === 0) return <p className="mt-4 text-sm text-[#67758c]">No data to display</p>
  return (
    <>
      <div className="mt-4 flex flex-col gap-3 md:hidden">
        {rows.map((row) => (
          <Link key={row.reference} to={`/transactions/${encodeURIComponent(row.reference)}`} className="rounded-xl border border-[#e3e8f0] p-4">
            <span className="block text-sm font-medium">{row.title}</span>
            <span className="mt-2 grid grid-cols-2 gap-2 text-xs text-[#67758c]">
              <span>Date</span><span className="text-right text-[#1b2846]">{row.dateLabel}</span>
              <span>Amount</span><span className={`text-right ${row.amount >= 0 ? 'text-[#16816b]' : 'text-[#1b2846]'}`}>{money(row.amount, true)}</span>
              <span>Status</span><span className="text-right text-[#1b2846]">{statusLabel(row.status)}</span>
            </span>
          </Link>
        ))}
      </div>
      <div className="mt-4 hidden overflow-x-auto md:block">
        <div className="grid min-w-[760px] grid-cols-[1.3fr_0.8fr_1fr_0.7fr_0.8fr] bg-[#f5f7fb] px-3 py-2 text-[11px] font-medium text-[#67758c]">
          <span>TRANSACTION</span><span>DATE</span><span>INVESTMENT</span><span>AMOUNT</span><span>STATUS</span>
        </div>
        {rows.map((row) => (
          <Link key={row.reference} to={`/transactions/${encodeURIComponent(row.reference)}`} className="grid min-w-[760px] grid-cols-[1.3fr_0.8fr_1fr_0.7fr_0.8fr] items-center border-b border-[#e3e8f0] px-3 py-4 text-xs">
            <span>{row.title}</span>
            <span>{row.dateLabel}</span>
            <span>{row.investment}</span>
            <span className={row.amount >= 0 ? 'text-[#16816b]' : ''}>{money(row.amount, true)}</span>
            <span>{statusLabel(row.status)}</span>
          </Link>
        ))}
      </div>
    </>
  )
}
