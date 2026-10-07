import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AllocationDonut, PerformanceChart } from '@/components/Charts'
import { FigmaIcon, type FigmaIconName } from '@/components/FigmaIcon'
import { Shell } from '@/components/Shell'
import { money, moneyWhole } from '@/lib/format'
import { isSettledStatus, statusLabel, summaryBuckets } from '@/lib/portal'
import { useWealth } from '@/wealth-context'

export function OverviewPage() {
  const { data, setOverlay } = useWealth()
  const [period, setPeriod] = useState<'1M' | '6M' | 'YTD'>('6M')
  const [activeSlice, setActiveSlice] = useState('')
  if (!data) return null
  const summary = data.account.summary
  const empty = summary.currentBalance === 0 && data.transactions.length === 0
  const recent = data.transactions.filter((row) => row.recent).slice(0, 3)
  const deposits = data.transactions.filter((row) => row.deposit)
  const name = data.account.firstName
  const groups = summaryBuckets(data.portfolio.investments)
  const cards = [
    { key: 'total', name: 'Invested total', value: summary.activelyInvested, note: 'Portfolio growth', amount: summary.growthToDate, to: '/portfolio', action: 'View portfolio' },
    ...groups.map((group) => ({
      key: group.key,
      name: group.name,
      value: group.value,
      note: group.note,
      amount: group.profit,
      to: `/investments/${group.key}`,
      action: 'View holdings',
    })),
  ]

  return (
    <Shell
      crumb={empty ? `Welcome, ${name}` : 'Portfolio overview'}
      title={empty ? `Welcome, ${name}` : 'Portfolio overview'}
      subtitle={empty ? (data.session.role === 'ADMIN' ? 'Your account is ready.' : 'Your account is ready. Contact your account manager when you want to add funds.') : (
        <>
          <span className="lg:hidden">Welcome back, {name}</span>
          <span className="hidden lg:inline">Welcome back, {name}. Here’s your wealth at a glance.</span>
        </>
      )}
      actions={
        <div className="hidden items-center gap-4 lg:flex">
          {data.session.role === 'ADMIN' && (
            <>
              <Link to="/admin/funds/add?mode=withdrawal" className="flex h-11 items-center justify-center rounded-lg border border-[#e3e8f0] bg-white px-4 text-sm font-medium text-[#2458dc]">Withdraw</Link>
              <Link to="/admin/funds/add" className="flex h-11 items-center justify-center rounded-lg bg-[#2458dc] px-4 text-sm font-medium text-white">Add funds</Link>
            </>
          )}
        </div>
      }
    >
      <div className="flex flex-col gap-7 lg:hidden">
        <section className="flex flex-col gap-3 rounded-xl border border-[#e3e8f0] bg-white px-5 py-6">
          <p className="text-xs text-[#67758c]">Current balance</p>
          <p className="font-display text-[32px] leading-[45px] font-semibold">{money(summary.currentBalance)}</p>
          <BalanceRow label="Actively invested" value={money(summary.activelyInvested)} />
          <BalanceRow label="Growth to date" value={money(summary.growthToDate)} green={summary.growthToDate > 0} />
          <BalanceRow label="Projected returns" value={money(summary.projectedReturns)} green={summary.projectedReturns > 0} />
          <p className="text-xs text-[#67758c]">Available cash: {money(summary.availableCash)}</p>
        </section>
        {data.session.role === 'ADMIN' ? (
          <div className="grid grid-cols-2 gap-3">
            <Link to="/admin/funds/add" className="flex h-11 items-center justify-center gap-2 rounded-lg bg-[#2458dc] text-sm font-medium text-white">
              <FigmaIcon name="plus" />
              Add funds
            </Link>
            <Link to="/admin/funds/add?mode=withdrawal" className="flex h-11 items-center justify-center gap-2 rounded-lg border border-[#e3e8f0] bg-white text-sm font-medium text-[#2458dc]">
              <FigmaIcon name="up20" />
              Withdraw
            </Link>
          </div>
        ) : (
          <Link to="/funds" className="flex h-11 items-center justify-center rounded-lg border border-[#e3e8f0] bg-white text-sm font-medium text-[#2458dc]">Contact your account manager</Link>
        )}
        {!empty && (
          <section className="rounded-xl border border-[#e3e8f0] bg-white p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-base leading-[22px] font-semibold">Performance</h2>
              <div className="flex">
                {(['1M', '6M', 'YTD'] as const).map((item) => (
                  <button key={item} type="button" className={`h-[30px] w-11 rounded-lg text-[11px] font-medium ${period === item ? 'bg-[#edf3ff] text-[#67758c]' : 'text-[#67758c]'}`} onClick={() => setPeriod(item)}>
                    {item}
                  </button>
                ))}
              </div>
            </div>
            <div className="mt-4">
              <PerformanceChart points={data.portfolio.performance[period]} onExplore={() => setOverlay({ type: 'performance' })} />
            </div>
          </section>
        )}
        <section className="flex flex-col gap-4">
          <h2 className="text-base leading-[22px] font-semibold">Your investments</h2>
          {cards.map((card) => (
            <Link key={card.key} to={card.to} className="flex h-[164px] flex-col gap-3 rounded-xl border border-[#e3e8f0] bg-white p-5">
              <span className="flex h-6 items-center gap-2 text-[13px] text-[#67758c]">
                <FigmaIcon name={cardIcon(card.key)} />
                {card.name}
              </span>
              <span className="flex items-center justify-between">
                <span className="text-[22px] leading-[31px] font-semibold">{moneyWhole(card.value)}</span>
                <span className="text-right text-[#16816b]">
                  <span className="block text-xs">{card.note}</span>
                  <span className="block text-sm font-medium">{money(card.amount)}</span>
                </span>
              </span>
              <span className="flex items-center gap-2 text-xs font-medium text-[#2458dc]">
                <FigmaIcon name="arrowAction" />
                {card.action}
              </span>
            </Link>
          ))}
        </section>
        {!empty && recent[0] && (
          <section className="rounded-xl border border-[#e3e8f0] bg-white px-5 py-6">
            <h2 className="text-base leading-[22px] font-semibold">Latest activity</h2>
            <button type="button" className="mt-4 flex w-full items-center gap-2 text-left" onClick={() => setOverlay({ type: 'transaction', reference: recent[0].reference })}>
              <span className="flex size-7 items-center justify-center rounded-lg bg-[#edf3ff]">
                <FigmaIcon name={transactionIcon(recent[0].icon)} />
              </span>
              <span className="text-xs">{recent[0].title}</span>
              <span className="ml-auto text-sm text-[#16816b]">{money(recent[0].amount, true)}</span>
            </button>
            <p className="mt-3 text-[11px] leading-[15px] font-medium text-[#67758c]">{recent[0].dateLabel} · {recent[0].status}</p>
          </section>
        )}
      </div>

      <div className="hidden lg:block">
        <SummaryStrip summary={summary} />
        <div className="mt-8 grid grid-cols-4 gap-6">
          {cards.map((card) => (
            <Link key={card.key} to={card.to} className="flex h-[212px] flex-col gap-3 rounded-xl border border-[#e3e8f0] bg-white p-6">
              <span className="flex h-6 items-center gap-2 text-sm font-medium">
                <FigmaIcon name={cardIcon(card.key)} />
                {card.name}
              </span>
              <p className="text-[28px] leading-[39px] font-semibold">{money(card.value)}</p>
              <p className="text-xs text-[#16816b]">{card.note}: {money(card.amount)}</p>
              <span className="mt-auto flex h-8 items-center gap-2 text-sm font-medium text-[#2458dc]">
                <FigmaIcon name="arrowAction" />
                {card.action}
              </span>
            </Link>
          ))}
        </div>
        {empty ? (
          <section className="mt-8 rounded-xl border border-[#e3e8f0] bg-white px-6 py-14 text-center">
            <h2 className="font-display text-[32px] leading-[45px]">Your next chapter starts here</h2>
            <p className="mx-auto mt-3 max-w-xl text-sm text-[#67758c]">Your balances and activity will appear here.</p>
            <Link to={data.session.role === 'ADMIN' ? '/admin/funds/add' : '/funds'} className="mt-6 inline-flex h-11 items-center rounded-lg bg-[#2458dc] px-4 text-sm font-medium text-white">{data.session.role === 'ADMIN' ? 'Add funds' : 'Contact your account manager'}</Link>
            <p className="mt-4 text-xs text-[#67758c]">Your account manager arranges deposits. This portal shows the result.</p>
          </section>
        ) : (
          <section className="mt-8 grid grid-cols-[minmax(0,728fr)_minmax(280px,392fr)] gap-6">
            <div className="flex h-[310px] flex-col gap-3 rounded-xl border border-[#e3e8f0] bg-white p-6">
              <div className="flex items-start gap-4">
                <div>
                  <h2 className="font-display text-xl leading-7">Portfolio performance</h2>
                  <p className="text-xs text-[#67758c]">Value over time, including cash</p>
                </div>
                <div className="ml-auto flex">
                  {(['1M', '6M', 'YTD'] as const).map((item) => (
                    <button key={item} type="button" className={`h-8 w-[52px] rounded-lg text-xs ${period === item ? 'bg-[#edf3ff] text-[#2458dc]' : 'text-[#67758c]'}`} onClick={() => setPeriod(item)}>
                      {item}
                    </button>
                  ))}
                </div>
              </div>
              <PerformanceChart points={data.portfolio.performance[period]} onExplore={() => setOverlay({ type: 'performance' })} />
              <p className="flex items-center gap-2 text-[11px] leading-[15px] font-medium text-[#67758c]">
                <span className="size-[7px] bg-[#2458dc]" /> Portfolio value
              </p>
            </div>
            <div className="flex h-[310px] flex-col gap-3 rounded-xl border border-[#e3e8f0] bg-white p-6">
              <div>
                <h2 className="font-display text-xl leading-7">Asset allocation</h2>
                <p className="text-xs text-[#67758c]">{data.portfolio.allocationScope || 'Nonzero balances, including cash, as a share of total portfolio value'}</p>
              </div>
              <div className="flex h-40 items-center gap-3">
                <div className="relative size-[132px] shrink-0">
                  <AllocationDonut
                    slices={data.portfolio.allocation}
                    active={activeSlice}
                    onHover={setActiveSlice}
                    onSelect={(key) => setOverlay({ type: 'allocation', key })}
                  />
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                    <span className="font-display text-xl leading-7">{data.portfolio.allocation.length}</span>
                    <span className="text-[11px] font-medium text-[#67758c]">balances</span>
                  </div>
                </div>
                <div className="flex flex-1 flex-col gap-2">
                  {data.portfolio.allocation.map((slice) => (
                    <button key={slice.key} type="button" className="flex h-8 items-center gap-2 rounded-lg px-1 text-xs" onMouseEnter={() => setActiveSlice(slice.key)} onMouseLeave={() => setActiveSlice('')} onClick={() => setOverlay({ type: 'allocation', key: slice.key })}>
                      <span className="size-2" style={{ background: slice.color }} />
                      <span className="text-[#67758c]">{slice.label}</span>
                      <span className="ml-auto">{moneyWhole(slice.value)}</span>
                    </button>
                  ))}
                </div>
              </div>
              <p className="text-[11px] leading-[15px] font-medium text-[#67758c]">Hover to explore · Click for details</p>
            </div>
          </section>
        )}
        {!empty && (
          <section className="mt-8 flex flex-col gap-5 rounded-xl border border-[#e3e8f0] bg-white px-6 py-8">
            <div className="flex items-start gap-4">
              <h2 className="font-display text-xl leading-7">Recent activity</h2>
              <Link to="/transactions" className="ml-auto text-sm font-medium text-[#2458dc]">View all</Link>
            </div>
            <ActivityTable rows={recent} onOpen={(reference) => setOverlay({ type: 'transaction', reference })} />
          </section>
        )}
        <section className="mt-8 flex flex-col gap-5 rounded-xl border border-[#e3e8f0] bg-white px-6 py-8">
          <div className="flex items-start gap-2">
            <h2 className="font-display text-xl leading-7">Deposits</h2>
            {empty ? <span className="ml-auto rounded-lg bg-[#f5f7fb] px-2 py-1 text-[11px] font-medium text-[#67758c]">No investment</span> : (
              <Link to="/funding" className="ml-auto flex h-8 items-center gap-2 text-sm font-medium text-[#2458dc]">
                <FigmaIcon name="arrowAction" />
                View deposits
              </Link>
            )}
          </div>
          <div className="overflow-x-auto">
            <div className="grid min-w-[720px] grid-cols-[360fr_200fr_260fr_156fr_120fr] bg-[#f5f7fb] text-[11px] font-medium text-[#67758c]">
              {['TRANSACTION', 'DATE', 'INVESTMENT', 'AMOUNT', 'STATUS'].map((label) => (
                <span key={label} className="flex h-7 items-center pl-2.5">{label}</span>
              ))}
            </div>
            {deposits.length === 0 ? (
              <p className="px-2.5 py-3 text-xs">No data to display</p>
            ) : deposits.map((row) => (
              <button key={row.reference} type="button" className="grid min-w-[720px] w-full grid-cols-[360fr_200fr_260fr_156fr_120fr] items-center py-3.5 text-left text-xs" onClick={() => setOverlay({ type: 'transaction', reference: row.reference })}>
                <span className="flex items-center gap-2.5 pl-2.5">
                  <span className="flex size-7 items-center justify-center rounded-lg bg-[#edf3ff]"><FigmaIcon name={transactionIcon(row.icon)} /></span>
                  {row.title}
                </span>
                <span className="pl-2.5">{row.dateLabel}</span>
                <span className="pl-2.5 text-[#67758c]">{row.investment === 'No investment · Cash' ? 'No investment · Cash account' : row.investment}</span>
                <span className="pl-2.5 text-[#16816b]">{money(row.amount, true)}</span>
                <Status status={row.status} />
              </button>
            ))}
          </div>
        </section>
      </div>
    </Shell>
  )
}

function transactionIcon(icon: string): FigmaIconName {
  if (icon === 'up') return 'up'
  if (icon === 'chart') return 'chartSm'
  return 'bankSm'
}

function cardIcon(key: string): FigmaIconName {
  if (key === 'bonds') return 'bond'
  if (key === 'deposits') return 'bank'
  return 'chart'
}

function BalanceRow({ label, value, green = false }: { label: string; value: string; green?: boolean }) {
  return (
    <div className="flex items-start gap-2 text-xs">
      <span className="text-[#67758c]">{label}</span>
      <span className="h-px flex-1" />
      <span className={green ? 'text-[#16816b]' : ''}>{value}</span>
    </div>
  )
}

export function SummaryStrip({ summary, className = '' }: { summary: { currentBalance: number; activelyInvested: number; growthToDate: number; projectedReturns: number; availableCash: number }; className?: string }) {
  const items = [
    ['Current balance', money(summary.currentBalance), false],
    ['Actively invested', money(summary.activelyInvested), false],
    ['Growth to date', money(summary.growthToDate), summary.growthToDate > 0],
    ['Projected returns', money(summary.projectedReturns), summary.projectedReturns > 0],
  ] as const
  return (
    <div className={`hidden gap-6 lg:grid lg:grid-cols-2 xl:grid-cols-4 ${className}`}>
      {items.map(([label, value, green]) => (
        <div key={label} className="flex h-[88px] flex-col justify-center gap-2 py-3">
          <p className="text-xs leading-[17px] text-[#67758c]">{label}</p>
          <p className={`text-[26px] leading-9 font-semibold ${green ? 'text-[#16816b]' : ''}`}>{value}</p>
        </div>
      ))}
    </div>
  )
}

export function ActivityTable({ rows, onOpen }: { rows: { reference: string; title: string; account: string; dateLabel: string; status: string; amount: number; icon?: string }[]; onOpen: (reference: string) => void }) {
  return (
    <div className="overflow-x-auto">
      <div className="grid min-w-[720px] grid-cols-[396fr_200fr_200fr_180fr_120fr] bg-[#f5f7fb] text-[11px] leading-[15px] font-medium text-[#67758c]">
        <span className="flex h-8 items-center pl-3">TRANSACTION</span>
        <span className="flex h-8 items-center">ACCOUNT</span>
        <span className="flex h-8 items-center">DATE</span>
        <span className="flex h-8 items-center">STATUS</span>
        <span className="flex h-8 items-center">AMOUNT</span>
      </div>
      {rows.length === 0 && <p className="px-3 py-6 text-sm text-[#67758c]">No activity yet</p>}
      {rows.map((row) => (
        <button key={row.reference} type="button" className="grid min-w-[720px] h-14 w-full grid-cols-[396fr_200fr_200fr_180fr_120fr] items-center border-b border-[#e3e8f0] text-left text-xs" onClick={() => onOpen(row.reference)}>
          <span className="flex items-center gap-2.5 pl-3">
            <span className="flex size-7 items-center justify-center rounded-lg bg-[#edf3ff]">
              <FigmaIcon name={transactionIcon(row.icon ?? 'bank')} />
            </span>
            {row.title}
          </span>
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
  const complete = isSettledStatus(status)
  return <span className={`inline-flex h-6 w-fit items-center rounded-lg px-2 text-[11px] leading-[15px] font-medium ${complete ? 'bg-[#eaf7f1] text-[#16816b]' : 'bg-[#fbf4de] text-[#896b24]'}`}>{statusLabel(status)}</span>
}
