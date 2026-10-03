import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Shell } from '@/components/Shell'
import { SummaryStrip, Status } from '@/pages/OverviewPage'
import { adminApi, type Bond, type Holding, type Stock } from '@/lib/admin'
import { money } from '@/lib/format'
import { useWealth } from '@/wealth'

const filters = [
  { key: 'all', label: 'All accounts', to: '/investments' },
  { key: 'trading', label: 'Trading', to: '/investments/trading' },
  { key: 'bonds', label: 'Bonds', to: '/investments/bonds' },
  { key: 'stocks', label: 'Stocks', to: '/investments/stocks' },
  { key: 'deposits', label: 'Term deposits', to: '/investments/deposits' },
]

export function InvestmentsPage() {
  const { focus = 'all' } = useParams()
  const { data } = useWealth()
  const [query, setQuery] = useState('')
  if (!data) return null
  const featured = data.portfolio.investments.find((item) => item.key === focus) ?? null
  const rows = data.portfolio.investments.filter((item) => {
    const matchesFocus = focus === 'all' || item.key === focus
    const haystack = `${item.accountLabel} ${item.category}`.toLowerCase()
    return matchesFocus && haystack.includes(query.trim().toLowerCase())
  })

  return (
    <Shell crumb="Your investments" title="Your investments" subtitle="Trading, bonds, and term deposits recorded on your account.">
      <SummaryStrip summary={data.account.summary} />
      <div className="mt-8 flex flex-wrap gap-2">
        {filters.map((filter) => (
          <Link key={filter.key} to={filter.to} className={`rounded-lg px-4 py-2 text-sm ${focus === filter.key ? 'bg-[#edf3ff] text-[#2458dc]' : 'bg-white text-[#67758c]'}`}>
            {filter.label}
          </Link>
        ))}
      </div>
      {featured && (
        <section className="mt-6 rounded-xl border border-[#e3e8f0] bg-white p-6">
          <p className="text-sm text-[#67758c]">{featured.name}</p>
          <p className="mt-2 font-display text-[32px] leading-[45px]">{money(featured.currentValue)}</p>
          <p className="mt-1 text-xs text-[#67758c]">Current account value</p>
          <div className="mt-6 grid gap-6 sm:grid-cols-2">
            <div>
              <p className="text-xs text-[#67758c]">Amount invested</p>
              <p className="mt-1 text-lg">{money(featured.invested)}</p>
            </div>
            <div>
              <p className="text-xs text-[#67758c]">{featured.profitLabel}</p>
              <p className="mt-1 text-lg text-[#16816b]">{money(featured.profit)}</p>
            </div>
          </div>
          <p className="mt-4 text-xs text-[#67758c]">
            {featured.currentValue === 0 ? 'No balance recorded on this account yet.' : 'This balance is the amount recorded on your account. It is read-only.'}
          </p>
        </section>
      )}
      {(focus === 'bonds' || focus === 'stocks') && <MarketList kind={focus} />}
      <section className="mt-6 rounded-xl border border-[#e3e8f0] bg-white p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-xl">Investment overview</h2>
            <p className="text-xs text-[#67758c]">Account values shown in your base currency, GBP</p>
          </div>
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search accounts" className="h-10 rounded-lg border border-[#e3e8f0] px-3 text-sm" />
        </div>
        <div className="mt-4 overflow-x-auto">
          <div className="grid min-w-[760px] grid-cols-[1.4fr_1fr_0.8fr_0.9fr_0.6fr_0.6fr] bg-[#f5f7fb] px-3 py-2 text-[11px] font-medium text-[#67758c]">
            <span>ACCOUNT</span><span>CATEGORY</span><span>INVESTED</span><span>CURRENT VALUE</span><span>WEIGHT</span><span>STATUS</span>
          </div>
          {rows.length === 0 && <p className="px-3 py-6 text-sm text-[#67758c]">No data to display</p>}
          {rows.map((row) => (
            <div key={row.key} className="grid min-w-[760px] grid-cols-[1.4fr_1fr_0.8fr_0.9fr_0.6fr_0.6fr] items-center border-b border-[#e3e8f0] px-3 py-4 text-xs">
              <span>{row.accountLabel}</span>
              <span>{row.category}</span>
              <span>{money(row.invested)}</span>
              <span>{money(row.currentValue)}</span>
              <span>{row.weight.toFixed(1)}%</span>
              <Status status={row.status} />
            </div>
          ))}
        </div>
        <p className="mt-4 text-xs text-[#67758c]">Values are the balances recorded on your accounts.</p>
      </section>
    </Shell>
  )
}

function MarketList({ kind }: { kind: 'bonds' | 'stocks' }) {
  const [items, setItems] = useState<Array<Bond | Stock>>([])
  const [holdings, setHoldings] = useState<Holding[]>([])
  const [error, setError] = useState('')
  useEffect(() => {
    let live = true
    const load = kind === 'bonds' ? adminApi.bonds() : adminApi.stocks()
    load
      .then((result) => {
        if (!live) return
        setItems(result.items)
        setHoldings(result.holdings)
      })
      .catch((cause: unknown) => {
        if (live) setError(cause instanceof Error ? cause.message : 'Unable to load this list.')
      })
    return () => { live = false }
  }, [kind])
  return (
    <section className="mt-6 rounded-xl border border-[#e3e8f0] bg-white p-6">
      <h2 className="font-display text-xl">{kind === 'bonds' ? 'Available bonds' : 'Available stocks'}</h2>
      <p className="text-xs text-[#67758c]">Read-only. Your account team records purchases.</p>
      {error && <p className="mt-3 text-sm text-[#896b24]">{error}</p>}
      {!error && items.length === 0 && <p className="mt-4 text-sm text-[#67758c]">No data to display</p>}
      <ul className="mt-4 divide-y divide-[#e3e8f0] text-sm">
        {items.map((item) => (
          <li key={'bondId' in item ? item.bondId : item.stockId} className="flex justify-between gap-4 py-3">
            <span>{'code' in item ? `${item.name} · ${item.code}` : `${item.companyName} · ${item.symbol}`}</span>
            <span>{money('faceValue' in item ? item.faceValue : item.currentPrice)}</span>
          </li>
        ))}
      </ul>
      <h3 className="mt-6 font-display text-lg">Your holdings</h3>
      {holdings.length === 0 ? <p className="mt-2 text-sm text-[#67758c]">No data to display</p> : (
        <ul className="mt-2 space-y-2 text-sm">
          {holdings.map((row) => <li key={row.holdingId}>{row.units} units · {money(row.amount)} · {row.status}</li>)}
        </ul>
      )}
    </section>
  )
}
