import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Shell } from '@/components/Shell'
import { Button } from '@/components/ui/button'
import { SummaryStrip, Status } from '@/pages/OverviewPage'
import { money } from '@/lib/format'
import { ApiError, api } from '@/lib/api'
import { useWealth } from '@/wealth'

const filters = [
  { key: 'all', label: 'All accounts', to: '/investments' },
  { key: 'trading', label: 'Trading', to: '/investments/trading' },
  { key: 'bonds', label: 'Bonds', to: '/investments/bonds' },
  { key: 'deposits', label: 'Term deposits', to: '/investments/deposits' },
]

export function InvestmentsPage() {
  const { focus = 'all' } = useParams()
  const { data, reload } = useWealth()
  const [query, setQuery] = useState('')
  const [moveAmount, setMoveAmount] = useState('')
  const [moveError, setMoveError] = useState('')
  const [moving, setMoving] = useState(false)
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
            {featured.currentValue === 0 ? 'No balance recorded on this account yet.' : 'This balance is the amount recorded on your account.'}
          </p>
          <form
            className="mt-6 flex flex-wrap items-end gap-3"
            onSubmit={(event) => {
              event.preventDefault()
              void move('in')
            }}
          >
            <label className="flex min-w-[180px] flex-1 flex-col gap-2 text-sm font-medium">
              Move cash (GBP)
              <input
                inputMode="decimal"
                value={moveAmount}
                onChange={(event) => setMoveAmount(event.target.value)}
                placeholder="0.00"
                className="h-12 rounded-lg border border-[#e3e8f0] px-3 font-normal outline-none focus:border-[#2458dc]"
              />
            </label>
            <Button type="submit" disabled={moving}>Move in</Button>
            <Button type="button" variant="outline" disabled={moving} onClick={() => void move('out')}>Move back to cash</Button>
          </form>
          <p className="mt-3 text-xs text-[#67758c]">Available cash {money(data.portfolio.summary.availableCash)}. These records are not live market prices.</p>
          {moveError && <p className="mt-2 text-sm text-[#896b24]">{moveError}</p>}
        </section>
      )}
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

  async function move(direction: 'in' | 'out') {
    if (!featured) return
    const amount = Number(moveAmount.replace(/,/g, ''))
    if (!Number.isFinite(amount) || amount <= 0) {
      setMoveError('Enter an amount greater than zero.')
      return
    }
    setMoving(true)
    setMoveError('')
    try {
      await api.transfer(featured.key, amount, direction)
      setMoveAmount('')
      await reload()
    } catch (cause) {
      setMoveError(cause instanceof ApiError ? cause.message : 'Unable to move cash.')
    } finally {
      setMoving(false)
    }
  }
}
