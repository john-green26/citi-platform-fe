import { Link } from 'react-router-dom'
import { SummaryStrip } from '@/pages/OverviewPage'
import { Shell } from '@/components/Shell'
import { Button } from '@/components/ui/button'
import { Field, Input } from '@/components/ui/input'
import { money } from '@/lib/format'
import { useWealth } from '@/wealth'

export function FundingPage() {
  const { data, setOverlay } = useWealth()
  if (!data) return null
  const rows = data.transactions.filter((row) => row.funding)
  return (
    <Shell crumb="Funding activity" title="Funding activity" subtitle="Review your deposits, withdrawals and funding requests.">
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
  const wealth = useWealth()
  const { data } = wealth
  if (!data) return null
  const amount = mode === 'deposit' ? wealth.depositAmount : wealth.withdrawAmount
  const cash = data.portfolio.summary.availableCash
  const after = mode === 'deposit' ? cash + amount : cash - amount
  const steps = ['Details', 'Review', 'Confirmation']
  return (
    <Shell
      crumb={mode === 'deposit' ? 'Add funds' : 'Withdraw funds'}
      title={mode === 'deposit' ? 'Add funds' : 'Withdraw funds'}
      subtitle={mode === 'deposit' ? 'Add money to your account with a bank transfer.' : 'Move available cash to your linked bank account.'}
    >
      <SummaryStrip summary={data.account.summary} />
      <ol className="mt-8 flex gap-6 text-sm">
        {steps.map((step, index) => (
          <li key={step} className={index === 0 ? 'font-medium text-[#2458dc]' : 'text-[#67758c]'}>{index + 1}. {step}</li>
        ))}
      </ol>
      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_320px]">
        <section className="rounded-xl border border-[#e3e8f0] bg-white p-8">
          <h2 className="font-display text-xl">{mode === 'deposit' ? 'Deposit details' : 'Withdrawal details'}</h2>
          <p className="mt-1 text-sm text-[#67758c]">Enter an amount and choose the account to use.</p>
          <p className="mt-6 text-xs text-[#67758c]">Available cash balance</p>
          <p className="font-display text-[26px] leading-9">{money(cash)}</p>
          <button type="button" className="mt-6 w-full rounded-lg border border-[#e3e8f0] p-3 text-left text-sm" onClick={() => wealth.setOverlay({ type: 'cash-account' })}>
            <span className="block text-xs text-[#67758c]">{mode === 'deposit' ? 'Deposit into' : 'Withdraw from'}</span>
            Cash account · GBP · {data.portfolio.cashAccount.mask}
          </button>
          <div className="mt-4 flex gap-3">
            <Field label="Amount (GBP)" className="flex-1">
              <Input
                inputMode="decimal"
                value={amount.toFixed(2)}
                onChange={(event) => {
                  const next = Number(event.target.value.replace(/,/g, ''))
                  if (Number.isFinite(next)) {
                    if (mode === 'deposit') wealth.setDepositAmount(next)
                    else wealth.setWithdrawAmount(next)
                  }
                }}
              />
            </Field>
            <Button className="mt-7" variant="outline" onClick={() => wealth.setOverlay({ type: mode === 'deposit' ? 'choose-deposit' : 'choose-withdrawal' })}>
              Choose an amount
            </Button>
          </div>
          <p className="mt-3 text-xs text-[#67758c]">
            {mode === 'deposit' ? 'Your deposit will be held as cash until you invest.' : `Available to withdraw: ${money(cash)}`}
          </p>
          {mode === 'deposit' ? (
            <button type="button" className="mt-4 text-sm text-[#2458dc]" onClick={() => wealth.setOverlay({ type: 'bank-transfer' })}>Payment method · Bank transfer</button>
          ) : (
            <p className="mt-4 text-sm">Send to · Linked bank account · {data.banking.accountNumberMasked}</p>
          )}
          <p className="mt-6 text-sm text-[#67758c]">
            {mode === 'deposit'
              ? 'Upon confirmation, your deposit request will be submitted for review by your account manager.'
              : 'Review before you submit. Upon confirmation, your withdrawal request will be submitted for review by your account manager.'}
          </p>
          {wealth.actionError && <p className="mt-3 text-sm text-[#896b24]">{wealth.actionError}</p>}
          <div className="mt-6 flex gap-3">
            <Button onClick={() => wealth.setOverlay({ type: mode === 'deposit' ? 'review-deposit' : 'review-withdrawal' })}>
              {mode === 'deposit' ? 'Review deposit' : 'Review withdrawal'}
            </Button>
            <Button variant="ghost" onClick={() => { if (mode === 'deposit') wealth.setDepositAmount(5000); else wealth.setWithdrawAmount(2500) }}>Cancel</Button>
          </div>
        </section>
        <aside className="h-fit rounded-xl border border-[#e3e8f0] bg-white p-6">
          <h2 className="font-display text-xl">At a glance</h2>
          <dl className="mt-4 grid gap-3 text-sm">
            <div className="flex justify-between"><dt className="text-[#67758c]">Available cash</dt><dd>{money(cash)}</dd></div>
            <div className="flex justify-between"><dt className="text-[#67758c]">{mode === 'deposit' ? 'Deposit amount' : 'Withdrawal amount'}</dt><dd>{money(amount)}</dd></div>
            <div className="flex justify-between"><dt className="text-[#67758c]">Cash after completion</dt><dd>{money(after)}</dd></div>
          </dl>
          <p className="mt-4 text-xs text-[#67758c]">Preview only · Figures shown are sample data.</p>
          <div className="mt-6 rounded-xl bg-[#f5f7fb] p-4">
            <p className="text-sm font-medium">Stay informed</p>
            <p className="mt-2 text-sm text-[#67758c]">Please monitor your email for our response. You can also track the request in your funding activity.</p>
            <Link to="/" className="mt-3 inline-block text-sm font-medium text-[#2458dc]">View portfolio</Link>
          </div>
        </aside>
      </div>
    </Shell>
  )
}
