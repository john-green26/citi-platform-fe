import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Shell } from '@/components/Shell'
import { SummaryStrip, Status } from '@/pages/OverviewPage'
import { adminApi, type Bond, type Holding, type Stock } from '@/lib/admin'
import { money } from '@/lib/format'
import { quantityLabel } from '@/lib/portal'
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

  const activity = featured
    ? data.transactions.filter((row) => row.investment === featured.name || row.account === featured.accountLabel || row.investment === featured.accountLabel)
    : []
  return (
    <Shell
      crumb={featured ? 'Investments / Investment details' : 'Your investments'}
      title={featured ? featured.name : 'Your investments'}
      subtitle={featured ? `${featured.accountLabel} · ${featured.status}` : 'Explore your trading, bond and term deposit accounts.'}
      actions={featured ? <Link to={`/assets/${featured.key}`} className="inline-flex h-11 items-center rounded-lg bg-[#2458dc] px-4 text-sm font-medium text-white">View asset</Link> : undefined}
    >
      {featured ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
              ['Current value', money(featured.currentValue), featured.mask || 'Recorded account'],
              ['Initial investment', money(featured.invested), 'Investment cost'],
              [featured.profitLabel || 'Capital appreciation', money(featured.profit), 'Growth to date'],
              ['Allocation', `${featured.weight.toFixed(1)}%`, 'Of invested account value'],
            ].map(([label, value, note]) => (
              <section key={label} className="rounded-xl border border-[#e3e8f0] bg-white p-6">
                <p className="text-sm font-medium">{label}</p>
                <p className="mt-3 text-[28px] leading-[39px] font-semibold">{value}</p>
                <p className="mt-2 text-xs text-[#67758c]">{note}</p>
              </section>
            ))}
          </div>
          <div className="mt-8 grid gap-6 xl:grid-cols-2">
            <section className="rounded-xl border border-[#e3e8f0] bg-white p-6">
              <h2 className="font-display text-xl">Investment information</h2>
              <dl className="mt-4">
                <Info label="Investment ID" value={featured.key.toUpperCase()} />
                <Info label="Asset" value={featured.name} />
                <Info label="Category" value={featured.category} />
                <Info label="Income treatment" value="Paid to cash account" />
                <Info label="Account status" value={featured.status} />
              </dl>
            </section>
            <section className="rounded-xl border border-[#e3e8f0] bg-white p-6">
              <h2 className="font-display text-xl">Investment activity</h2>
              <div className="mt-4 overflow-x-auto">
                <div className="min-w-[480px]">
                  <div className="grid grid-cols-4 bg-[#f5f7fb] text-[11px] font-medium text-[#67758c]">
                    {['DATE', 'ACTIVITY', 'AMOUNT', 'STATUS'].map((label) => <span key={label} className="px-3 py-2">{label}</span>)}
                  </div>
                  {activity.length === 0 && <p className="px-3 py-6 text-sm text-[#67758c]">No activity recorded on this account yet.</p>}
                  {activity.map((row) => (
                    <Link key={row.reference} to={`/transactions/${encodeURIComponent(row.reference)}`} className="grid grid-cols-4 items-center border-b border-[#e3e8f0] py-3 text-xs">
                      <span className="px-3">{row.dateLabel}</span>
                      <span className="px-3">{row.title}</span>
                      <span className="px-3">{money(row.amount, true)}</span>
                      <span className="px-3">{row.status}</span>
                    </Link>
                  ))}
                </div>
              </div>
            </section>
          </div>
          <section className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#e3e8f0] bg-white p-6">
            <div>
              <h2 className="text-base font-semibold">Investment documents</h2>
              <p className="mt-2 text-sm text-[#67758c]">Your statement and account confirmation are available in Documents.</p>
            </div>
            <Link to="/documents" className="inline-flex h-11 items-center rounded-lg border border-[#e3e8f0] bg-white px-4 text-sm font-medium text-[#2458dc]">View documents</Link>
          </section>
        </>
      ) : (
      <SummaryStrip summary={data.account.summary} />
      )}
      <div className="mt-8 flex flex-wrap gap-2">
        {filters.map((filter) => (
          <Link key={filter.key} to={filter.to} className={`rounded-lg px-4 py-2 text-sm ${focus === filter.key || (featured && filter.key === featured.key) ? 'bg-[#edf3ff] text-[#2458dc]' : 'bg-white text-[#67758c]'}`}>
            {filter.label}
          </Link>
        ))}
      </div>
      {(focus === 'bonds' || focus === 'stocks') && <MarketList key={focus} kind={focus} />}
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
        <p className="mt-4 text-xs text-[#67758c]">Values and holdings are illustrative. This screen is a visual design concept.</p>
      </section>
    </Shell>
  )
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-[#e3e8f0] py-3 text-sm last:border-0">
      <dt className="text-[#67758c]">{label}</dt>
      <dd className="font-medium">{value}</dd>
    </div>
  )
}

function MarketList({ kind }: { kind: 'bonds' | 'stocks' }) {
  const [items, setItems] = useState<Array<Bond | Stock>>([])
  const [holdings, setHoldings] = useState<Holding[]>([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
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
      .finally(() => {
        if (live) setLoading(false)
      })
    return () => { live = false }
  }, [kind])
  return (
    <section className="mt-6 rounded-xl border border-[#e3e8f0] bg-white p-6">
      <h2 className="font-display text-xl">{kind === 'bonds' ? 'Available bonds' : 'Available stocks'}</h2>
      <p className="text-xs text-[#67758c]">Read-only. Your account team records purchases.</p>
      {loading && <p className="mt-4 text-sm text-[#67758c]">Loading…</p>}
      {error && <p className="mt-3 text-sm text-[#896b24]" role="alert">{error}</p>}
      {!loading && !error && items.length === 0 && <p className="mt-4 text-sm text-[#67758c]">No data to display</p>}
      <ul className="mt-4 divide-y divide-[#e3e8f0] text-sm">
        {items.map((item) => (
          <li key={'bondId' in item ? item.bondId : item.stockId} className="flex justify-between gap-4 py-3">
            <span>{'code' in item ? `${item.name} · ${item.code}` : `${item.companyName} · ${item.symbol}`}</span>
            <span>{'availableQuantity' in item ? `${money(item.currentPrice)} · ${quantityLabel(item.availableQuantity)}` : money(item.faceValue)}</span>
          </li>
        ))}
      </ul>
      <h3 className="mt-6 font-display text-lg">Your holdings</h3>
      {!loading && !error && holdings.length === 0 ? <p className="mt-2 text-sm text-[#67758c]">No data to display</p> : (
        <ul className="mt-2 space-y-2 text-sm">
          {holdings.map((row) => <li key={row.holdingId}>{row.units} units · {money(row.amount)} · {row.status}</li>)}
        </ul>
      )}
    </section>
  )
}
