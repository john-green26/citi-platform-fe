import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AllocationDonut, PerformanceChart } from '@/components/Charts'
import { Shell } from '@/components/Shell'
import { Button } from '@/components/ui/button'
import { money, moneyWhole } from '@/lib/format'
import { useWealth } from '@/wealth'

export function OverviewPage() {
  const { data, setOverlay } = useWealth()
  const navigate = useNavigate()
  const [period, setPeriod] = useState<'1M' | '6M' | 'YTD'>('6M')
  const [activeSlice, setActiveSlice] = useState('')
  if (!data) return null
  const summary = data.account.summary
  const empty = summary.currentBalance === 0 && data.transactions.length === 0
  const recent = data.transactions.filter((row) => row.recent).slice(0, 3)
  const deposits = data.transactions.filter((row) => row.deposit)
  const name = data.account.firstName
  const cards = [
    { key: 'total', name: 'Invested total', value: summary.activelyInvested, note: `Portfolio growth: ${money(summary.growthToDate)}`, to: '/investments/trading' },
    ...data.portfolio.investments.map((item) => ({
      key: item.key,
      name: item.name,
      value: item.currentValue,
      note: `${item.profitLabel}: ${money(item.profit)}`,
      to: `/investments/${item.key}`,
    })),
  ]

  return (
    <Shell
      crumb={empty ? `Welcome, ${name}` : 'Portfolio overview'}
      title={empty ? `Welcome, ${name}` : 'Portfolio overview'}
      subtitle={empty ? 'Your account is open. Add cash when you are ready to begin.' : `Welcome back, ${name}. Here is the balance recorded on your account.`}
      actions={
        empty ? (
          <Button onClick={() => navigate('/add-funds')}>Add funds</Button>
        ) : (
          <div className="flex gap-3">
            <Button variant="outline" onClick={() => navigate('/withdraw')}>Withdraw</Button>
            <Button onClick={() => navigate('/add-funds')}>Add funds</Button>
          </div>
        )
      }
    >
      <SummaryStrip summary={summary} />
      <div className="mt-8 grid gap-6 md:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <Link key={card.key} to={card.to} className="flex h-[212px] flex-col rounded-xl border border-[#e3e8f0] bg-white p-6">
            <p className="text-sm text-[#67758c]">{card.name}</p>
            <p className="mt-3 font-display text-[26px] leading-9">{money(card.value)}</p>
            <p className="mt-2 text-xs text-[#16816b]">{card.note}</p>
            <span className="mt-auto text-sm font-medium text-[#2458dc]">{card.key === 'total' ? 'View portfolio' : 'View account'}</span>
          </Link>
        ))}
      </div>
      {empty ? (
        <section className="mt-8 rounded-xl border border-[#e3e8f0] bg-white px-6 py-14 text-center">
          <h2 className="font-display text-[32px] leading-[45px]">Your next chapter starts here</h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-[#67758c]">Add funds to your account to start building your portfolio.</p>
          <Button className="mt-6" onClick={() => navigate('/add-funds')}>Make your first deposit</Button>
          <p className="mt-4 text-xs text-[#67758c]">Need a hand? Your account team can guide you.</p>
        </section>
      ) : (
        <section className="mt-8 grid gap-6 xl:grid-cols-[minmax(0,1.8fr)_minmax(280px,1fr)]">
          <div className="rounded-xl border border-[#e3e8f0] bg-white p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-xl">Portfolio performance</h2>
                <p className="text-xs text-[#67758c]">Value over time, including cash</p>
              </div>
              <div className="flex gap-1">
                {(['1M', '6M', 'YTD'] as const).map((item) => (
                  <button key={item} type="button" className={`h-8 w-[52px] rounded-lg text-xs ${period === item ? 'bg-[#edf3ff] text-[#2458dc]' : 'text-[#67758c]'}`} onClick={() => setPeriod(item)}>
                    {item}
                  </button>
                ))}
              </div>
            </div>
            <div className="mt-4">
              <PerformanceChart points={data.portfolio.performance[period]} onExplore={() => setOverlay({ type: 'performance' })} />
            </div>
            <p className="mt-3 flex items-center gap-2 text-[11px] text-[#67758c]">
              <span className="size-[7px] bg-[#2458dc]" /> Portfolio value from your recorded balances
            </p>
          </div>
          <div className="rounded-xl border border-[#e3e8f0] bg-white p-6">
            <h2 className="font-display text-xl">Asset allocation</h2>
            <p className="text-xs text-[#67758c]">A balanced view of your accounts</p>
            <div className="mt-4 flex items-center gap-5">
              <div className="relative">
                <AllocationDonut
                  slices={data.portfolio.allocation}
                  active={activeSlice}
                  onHover={setActiveSlice}
                  onSelect={(key) => setOverlay({ type: 'allocation', key })}
                />
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="font-display text-xl">{data.portfolio.allocation.length}</span>
                  <span className="text-[11px] text-[#67758c]">accounts</span>
                </div>
              </div>
              <div className="flex flex-1 flex-col gap-2">
                {data.portfolio.allocation.map((slice) => (
                  <button key={slice.key} type="button" className="flex items-center gap-2 text-xs" onMouseEnter={() => setActiveSlice(slice.key)} onMouseLeave={() => setActiveSlice('')} onClick={() => setOverlay({ type: 'allocation', key: slice.key })}>
                    <span className="size-2" style={{ background: slice.color }} />
                    <span className="text-[#67758c]">{slice.label}</span>
                    <span className="ml-auto">{moneyWhole(slice.value)}</span>
                  </button>
                ))}
              </div>
            </div>
            <p className="mt-4 text-[11px] text-[#67758c]">Hover to explore · Click for details</p>
          </div>
        </section>
      )}
      {!empty && (
        <section className="mt-8 rounded-xl border border-[#e3e8f0] bg-white px-6 py-8">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="font-display text-xl">Recent activity</h2>
            <Link to="/funding" className="text-sm font-medium text-[#2458dc]">View all</Link>
          </div>
          <ActivityTable rows={recent} onOpen={(reference) => setOverlay({ type: 'transaction', reference })} />
        </section>
      )}
      <section className="mt-8 rounded-xl border border-[#e3e8f0] bg-white px-6 py-8">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-xl">Deposits</h2>
          {empty ? <span className="rounded-lg bg-[#f5f7fb] px-2 py-1 text-[11px]">No investment</span> : <Link to="/funding" className="text-sm font-medium text-[#2458dc]">View deposits</Link>}
        </div>
        <div className="grid grid-cols-[1.4fr_0.8fr_1fr_0.7fr_0.6fr] bg-[#f5f7fb] px-2 py-2 text-[11px] font-medium text-[#67758c]">
          <span>TRANSACTION</span><span>DATE</span><span>INVESTMENT</span><span>AMOUNT</span><span>STATUS</span>
        </div>
        {deposits.length === 0 ? (
          <p className="px-2 py-3 text-xs text-[#1b2846]">No data to display</p>
        ) : deposits.map((row) => (
          <button key={row.reference} type="button" className="grid w-full grid-cols-[1.4fr_0.8fr_1fr_0.7fr_0.6fr] items-center px-2 py-4 text-left text-xs" onClick={() => setOverlay({ type: 'transaction', reference: row.reference })}>
            <span>{row.title}</span>
            <span>{row.dateLabel}</span>
            <span className="text-[#67758c]">{row.investment === 'No investment · Cash' ? 'No investment · Cash account' : row.investment}</span>
            <span className="text-[#16816b]">{money(row.amount, true)}</span>
            <Status status={row.status} />
          </button>
        ))}
      </section>
      {!empty && <p className="mt-6 text-[11px] text-[#67758c]">Balances are the totals recorded on your account.</p>}
    </Shell>
  )
}

export function SummaryStrip({ summary }: { summary: { currentBalance: number; activelyInvested: number; growthToDate: number; availableCash: number } }) {
  const items = [
    ['Current balance', money(summary.currentBalance), false],
    ['Actively invested', money(summary.activelyInvested), false],
    ['Growth to date', money(summary.growthToDate), summary.growthToDate > 0],
    ['Available cash', money(summary.availableCash), false],
  ] as const
  return (
    <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
      {items.map(([label, value, green]) => (
        <div key={label}>
          <p className="text-xs text-[#67758c]">{label}</p>
          <p className={`mt-2 font-display text-[26px] leading-9 ${green ? 'text-[#16816b]' : ''}`}>{value}</p>
        </div>
      ))}
    </div>
  )
}

export function ActivityTable({ rows, onOpen }: { rows: { reference: string; title: string; account: string; dateLabel: string; status: string; amount: number }[]; onOpen: (reference: string) => void }) {
  return (
    <div className="overflow-x-auto">
      <div className="grid min-w-[720px] grid-cols-[1.6fr_1fr_1fr_0.9fr_0.7fr] bg-[#f5f7fb] px-3 py-2 text-[11px] font-medium text-[#67758c]">
        <span>TRANSACTION</span><span>ACCOUNT</span><span>DATE</span><span>STATUS</span><span>AMOUNT</span>
      </div>
      {rows.length === 0 && <p className="px-3 py-6 text-sm text-[#67758c]">No activity yet</p>}
      {rows.map((row) => (
        <button key={row.reference} type="button" className="grid min-w-[720px] w-full grid-cols-[1.6fr_1fr_1fr_0.9fr_0.7fr] items-center border-b border-[#e3e8f0] px-3 py-4 text-left text-xs" onClick={() => onOpen(row.reference)}>
          <span>{row.title}</span>
          <span>{row.account}</span>
          <span>{row.dateLabel}</span>
          <Status status={row.status} />
          <span className={row.amount >= 0 ? 'text-[#16816b]' : ''}>{money(row.amount, true)}</span>
        </button>
      ))}
    </div>
  )
}

export function Status({ status }: { status: string }) {
  const complete = status === 'Completed' || status === 'Active'
  return <span className={`inline-flex h-6 w-fit items-center rounded-lg px-2 text-[11px] font-medium ${complete ? 'bg-[#eaf7f1] text-[#16816b]' : 'bg-[#fbf4de] text-[#896b24]'}`}>{status}</span>
}
