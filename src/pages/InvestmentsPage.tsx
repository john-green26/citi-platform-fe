import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { FigmaIcon } from '@/components/FigmaIcon'
import { RecordPager } from '@/components/RecordPager'
import { Shell } from '@/components/Shell'
import { SummaryStrip, Status } from '@/pages/OverviewPage'
import { adminApi, type Bond, type Holding, type Stock } from '@/lib/admin'
import { ApiError, api, type Investment } from '@/lib/api'
import { money } from '@/lib/format'
import { canonicalBucket, heldAssetKind, holdingPath, LIST_LIMIT, performanceLabel, productPosition, quantityLabel, routeMissing, shareLabel, statusLabel, type ListShape } from '@/lib/portal'
import { ContactManager } from '@/components/AccountAlert'
import { useWealth } from '@/wealth-context'

const filters = [
  { key: 'all', label: 'All accounts', to: '/investments' },
  { key: 'trading', label: 'Trading', to: '/investments/trading' },
  { key: 'bonds', label: 'Bonds', to: '/investments/bonds' },
  { key: 'stocks', label: 'Stocks', to: '/investments/stocks' },
  { key: 'deposits', label: 'Term deposits', to: '/investments/deposits' },
]

const categoryFilters = new Set(['all', 'trading', 'bonds', 'stocks', 'deposits'])

export function InvestmentsPage() {
  const { focus = 'all' } = useParams()
  const { data } = useWealth()
  const [query, setQuery] = useState('')
  const [skip, setSkip] = useState(0)
  const [remote, setRemote] = useState<Investment[]>([])
  const [meta, setMeta] = useState<{ count: number; total: number | null; limit: number } | null>(null)
  const [listError, setListError] = useState('')
  const [opened, setOpened] = useState<Investment | null>(null)
  const [openError, setOpenError] = useState('')
  const [errorFocus, setErrorFocus] = useState('')
  const [loadedFocus, setLoadedFocus] = useState('')
  const shape = useRef<ListShape>('array')

  useEffect(() => {
    if (!data || data.session.role === 'ADMIN') return
    let live = true
    api.investments(skip, shape.current)
      .then((list) => {
        if (!live) return
        shape.current = list.shape
        const known = new Map(data.portfolio.investments.map((item) => [item.key, item]))
        setRemote(list.items.map((item) => known.get(item.key) ?? item))
        setMeta({ count: list.items.length, total: list.total, limit: list.limit })
        setListError('')
      })
      .catch((cause: unknown) => {
        if (live) setListError(cause instanceof Error ? cause.message : 'Unable to load investments.')
      })
    return () => { live = false }
  }, [data, skip])

  useEffect(() => {
    if (!data || focus === 'all' || heldAssetKind(focus)) return
    let live = true
    const settle = (message: string, row: Investment | null) => {
      setOpened(row)
      setOpenError(message)
      setErrorFocus(focus)
    }
    api.investment(focus)
      .then((row) => { if (live) settle('', row) })
      .catch((cause: unknown) => {
        if (!live) return
        const known = data.portfolio.investments.find((item) => item.key === focus) ?? null
        const status = cause instanceof ApiError ? cause.status : 0
        const message = cause instanceof Error ? cause.message : 'Unable to open this investment.'
        if (status === 429) {
          settle(message, known)
          return
        }
        if (cause instanceof ApiError && routeMissing(status, message)) {
          settle(known ? '' : 'This investment is not on your account.', known)
          return
        }
        if (known && data.session.role === 'ADMIN') {
          settle('', known)
          return
        }
        if (!known && categoryFilters.has(focus)) {
          settle('', null)
          return
        }
        settle(message, null)
      })
      .finally(() => { if (live) setLoadedFocus(focus) })
    return () => { live = false }
  }, [data, focus])

  if (!data) return null
  if (heldAssetKind(focus)) return <Navigate to={holdingPath(focus)} replace />
  const portfolio = data.portfolio.investments
  const source = remote.length > 0 || skip > 0 ? remote : portfolio
  const matched = opened?.key === focus ? opened : null
  const knownNow = data?.portfolio.investments.some((item) => item.key === focus) ?? false
  const opening = Boolean(data) && focus !== 'all' && loadedFocus !== focus && !matched && !knownNow
  const visibleError = errorFocus === focus ? openError : ''
  const featured = focus === 'all' ? null : (matched ?? (opening ? null : source.find((item) => item.key === focus) ?? null))
  const rows = source.filter((item) => {
    const bucket = canonicalBucket(item).id
    const matchesFocus = focus === 'all' || item.key === focus || bucket === focus || Boolean(featured && item.key === featured.key)
    const haystack = `${item.accountLabel} ${item.category} ${item.name}`.toLowerCase()
    return matchesFocus && haystack.includes(query.trim().toLowerCase())
  })

  const position = featured
    ? productPosition(featured, featured.holdings ?? [], data.account.summary.activelyInvested, data.account.summary.currentBalance, featured.holdingTotal ?? 0)
    : null
  const holdings = featured?.holdings ?? []
  const payloadActivity = featured?.activity ?? []
  const activity = payloadActivity.length > 0
    ? payloadActivity
    : featured
      ? data.transactions.filter((row) => row.investment === featured.name || row.account === featured.accountLabel || row.investment === featured.accountLabel)
      : []
  return (
    <Shell
      crumb={featured ? 'Investments / Investment details' : 'Your investments'}
      title={featured ? featured.name : 'Your investments'}
      subtitle={featured ? `${featured.accountLabel} · ${featured.status}` : 'Explore your trading, bond and term deposit accounts.'}
      back={featured ? { to: '/investments', label: '←  Back to investments' } : undefined}
      actions={featured
        ? <Link to={`/assets/${featured.key}`} className="inline-flex h-11 items-center rounded-lg bg-[#2458dc] px-4 text-sm font-medium text-white">View asset</Link>
        : data.session.role === 'ADMIN'
          ? <Link to="/admin/funds/add" className="inline-flex h-11 items-center gap-2 rounded-lg bg-[#2458dc] px-4 text-sm font-medium text-white"><FigmaIcon name="plus" />Add funds</Link>
          : undefined}
    >
      {opening && !featured && <p className="mb-6 text-sm text-[#67758c]">Loading the investment.</p>}
      {featured ? (
        <>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
            {[
              ['Current value', money(position?.currentValue ?? featured.currentValue), featured.mask || 'Recorded account'],
              ['Initial investment', money(position?.invested ?? featured.invested), 'Investment cost'],
              [performanceLabel(featured), money(featured.profit), 'Growth to date'],
              ['Allocation', shareLabel(position?.weight ?? featured.weight, data.account.summary.activelyInvested), 'Of invested account value'],
            ].map(([label, value, note]) => (
              <section key={label} className="min-w-0 rounded-xl border border-[#e3e8f0] bg-white p-4 sm:p-6">
                <p className="flex items-center text-xs font-medium sm:text-sm">{label}</p>
                <p className="mt-2 text-[20px] leading-7 font-semibold break-words sm:mt-3 sm:text-[28px] sm:leading-[39px]">{value}</p>
                <p className="mt-2 text-xs text-[#67758c]">{note}</p>
              </section>
            ))}
          </div>
          <section className="mt-8 rounded-xl border border-[#e3e8f0] bg-white p-6">
            <h2 className="font-display text-xl">Investment information</h2>
            <dl className="mt-4 grid gap-x-10 md:grid-cols-2">
              <Info label="Investment ID" value={featured.key.toUpperCase()} />
              <Info label="Asset" value={featured.name} />
              <Info label="Category" value={featured.category || 'Not recorded'} />
              <Info label="Share of portfolio" value={shareLabel(position?.portfolioShare ?? featured.portfolioShare, data.account.summary.currentBalance)} />
              <Info label="Income treatment" value="Paid to cash account" />
              <Info label="Account status" value={featured.status || 'Not recorded'} />
            </dl>
          </section>
          {holdings.length > 0 && (
            <section className="mt-6 min-w-0 rounded-xl border border-[#e3e8f0] bg-white p-6">
              <h2 className="font-display text-xl">Holdings</h2>
              <div className="mt-4 min-w-0 overflow-x-auto">
                <div className="min-w-[640px]">
                  <div className="grid grid-cols-[1.6fr_0.8fr_0.8fr_0.5fr] bg-[#f5f7fb] text-[11px] font-medium text-[#67758c]">
                    {['HOLDING', 'AMOUNT', 'STATUS', ''].map((label) => <span key={label || 'action'} className="px-3 py-2">{label}</span>)}
                  </div>
                  {holdings.map((row) => (
                    <div key={row.key || row.name} className="grid grid-cols-[1.6fr_0.8fr_0.8fr_0.5fr] items-center border-b border-[#e3e8f0] py-3 text-xs">
                      <span className="px-3 font-medium">{row.name}</span>
                      <span className="px-3">{money(row.amount)}</span>
                      <span className="px-3">{statusLabel(row.status) || 'Not recorded'}</span>
                      {row.key && row.key !== featured.key
                        ? <Link to={holdingPath(row.key)} className="px-3 font-medium text-[#2458dc]">View</Link>
                        : <span />}
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}
          <section className="mt-6 min-w-0 rounded-xl border border-[#e3e8f0] bg-white p-6">
            <h2 className="font-display text-xl">Investment activity</h2>
            <div className="mt-4 min-w-0 overflow-x-auto">
              <div className="min-w-[640px]">
                <div className="grid grid-cols-4 bg-[#f5f7fb] text-[11px] font-medium text-[#67758c]">
                  {['DATE', 'ACTIVITY', 'AMOUNT', 'STATUS'].map((label) => <span key={label} className="px-3 py-2">{label}</span>)}
                </div>
                {activity.length === 0 && <p className="px-3 py-6 text-sm text-[#67758c]">No activity recorded on this account yet.</p>}
                {activity.map((row) => (
                  <Link key={row.reference} to={`/transactions/${encodeURIComponent(row.reference)}`} className="grid grid-cols-4 items-center border-b border-[#e3e8f0] py-3 text-xs">
                    <span className="px-3">{row.dateLabel}</span>
                    <span className="px-3">{row.title}</span>
                    <span className="px-3">{money(row.amount, true)}</span>
                    <span className="px-3">{statusLabel(row.status)}</span>
                  </Link>
                ))}
              </div>
            </div>
          </section>
          <section className="mt-6 rounded-xl bg-[#edf3ff] p-6">
            <h2 className="text-base font-semibold">Investment documents</h2>
            <p className="mt-2 text-sm text-[#67758c]">Your statement and account confirmation are available in Documents.</p>
            <Link to="/documents" className="mt-4 inline-flex h-11 items-center rounded-lg border border-[#e3e8f0] bg-white px-4 text-sm font-medium text-[#2458dc]">View documents</Link>
          </section>
          {data.session.role !== 'ADMIN' && (
            <div className="mt-6">
              <ContactManager
                title="Investment allocation"
                body="Clients cannot request an investment allocation. Contact your account manager. This page shows the allocation already recorded on your account."
              />
            </div>
          )}
        </>
      ) : (
      <SummaryStrip summary={data.account.summary} />
      )}
      {!featured && (
      <>
      <div className="mt-8 flex flex-wrap gap-2">
        {filters.map((filter) => (
          <Link key={filter.key} to={filter.to} className={`rounded-lg px-4 py-2 text-sm ${focus === filter.key ? 'bg-[#edf3ff] text-[#2458dc]' : 'bg-white text-[#67758c]'}`}>
            {filter.label}
          </Link>
        ))}
      </div>
      {(focus === 'bonds' || focus === 'stocks') && <MarketList key={focus} kind={focus} />}
      <section className="mt-6 min-w-0 rounded-xl border border-[#e3e8f0] bg-white p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-xl">Investment overview</h2>
            <p className="text-xs text-[#67758c]">Account values shown in your base currency, GBP</p>
          </div>
          <label className="text-sm font-medium text-[#1b2846]">
            <span className="sr-only">Search investments</span>
            <input aria-label="Search investments" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search accounts" className="h-10 rounded-lg border border-[#e3e8f0] px-3 text-sm font-normal" />
          </label>
        </div>
        <div className="mt-4 min-w-0 overflow-x-auto">
          <div className="grid min-w-[760px] grid-cols-[1.4fr_1fr_0.8fr_0.9fr_0.6fr_0.6fr] bg-[#f5f7fb] px-3 py-2 text-[11px] font-medium text-[#67758c]">
            <span>ACCOUNT</span><span>CATEGORY</span><span>INVESTED</span><span>CURRENT VALUE</span><span>OF INVESTED</span><span>STATUS</span>
          </div>
          {rows.length === 0 && (
            <div className="px-3 py-6 text-sm text-[#67758c]">
              {query.trim() ? (
                <p>No investments match “{query.trim()}”. <button type="button" className="font-medium text-[#2458dc]" onClick={() => setQuery('')}>Clear search</button></p>
              ) : (
                <p>No investments on this account yet.</p>
              )}
            </div>
          )}
          {rows.map((row) => {
            const shown = productPosition(row, row.holdings ?? [], data.account.summary.activelyInvested, data.account.summary.currentBalance, row.holdingTotal ?? 0)
            return (
            <div key={row.key} className="grid min-w-[760px] grid-cols-[1.4fr_1fr_0.8fr_0.9fr_0.6fr_0.6fr] items-center border-b border-[#e3e8f0] px-3 py-4 text-xs">
              <Link to={holdingPath(row.key)} className="font-medium text-[#2458dc]">{row.accountLabel}</Link>
              <span>{row.category}</span>
              <span>{money(shown.invested)}</span>
              <span>{money(shown.currentValue)}</span>
              <span>{shareLabel(shown.weight, data.account.summary.activelyInvested)}</span>
              <Status status={row.status} />
            </div>
            )
          })}
        </div>
        {listError && <p className="mt-4 text-sm text-[#896b24]">{listError}</p>}
        {visibleError && <p className="mt-4 text-sm text-[#896b24]">{visibleError}</p>}
        <RecordPager skip={skip} limit={meta?.limit ?? LIST_LIMIT} count={meta?.count ?? source.length} total={meta?.total ?? null} onSkip={setSkip} />
      </section>
      </>
      )}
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
