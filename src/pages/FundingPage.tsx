import { Link } from 'react-router-dom'
import { SummaryStrip } from '@/pages/OverviewPage'
import { Shell } from '@/components/Shell'
import { money } from '@/lib/format'
import { useWealth } from '@/wealth'

export function FundingPage() {
  const { data, setOverlay } = useWealth()
  if (!data) return null
  const rows = data.transactions.filter((row) => row.funding)
  return (
    <Shell crumb="Funding activity" title="Funding activity" subtitle="Deposits and withdrawals recorded on your account. These rows are read-only.">
      <SummaryStrip summary={data.account.summary} />
      <section className="mt-8 rounded-xl border border-[#e3e8f0] bg-white p-6">
        <h2 className="font-display text-xl">Deposits & withdrawals</h2>
        <p className="text-xs text-[#67758c]">Track the status of every request</p>
        <div className="mt-4 overflow-x-auto">
          <div className="grid min-w-[760px] grid-cols-[1.3fr_0.8fr_1fr_0.7fr_0.8fr] bg-[#f5f7fb] px-3 py-2 text-[11px] font-medium text-[#67758c]">
            <span>TRANSACTION</span><span>DATE</span><span>INVESTMENT</span><span>AMOUNT</span><span>STATUS</span>
          </div>
          {rows.length === 0 && <p className="px-3 py-6 text-sm">No data to display</p>}
          {rows.map((row) => (
            <button key={row.reference} type="button" className="grid min-w-[760px] w-full grid-cols-[1.3fr_0.8fr_1fr_0.7fr_0.8fr] items-center border-b border-[#e3e8f0] px-3 py-4 text-left text-xs" onClick={() => setOverlay({ type: 'transaction', reference: row.reference })}>
              <span>{row.title}</span>
              <span>{row.dateLabel}</span>
              <span>{row.investment}</span>
              <span className={row.amount >= 0 ? 'text-[#16816b]' : ''}>{money(row.amount, true)}</span>
              <span>{row.status}</span>
            </button>
          ))}
        </div>
      </section>
    </Shell>
  )
}

export function MoneyPage({ mode }: { mode: 'deposit' | 'withdrawal' }) {
  const { data } = useWealth()
  if (!data) return null
  const label = mode === 'deposit' ? 'Deposits' : 'Withdrawals'
  return (
    <Shell crumb={label} title={label} subtitle="These records are read-only. Your account team records the movement.">
      <SummaryStrip summary={data.account.summary} />
      <section className="mt-8 rounded-xl border border-[#e3e8f0] bg-white p-8">
        <h2 className="font-display text-xl">{label} are recorded for you</h2>
        <p className="mt-2 max-w-xl text-sm text-[#67758c]">
          You can review the amount, status, and history. You cannot create or edit a {mode}.
        </p>
        <p className="mt-6 text-xs text-[#67758c]">Available cash</p>
        <p className="font-display text-[26px] leading-9">{money(data.portfolio.summary.availableCash)}</p>
        <Link to="/funding" className="mt-6 inline-flex h-11 items-center text-sm font-medium text-[#2458dc]">View funding activity</Link>
      </section>
    </Shell>
  )
}
