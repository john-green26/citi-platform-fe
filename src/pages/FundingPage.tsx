import { useState } from 'react'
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
  const { data, setDepositAmount, setWithdrawAmount, setOverlay } = useWealth()
  const [raw, setRaw] = useState(mode === 'deposit' ? '5000' : '2500')
  const [error, setError] = useState('')
  if (!data) return null
  const canSubmit = data.session.role === 'ADMIN'
  const cash = data.portfolio.summary.availableCash
  const amount = Number(raw.replace(/[^0-9.]/g, ''))
  const valid = Number.isFinite(amount) && amount > 0
  const after = mode === 'deposit' ? cash + (valid ? amount : 0) : cash - (valid ? amount : 0)
  const deposit = mode === 'deposit'
  const title = deposit ? 'Add funds' : 'Withdraw funds'
  function review() {
    if (!valid) {
      setError('Enter an amount greater than zero.')
      return
    }
    if (!deposit && amount > cash) {
      setOverlay({ type: 'insufficient' })
      return
    }
    setError('')
    if (deposit) setDepositAmount(amount)
    else setWithdrawAmount(amount)
    setOverlay({ type: deposit ? 'review-deposit' : 'review-withdrawal' })
  }
  return (
    <Shell crumb={title} title={title} subtitle={deposit ? 'Add money to your account with a bank transfer.' : 'Move available cash to your linked bank account.'} actions={<Link to={deposit ? '/withdraw' : '/add-funds'} className="inline-flex h-11 items-center rounded-lg border border-[#e3e8f0] bg-white px-4 text-sm font-medium text-[#2458dc]">{deposit ? 'Withdraw funds' : 'Add funds'}</Link>}>
      <SummaryStrip summary={data.account.summary} />
      {canSubmit && (
      <ol className="mt-8 flex flex-wrap gap-6 text-sm">
        {['Details', 'Review', 'Confirmation'].map((step, index) => (
          <li key={step} className="flex items-center gap-2">
            <span className={`flex size-6 items-center justify-center rounded-full text-xs ${index === 0 ? 'bg-[#2458dc] text-white' : 'bg-[#e3e8f0] text-[#67758c]'}`}>{index + 1}</span>
            <span className={index === 0 ? 'font-medium' : 'text-[#67758c]'}>{step}</span>
          </li>
        ))}
      </ol>
      )}
      {!canSubmit && (
        <section className="mt-8 rounded-xl border border-[#e3e8f0] bg-white p-8">
          <h2 className="font-display text-xl">Recorded by your account team</h2>
          <p className="mt-2 max-w-xl text-sm text-[#67758c]">Deposits and withdrawals are read-only on a client account. Ask your account team to record a transfer. You can review the requests already on your account.</p>
          <p className="mt-6 text-xs text-[#67758c]">Available cash balance</p>
          <p className="font-display text-[26px] leading-9">{money(cash)}</p>
          <Link to="/funding" className="mt-6 inline-flex h-11 items-center rounded-lg bg-[#2458dc] px-4 text-sm font-medium text-white">View funding activity</Link>
        </section>
      )}
      {canSubmit && (
      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_340px]">
        <form className="rounded-xl border border-[#e3e8f0] bg-white p-8" onSubmit={(event) => { event.preventDefault(); review() }}>
          <h2 className="font-display text-xl">{deposit ? 'Deposit details' : 'Withdrawal details'}</h2>
          <p className="mt-1 text-sm text-[#67758c]">Enter an amount and choose the account to use.</p>
          <p className="mt-6 text-xs text-[#67758c]">Available cash balance</p>
          <p className="font-display text-[26px] leading-9">{money(cash)}</p>
          <p className="mt-6 text-sm font-medium">{deposit ? 'Deposit into' : 'Withdraw from'}</p>
          <p className="mt-2 rounded-lg border border-[#e3e8f0] px-3 py-3 text-sm">Cash account · GBP · {data.portfolio.cashAccount.mask}</p>
          <label className="mt-4 flex flex-col gap-2 text-sm font-medium">
            Amount (GBP)
            <input className="h-12 rounded-lg border border-[#e3e8f0] px-3 font-normal outline-none focus:border-[#2458dc]" inputMode="decimal" value={raw} onChange={(event) => setRaw(event.target.value)} />
          </label>
          <p className="mt-2 text-xs text-[#67758c]">{deposit ? 'Your deposit will be held as cash until you invest.' : `Available to withdraw: ${money(cash)}`}</p>
          {!deposit && <button type="button" className="mt-2 text-sm font-medium text-[#2458dc]" onClick={() => setRaw(String(cash))}>Use full balance</button>}
          <p className="mt-6 text-sm font-medium">{deposit ? 'Payment method' : 'Send to'}</p>
          <p className="mt-2 text-sm">{deposit ? 'Bank transfer' : `Linked bank account · ${data.banking.accountNumberMasked || 'not added yet'}`}</p>
          <p className="mt-6 text-sm text-[#67758c]">{deposit ? 'Upon confirmation, the amount is added to available cash.' : 'Upon confirmation, the amount is taken from available cash.'}</p>
          {error && <p className="mt-3 text-sm text-[#896b24]">{error}</p>}
          <div className="mt-6 flex gap-3">
            <button type="submit" className="inline-flex h-11 items-center rounded-lg bg-[#2458dc] px-4 text-sm font-medium text-white">{deposit ? 'Review deposit' : 'Review withdrawal'}</button>
            <Link to="/funds" className="inline-flex h-11 items-center px-2 text-sm font-medium text-[#2458dc]">Cancel</Link>
          </div>
        </form>
        <aside className="h-fit rounded-xl border border-[#e3e8f0] bg-white p-6">
          <h2 className="font-display text-xl">At a glance</h2>
          <dl className="mt-4 space-y-3 text-sm">
            <div className="flex justify-between gap-4"><dt className="text-[#67758c]">Available cash</dt><dd>{money(cash)}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-[#67758c]">{deposit ? 'Deposit amount' : 'Withdrawal amount'}</dt><dd>{valid ? money(amount) : '—'}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-[#67758c]">Cash after completion</dt><dd>{valid ? money(Math.max(0, after)) : money(cash)}</dd></div>
          </dl>
          <p className="mt-6 text-sm font-medium">Stay informed</p>
          <p className="mt-2 text-sm text-[#67758c]">Please monitor your email for our response. You can also track the request in your funding activity.</p>
          <Link to="/portfolio" className="mt-4 inline-flex text-sm font-medium text-[#2458dc]">View portfolio</Link>
        </aside>
      </div>
      )}
    </Shell>
  )
}
