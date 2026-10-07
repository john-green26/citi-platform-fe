import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import { AllocationDonut, PerformanceChart } from '@/components/Charts'
import { FigmaIcon, type FigmaIconName } from '@/components/FigmaIcon'
import { RecordPager } from '@/components/RecordPager'
import { Shell } from '@/components/Shell'
import { ApiError, api } from '@/lib/api'
import { money, moneyWhole } from '@/lib/format'
import { applyReducedMotion, downloadTextFile, heldAssetKind, internalPath, isSettledStatus, KYC_KINDS, kycFileIssue, kycStatusLabel, kycView, LIST_LIMIT, performanceLabel, recordedWhen, routeMissing, shareLabel, statusLabel, type HeldBond, type HeldStock, type ListShape } from '@/lib/portal'
import { Status } from '@/pages/OverviewPage'
import { useWealth } from '@/wealth-context'
import type { Investment, KycOverview, Transaction } from '@/lib/api'

function assetId(key: string) {
  return key
}

function assetIcon(key: string): FigmaIconName {
  if (key === 'bonds') return 'bond'
  if (key === 'deposits') return 'bank'
  return 'chart'
}

function formatDob(value: string) {
  if (!value) return 'Not recorded'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

function Metrics({ items }: { items: { icon: FigmaIconName; label: string; value: string; note: string; green?: boolean }[] }) {
  const columns = items.length <= 3 ? 'xl:grid-cols-3' : 'xl:grid-cols-4'
  return (
    <div className={`grid grid-cols-2 gap-3 sm:gap-4 ${columns}`}>
      {items.map((item) => (
        <section key={item.label} className="flex min-w-0 flex-col gap-2 rounded-xl border border-[#e3e8f0] bg-white p-4 sm:min-h-[148px] sm:gap-3 sm:p-6 [&:last-child:nth-child(odd)]:col-span-2 xl:[&:last-child:nth-child(odd)]:col-span-1">
          <p className="flex items-center gap-2 text-xs font-medium sm:text-sm">
            <span>{item.label}</span>
            <span className="ml-auto hidden text-[#67758c] sm:inline"><FigmaIcon name={item.icon} /></span>
          </p>
          <p className={`${item.value.length > 18 ? 'text-base leading-6' : 'text-[20px] leading-7 sm:text-[28px] sm:leading-[39px]'} font-semibold break-words ${item.green ? 'text-[#16816b]' : ''}`}>{item.value}</p>
          <p className="text-xs leading-[17px] text-[#67758c]">{item.note}</p>
        </section>
      ))}
    </div>
  )
}

function Notice({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return (
    <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#e3e8f0] bg-white p-6">
      <div className="max-w-2xl">
        <h2 className="text-base leading-[22px] font-semibold">{title}</h2>
        <p className="mt-2 text-sm leading-5 text-[#67758c]">{body}</p>
      </div>
      {action}
    </section>
  )
}

function Card({ title, subtitle, children, className = '' }: { title: string; subtitle?: string; children: ReactNode; className?: string }) {
  return (
    <section className={`min-w-0 rounded-xl border border-[#e3e8f0] bg-white p-6 ${className}`}>
      <h2 className="font-display text-xl leading-7">{title}</h2>
      {subtitle && <p className="mt-1 text-xs leading-[17px] text-[#67758c]">{subtitle}</p>}
      <div className="mt-4">{children}</div>
    </section>
  )
}

function Head({ columns }: { columns: string[] }) {
  return (
    <div className="grid bg-[#f5f7fb] text-[11px] leading-[15px] font-medium text-[#67758c]" style={{ gridTemplateColumns: columns.map(() => 'minmax(0,1fr)').join(' ') }}>
      {columns.map((column, index) => (
        <span key={`${column}-${index}`} className="flex h-8 items-center px-3">{column || ' '}</span>
      ))}
    </div>
  )
}

function PrimaryLink({ to, children }: { to: string; children: ReactNode }) {
  return <Link to={to} className="inline-flex h-11 items-center justify-center rounded-lg bg-[#2458dc] px-4 text-sm font-medium text-white">{children}</Link>
}

function GhostButton({ onClick, children, disabled = false }: { onClick: () => void; children: ReactNode; disabled?: boolean }) {
  return <button type="button" className="inline-flex h-11 items-center justify-center rounded-lg border border-[#e3e8f0] bg-white px-4 text-sm font-medium text-[#2458dc] disabled:opacity-50" disabled={disabled} onClick={onClick}>{children}</button>
}

function GhostLink({ to, children }: { to: string; children: ReactNode }) {
  return <Link to={to} className="inline-flex h-11 items-center justify-center rounded-lg border border-[#e3e8f0] bg-white px-4 text-sm font-medium text-[#2458dc]">{children}</Link>
}

export function PortfolioPage() {
  const { data, setOverlay } = useWealth()
  const [period, setPeriod] = useState<'1M' | '6M' | 'YTD'>('6M')
  const [activeSlice, setActiveSlice] = useState('')
  if (!data) return null
  const summary = data.account.summary
  const trading = data.portfolio.investments.find((item) => item.key === 'trading')
  const holdings = data.portfolio.investments.filter((row) => row.currentValue !== 0 || row.invested !== 0)
  const accounts = holdings.length
  return (
    <Shell
      crumb="Portfolio"
      title="Portfolio"
      subtitle="Your performance, allocation and holdings at a glance."
      actions={<PrimaryLink to="/investments">View investments</PrimaryLink>}
    >
      <Metrics items={[
        { icon: 'chart', label: 'Portfolio value', value: money(summary.currentBalance), note: 'Including available cash' },
        { icon: 'wallet', label: 'Invested value', value: money(summary.activelyInvested), note: accounts ? `Across ${accounts} investment account${accounts === 1 ? '' : 's'}` : 'No investment accounts yet' },
        { icon: 'up', label: 'Portfolio growth', value: money(summary.growthToDate), note: 'Growth to date', green: summary.growthToDate > 0 },
        { icon: 'chart', label: 'Trading profit', value: money(trading?.profit ?? 0), note: 'Included in portfolio growth', green: (trading?.profit ?? 0) > 0 },
      ]} />
      <section className="mt-8 grid gap-6 xl:grid-cols-[minmax(0,728fr)_minmax(280px,392fr)]">
        <div className="flex min-h-[310px] flex-col gap-3 rounded-xl border border-[#e3e8f0] bg-white p-6">
          <div className="flex flex-wrap items-start gap-4">
            <div>
              <h2 className="font-display text-xl leading-7">Portfolio performance</h2>
              <p className="text-xs text-[#67758c]">Value over time, including cash</p>
            </div>
            <div className="ml-auto flex">
              {(['1M', '6M', 'YTD'] as const).map((item) => (
                <button key={item} type="button" className={`h-8 w-[52px] rounded-lg text-xs ${period === item ? 'bg-[#edf3ff] text-[#2458dc]' : 'text-[#67758c]'}`} onClick={() => setPeriod(item)}>{item}</button>
              ))}
            </div>
          </div>
          <PerformanceChart points={data.portfolio.performance[period]} onExplore={() => setOverlay({ type: 'performance' })} />
          <p className="text-[11px] leading-[15px] font-medium text-[#67758c]">Portfolio value</p>
        </div>
        <div className="flex min-h-[310px] flex-col gap-3 rounded-xl border border-[#e3e8f0] bg-white p-6">
          <div>
            <h2 className="font-display text-xl leading-7">Asset allocation</h2>
            <p className="text-xs text-[#67758c]">{data.portfolio.allocationScope || 'Nonzero balances, including cash, as a share of total portfolio value'}</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="relative size-[132px] shrink-0">
              <AllocationDonut slices={data.portfolio.allocation} active={activeSlice} onHover={setActiveSlice} onSelect={(key) => setOverlay({ type: 'allocation', key })} />
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-display text-xl leading-7">{data.portfolio.allocation.length}</span>
                <span className="text-[11px] font-medium text-[#67758c]">balances</span>
              </div>
            </div>
            <div className="flex flex-1 flex-col gap-2">
              {data.portfolio.allocation.map((slice) => (
                <button key={slice.key} type="button" className="flex h-8 items-center gap-2 text-xs" onMouseEnter={() => setActiveSlice(slice.key)} onMouseLeave={() => setActiveSlice('')} onClick={() => setOverlay({ type: 'allocation', key: slice.key })}>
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
      <Card className="mt-8" title="Your holdings" subtitle="Account values in GBP">
        <div className="flex flex-col gap-3 md:hidden">
          {holdings.length === 0 && <p className="text-sm text-[#67758c]">No data to display</p>}
          {holdings.map((row) => (
            <Link key={row.key} to={`/assets/${row.key}`} className="rounded-xl border border-[#e3e8f0] p-4">
              <span className="block text-sm font-semibold">{row.name}</span>
              <dl className="mt-3 grid grid-cols-[7rem_1fr] gap-y-2 text-sm">
                <dt className="text-[#67758c]">Category</dt><dd>{row.category}</dd>
                <dt className="text-[#67758c]">Current value</dt><dd>{money(row.currentValue)}</dd>
                <dt className="text-[#67758c]">Growth</dt><dd className={row.profit > 0 ? 'text-[#16816b]' : ''}>{money(row.profit, true)}</dd>
                <dt className="text-[#67758c]">Weight</dt><dd>{shareLabel(row.weight, summary.activelyInvested)}</dd>
              </dl>
            </Link>
          ))}
        </div>
        <div className="hidden overflow-x-auto md:block">
          <div className="min-w-[760px]">
            <Head columns={['HOLDING', 'CATEGORY', 'CURRENT VALUE', 'GROWTH', 'OF INVESTED', 'OF PORTFOLIO', '']} />
            {holdings.length === 0 && <p className="px-3 py-6 text-sm text-[#67758c]">No data to display</p>}
            {holdings.map((row) => (
              <div key={row.key} className="grid grid-cols-7 items-center border-b border-[#e3e8f0] py-4 text-xs">
                <span className="px-3 font-medium">{row.name}</span>
                <span className="px-3 text-[#67758c]">{row.category}</span>
                <span className="px-3">{money(row.currentValue)}</span>
                <span className={`px-3 ${row.profit >= 0 ? 'text-[#16816b]' : ''}`}>{money(row.profit, true)}</span>
                <span className="px-3">{shareLabel(row.weight, summary.activelyInvested)}</span>
                <span className="px-3">{shareLabel(row.portfolioShare, summary.currentBalance)}</span>
                <Link to={`/assets/${row.key}`} className="px-3 font-medium text-[#2458dc]">View</Link>
              </div>
            ))}
          </div>
        </div>
      </Card>
    </Shell>
  )
}

export function AssetsPage() {
  const { data } = useWealth()
  if (!data) return null
  const rows = data.portfolio.investments.filter((row) => row.currentValue !== 0 || row.invested !== 0)
  const classes = new Set(rows.map((row) => row.category)).size
  return (
    <Shell crumb="Assets" title="Assets" subtitle="Explore the assets linked to your investment accounts.">
      <Metrics items={[
        { icon: 'bond', label: 'Asset classes', value: String(classes), note: classes ? 'Classes linked to your accounts' : 'No asset classes yet' },
        { icon: 'wallet', label: 'Current exposure', value: money(data.account.summary.activelyInvested), note: 'Across your investment accounts' },
        { icon: 'file', label: 'Documents', value: String(data.documents.length), note: 'Product information available' },
      ]} />
      <div className="mt-8">
        <Card title="Asset catalogue" subtitle="Select an asset to review its terms and your exposure.">
          <div className="flex flex-col gap-3 md:hidden">
            {rows.length === 0 && <p className="text-sm text-[#67758c]">No data to display</p>}
            {rows.map((row) => (
              <Link key={row.key} to={`/assets/${row.key}`} className="rounded-xl border border-[#e3e8f0] p-4">
                <span className="block text-sm font-semibold">{row.name}</span>
                <dl className="mt-3 grid grid-cols-[7rem_1fr] gap-y-2 text-sm">
                  <dt className="text-[#67758c]">Asset ID</dt><dd className="break-all">{assetId(row.key)}</dd>
                  <dt className="text-[#67758c]">Class</dt><dd>{row.category}</dd>
                  <dt className="text-[#67758c]">Your exposure</dt><dd>{money(row.currentValue)}</dd>
                  <dt className="text-[#67758c]">Status</dt><dd>{row.status}</dd>
                </dl>
              </Link>
            ))}
          </div>
          <div className="hidden overflow-x-auto md:block">
            <div className="min-w-[760px]">
              <Head columns={['ASSET', 'ASSET ID', 'CLASS', 'YOUR EXPOSURE', 'STATUS', '']} />
              {rows.length === 0 && <p className="px-3 py-6 text-sm text-[#67758c]">No data to display</p>}
              {rows.map((row) => (
                <div key={row.key} className="grid grid-cols-6 items-center border-b border-[#e3e8f0] py-4 text-xs">
                  <span className="flex items-center gap-2 px-3 font-medium"><FigmaIcon name={assetIcon(row.key)} />{row.name}</span>
                  <span className="px-3 text-[#67758c]">{assetId(row.key)}</span>
                  <span className="px-3">{row.category}</span>
                  <span className="px-3">{money(row.currentValue)}</span>
                  <span className="px-3"><Status status={row.status} /></span>
                  <Link to={`/assets/${row.key}`} className="px-3 font-medium text-[#2458dc]">View</Link>
                </div>
              ))}
            </div>
          </div>
        </Card>
      </div>
      <div className="mt-6">
        <Notice
          title="Understand each asset before you act"
          body="Review product documents, maturity dates and liquidity terms with your account team before you change an allocation."
          action={<GhostLink to="/documents">View documents</GhostLink>}
        />
      </div>
    </Shell>
  )
}

export function AssetDetailPage() {
  const { key = '' } = useParams()
  const { data } = useWealth()
  const [asset, setAsset] = useState<Investment | null>(null)
  const [holding, setHolding] = useState<HeldBond | HeldStock | null>(null)
  const [error, setError] = useState('')
  const [loadedKey, setLoadedKey] = useState('')
  const kind = heldAssetKind(key)
  useEffect(() => {
    if (!data || !key) return
    let live = true
    const done = () => { if (live) setLoadedKey(key) }
    const fail = (cause: unknown, fallback: string) => {
      if (!live) return
      setHolding(null)
      setAsset(null)
      setError(cause instanceof Error ? cause.message : fallback)
    }
    if (kind === 'bond' || kind === 'stock') {
      const load = kind === 'bond' ? api.bondHolding(key) : api.stockHolding(key)
      const missing = kind === 'bond' ? 'This bond is not on your account.' : 'This stock is not on your account.'
      load
        .then((row) => {
          if (!live) return
          setAsset(null)
          setHolding(row)
          setError(row ? '' : missing)
        })
        .catch((cause: unknown) => fail(cause, missing))
        .finally(done)
      return () => { live = false }
    }
    api.investment(key)
      .then((row) => { if (live) { setHolding(null); setAsset(row); setError('') } })
      .catch((cause: unknown) => {
        if (!live) return
        const known = data.portfolio.investments.find((item) => item.key === key) ?? null
        if (known && cause instanceof ApiError && routeMissing(cause.status, cause.message)) {
          setHolding(null)
          setAsset(known)
          setError('')
          return
        }
        setHolding(null)
        setAsset(null)
        setError(cause instanceof Error ? cause.message : 'This asset is not on your account.')
      })
      .finally(done)
    return () => { live = false }
  }, [data, key, kind])
  if (!data) return null
  const currentHolding = holding?.id === key ? holding : null
  const currentAsset = !kind && asset?.key === key ? asset : null
  const loading = Boolean(key) && loadedKey !== key && !currentAsset && !currentHolding
  if (currentHolding) return <HeldAssetDetail row={currentHolding} />
  if (!currentAsset) {
    return (
      <Shell crumb="Assets / Asset details" title="Asset details" subtitle={loading ? 'Loading the asset.' : (error || 'This asset is not on your account.')}>
        <GhostLink to="/assets">Back to assets</GhostLink>
      </Shell>
    )
  }
  return <AssetDetail asset={currentAsset} transactions={data.transactions} />
}

function HeldAssetDetail({ row }: { row: HeldBond | HeldStock }) {
  const perUnit = row.kind === 'bond' ? 'Face value' : 'Price'
  const perUnitValue = row.kind === 'bond' ? row.faceValue : row.price
  return (
    <Shell
      crumb="Assets / Asset details"
      title={row.name}
      subtitle={`${row.code} · ${row.kind === 'bond' ? 'Fixed income' : 'Equities'} · GBP`}
      back={{ to: '/assets', label: '←  Back to assets' }}
    >
      <div className="mt-2">
        <Card title={row.kind === 'bond' ? 'Bond details' : 'Stock details'} subtitle="Your holding on this account.">
          <dl className="grid gap-x-10 md:grid-cols-2">
            <Row label="Name" value={row.name} />
            <Row label="Code" value={row.code} />
            <Row label={perUnit} value={money(perUnitValue)} />
            <Row label="Units" value={unitLabel(row.units)} />
            <Row label="Amount" value={money(row.amount)} />
            <Row label="Status" value={statusLabel(row.status) || 'Not recorded'} />
          </dl>
        </Card>
      </div>
    </Shell>
  )
}

function unitLabel(units: number): string {
  if (!Number.isFinite(units)) return 'Not recorded'
  return new Intl.NumberFormat('en-GB', { maximumFractionDigits: 4 }).format(units)
}

function AssetDetail({ asset, transactions }: { asset: Investment; transactions: Transaction[] }) {
  const related = transactions.filter((row) => row.investment.toLowerCase().includes(asset.name.toLowerCase()) || row.account.toLowerCase().includes(asset.name.toLowerCase()))
  const profitName = performanceLabel(asset)
  return (
    <Shell
      crumb="Assets / Asset details"
      title={asset.name}
      subtitle={`${assetId(asset.key)} · ${asset.category} · GBP`}
      back={{ to: '/assets', label: '←  Back to assets' }}
      actions={<PrimaryLink to={`/investments/${asset.key}`}>View investment</PrimaryLink>}
    >
      <Metrics items={[
        { icon: assetIcon(asset.key), label: 'Your exposure', value: money(asset.currentValue), note: 'Current holding value' },
        { icon: 'up', label: profitName, value: money(asset.profit), note: 'Growth to date', green: asset.profit > 0 },
        { icon: 'wallet', label: 'Amount invested', value: money(asset.invested), note: 'Recorded on your account' },
        { icon: 'file', label: 'Income', value: 'Not recorded', note: 'Income is not stored separately' },
      ]} />
      <div className="mt-8">
        <Card title="Asset information">
          <dl className="grid gap-x-10 md:grid-cols-2">
            <Row label="Asset ID" value={assetId(asset.key)} />
            <Row label="Category" value={asset.category || 'Not recorded'} />
            <Row label="Currency" value="GBP" />
            <Row label="Account" value={asset.accountLabel} />
            <Row label="Status" value={asset.status || 'Not recorded'} />
            <Row label="Liquidity" value="Subject to product terms" />
          </dl>
        </Card>
      </div>
      <div className="mt-6">
        <Card title="Recent asset activity">
          <div className="overflow-x-auto">
            <div className="min-w-[640px]">
              <Head columns={['DATE', 'ACTIVITY', 'AMOUNT', 'STATUS']} />
              {related.length === 0 && <p className="px-3 py-6 text-sm text-[#67758c]">No activity recorded against this asset yet.</p>}
              {related.map((row) => (
                <Link key={row.reference} to={`/transactions/${encodeURIComponent(row.reference)}`} className="grid grid-cols-4 items-center border-b border-[#e3e8f0] py-4 text-xs">
                  <span className="px-3">{row.dateLabel}</span>
                  <span className="px-3 font-medium">{row.title}</span>
                  <span className={`px-3 ${row.amount >= 0 ? 'text-[#16816b]' : ''}`}>{money(row.amount, true)}</span>
                  <span className="px-3">{row.status}</span>
                </Link>
              ))}
            </div>
          </div>
        </Card>
      </div>
      <section className="mt-6 rounded-xl bg-[#edf3ff] p-6">
        <h2 className="text-base leading-[22px] font-semibold">Product documents</h2>
        <p className="mt-2 max-w-2xl text-sm leading-5 text-[#67758c]">Review the product summary and terms for the complete description of this asset.</p>
        <div className="mt-4"><GhostLink to="/documents">Open product summary</GhostLink></div>
      </section>
    </Shell>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-[#e3e8f0] py-3 text-sm last:border-0">
      <dt className="text-[#67758c]">{label}</dt>
      <dd className="text-right font-medium">{value}</dd>
    </div>
  )
}

export function FundsPage() {
  const { data } = useWealth()
  if (!data) return null
  const funding = data.transactions.filter((row) => row.funding)
  const pendingDeposits = funding.filter((row) => row.deposit && !isSettledStatus(row.status))
  const pendingWithdrawals = funding.filter((row) => !row.deposit && row.amount < 0 && !isSettledStatus(row.status))
  const depositTotal = pendingDeposits.reduce((sum, row) => sum + row.amount, 0)
  const withdrawalTotal = pendingWithdrawals.reduce((sum, row) => sum + Math.abs(row.amount), 0)
  const cash = data.portfolio.cashAccount
  return (
    <Shell
      crumb="Funds"
      title="Funds"
      subtitle="Cash balances and the funding history on your account."
      actions={data.session.role === 'ADMIN' ? (
        <div className="flex gap-3">
          <GhostLink to="/admin/funds/add?mode=withdrawal">Withdraw funds</GhostLink>
          <PrimaryLink to="/admin/funds/add">Add funds</PrimaryLink>
        </div>
      ) : undefined}
    >
      <Metrics items={[
        { icon: 'wallet', label: 'Cash balance', value: money(data.account.summary.availableCash), note: 'GBP cash account' },
        { icon: 'bank', label: 'Pending deposits', value: money(depositTotal), note: pendingDeposits.length ? `${pendingDeposits.length} pending review` : 'None pending review' },
        { icon: 'up20', label: 'Pending withdrawals', value: money(withdrawalTotal), note: pendingWithdrawals.length ? `${pendingWithdrawals.length} pending review` : 'None pending review' },
        { icon: 'bank', label: 'Linked banks', value: data.banking.bankName ? '1' : '0', note: data.banking.bankName ? 'Verified bank account' : 'No bank linked' },
      ]} />
      <div className="mt-8 grid min-w-0 gap-6">
        <Card title="Cash account">
          <dl>
            <Row label="Account holder" value={data.banking.accountHolder || data.account.displayName} />
            <Row label="Account number" value={cash.mask || data.banking.accountNumberMasked} />
            <Row label="Currency" value={data.banking.currency || 'GBP · British pound'} />
            <Row label="Account status" value={data.account.status || 'Active'} />
            <Row label="Funding method" value="Bank transfer" />
            <Row label="Bank account" value={data.banking.accountNumberMasked || 'Not linked'} />
          </dl>
        </Card>
        <Card title="Recent funding activity" subtitle="Deposits and withdrawals on your cash account">
          <div className="flex flex-col gap-3 md:hidden">
            {funding.length === 0 && <p className="text-sm text-[#67758c]">No data to display</p>}
            {funding.slice(0, 6).map((row) => (
              <Link key={row.reference} to={`/transactions/${encodeURIComponent(row.reference)}`} className="rounded-xl border border-[#e3e8f0] p-4 text-sm">
                <span className="block font-medium">{row.title}</span>
                <span className="mt-1 block text-xs text-[#67758c]">{row.dateLabel} · {statusLabel(row.status)}</span>
                <span className={`mt-2 block ${row.amount >= 0 ? 'text-[#16816b]' : ''}`}>{money(row.amount, true)}</span>
              </Link>
            ))}
          </div>
          <div className="hidden overflow-x-auto md:block">
            <div className="min-w-[720px]">
              <Head columns={['REFERENCE', 'TYPE', 'DATE', 'AMOUNT', 'STATUS']} />
              {funding.length === 0 && <p className="px-3 py-6 text-sm text-[#67758c]">No data to display</p>}
              {funding.slice(0, 6).map((row) => (
                <Link key={row.reference} to={`/transactions/${encodeURIComponent(row.reference)}`} className="grid grid-cols-5 items-center border-b border-[#e3e8f0] py-4 text-xs">
                  <span className="px-3">{row.reference}</span>
                  <span className="px-3">{row.title}</span>
                  <span className="px-3">{row.dateLabel}</span>
                  <span className={`px-3 ${row.amount >= 0 ? 'text-[#16816b]' : ''}`}>{money(row.amount, true)}</span>
                  <span className="px-3"><Status status={row.status} /></span>
                </Link>
              ))}
            </div>
          </div>
        </Card>
      </div>
      {data.session.role !== 'ADMIN' && (
        <div className="mt-6">
          <Notice
            title="Contact your account manager"
            body="Clients cannot submit a deposit or withdrawal. Your account manager arranges funding. This page is the history and status."
          />
        </div>
      )}
    </Shell>
  )
}

export function TransactionsPage() {
  const { data, setOverlay } = useWealth()
  const [skip, setSkip] = useState(0)
  const [remote, setRemote] = useState<Transaction[] | null>(null)
  const [meta, setMeta] = useState<{ count: number; total: number | null; limit: number } | null>(null)
  const [listError, setListError] = useState('')
  const shape = useRef<ListShape>('array')
  useEffect(() => {
    if (!data || data.session.role === 'ADMIN') return
    let live = true
    api.transactions(skip, shape.current)
      .then((list) => {
        if (!live) return
        shape.current = list.shape
        setRemote(list.items)
        setMeta({ count: list.items.length, total: list.total, limit: list.limit })
        setListError('')
      })
      .catch((cause: unknown) => {
        if (live) setListError(cause instanceof Error ? cause.message : 'Unable to load transactions.')
      })
    return () => { live = false }
  }, [data, skip])
  if (!data) return null
  const rows = remote ?? data.transactions
  const inflows = rows.filter((row) => row.amount > 0).reduce((sum, row) => sum + row.amount, 0)
  const pending = rows.filter((row) => !isSettledStatus(row.status))
  const last = rows.find((row) => isSettledStatus(row.status) && /completed/i.test(row.status))
  return (
    <Shell
      crumb="Transactions"
      title="Transactions"
      subtitle="Follow every deposit, withdrawal, income payment and investment movement."
      actions={<button type="button" className="inline-flex h-11 items-center rounded-lg bg-[#2458dc] px-4 text-sm font-medium text-white" onClick={() => setOverlay({ type: 'export' })}>Download statement</button>}
    >
      <Metrics items={[
        { icon: 'arrow', label: 'Recorded inflows', value: money(inflows), note: 'Deposits and income' },
        { icon: 'clock20', label: 'Pending review', value: String(pending.length), note: pending.length ? 'Pending review' : 'Nothing pending' },
        { icon: 'bank', label: 'Last completed', value: last?.dateLabel ?? 'None', note: last ? `${last.title} · ${money(last.amount)}` : 'No completed movement yet' },
      ]} />
      <div className="mt-8">
        <Card title="Transaction history" subtitle="Latest activity · amounts in GBP">
          <div className="flex flex-col gap-3 md:hidden">
            {rows.length === 0 && <p className="text-sm text-[#67758c]">No data to display</p>}
            {rows.map((row) => (
              <Link key={row.reference} to={`/transactions/${encodeURIComponent(row.reference)}`} className="rounded-xl border border-[#e3e8f0] p-4">
                <span className="block text-sm font-semibold">{row.title}</span>
                <dl className="mt-3 grid grid-cols-[6rem_1fr] gap-y-2 text-sm">
                  <dt className="text-[#67758c]">Reference</dt><dd>{row.reference}</dd>
                  <dt className="text-[#67758c]">Date</dt><dd>{row.dateLabel}</dd>
                  <dt className="text-[#67758c]">Amount</dt><dd className={row.amount >= 0 ? 'text-[#16816b]' : ''}>{money(row.amount, true)}</dd>
                  <dt className="text-[#67758c]">Status</dt><dd>{statusLabel(row.status)}</dd>
                </dl>
              </Link>
            ))}
          </div>
          <div className="hidden min-w-0 overflow-x-auto md:block">
            <div className="min-w-[760px]">
              <Head columns={['REFERENCE', 'TRANSACTION', 'DATE', 'AMOUNT', 'STATUS', '']} />
              {rows.length === 0 && <p className="px-3 py-6 text-sm text-[#67758c]">No data to display</p>}
              {rows.map((row) => (
                <div key={row.reference} className="grid grid-cols-6 items-center border-b border-[#e3e8f0] py-4 text-xs">
                  <span className="px-3">{row.reference}</span>
                  <span className="px-3 font-medium">{row.title}</span>
                  <span className="px-3">{row.dateLabel}</span>
                  <span className={`px-3 ${row.amount >= 0 ? 'text-[#16816b]' : ''}`}>{money(row.amount, true)}</span>
                  <span className="px-3"><Status status={row.status} /></span>
                  <Link to={`/transactions/${encodeURIComponent(row.reference)}`} className="px-3 font-medium text-[#2458dc]">View</Link>
                </div>
              ))}
            </div>
          </div>
          {listError && <p className="mt-4 text-sm text-[#896b24]">{listError}</p>}
          <RecordPager skip={skip} limit={meta?.limit ?? LIST_LIMIT} count={meta?.count ?? rows.length} total={meta?.total ?? null} onSkip={setSkip} />
        </Card>
      </div>
    </Shell>
  )
}

export function TransactionDetailPage() {
  const { reference = '' } = useParams()
  const decoded = decodeURIComponent(reference)
  const { data } = useWealth()
  const [loadedRow, setRow] = useState<Transaction | null>(null)
  const [error, setError] = useState('')
  const [loadedRef, setLoadedRef] = useState('')
  useEffect(() => {
    if (!data || !decoded) return
    let live = true
    api.transaction(decoded)
      .then((next) => { if (live) { setRow(next); setError('') } })
      .catch((cause: unknown) => {
        if (!live) return
        const known = data.transactions.find((item) => item.reference === decoded) ?? null
        const status = cause instanceof ApiError ? cause.status : 0
        const message = cause instanceof Error ? cause.message : 'This reference is not on your account.'
        if (known && (status === 429 || routeMissing(status, message) || data.session.role === 'ADMIN')) {
          setRow(known)
          setError(status === 429 ? message : '')
          return
        }
        setRow(known && status !== 404 ? known : null)
        setError(message)
      })
      .finally(() => { if (live) setLoadedRef(decoded) })
    return () => { live = false }
  }, [data, decoded])
  if (!data) return null
  const currentRow = loadedRow?.reference === decoded ? loadedRow : null
  const loading = Boolean(decoded) && loadedRef !== decoded && !currentRow
  if (!currentRow) {
    return (
      <Shell crumb="Transactions / Transaction details" title="Transaction details" subtitle={loading ? 'Loading the transaction.' : (error || 'This reference is not on your account.')}>
        <GhostLink to="/transactions">Back to transactions</GhostLink>
      </Shell>
    )
  }
  const row = currentRow
  const kind = transactionKind(row)
  const pending = !isSettledStatus(row.status)
  const followUp = kind === 'interest'
    ? ['Interest credited', `${money(Math.abs(row.amount))} recorded as income`]
    : kind === 'withdrawal'
      ? [pending ? 'Pending review' : 'Completed', pending ? 'Contact your account manager. Available cash is unchanged on this page.' : `${money(Math.abs(row.amount))} is recorded as a withdrawal`]
      : kind === 'deposit' && pending
        ? ['Pending review', 'The deposit stays pending review until an administrator completes it.']
        : ['Completed', `${money(Math.abs(row.amount))} is recorded on your account`]
  return (
    <Shell
      crumb="Transactions / Transaction details"
      title={row.title}
      subtitle={`${row.reference} · ${row.status} · ${row.dateLabel}`}
      back={{ to: '/transactions', label: '←  Back to transactions' }}
      actions={
        <button
          type="button"
          className="inline-flex h-11 items-center rounded-lg bg-[#2458dc] px-4 text-sm font-medium text-white"
          onClick={() => downloadTextFile({
            filename: `${row.reference}.txt`,
            mime: 'text/plain;charset=utf-8',
            body: [
              row.title,
              row.reference,
              row.status,
              row.dateLabel,
              `Amount: ${row.amount.toFixed(2)}`,
              'This is the stored transaction record. It is not a generated PDF.',
            ].join('\n'),
          })}
        >
          Download receipt
        </button>
      }
    >
      {error && <p className="mb-6 text-sm text-[#896b24]">{error}</p>}
      <Metrics items={[
        { icon: 'arrow', label: 'Amount', value: money(row.amount, true), note: row.amount >= 0 ? 'GBP · incoming' : 'GBP · outgoing', green: row.amount > 0 },
        { icon: 'shield', label: 'Status', value: statusLabel(row.status), note: pending ? 'Pending review' : 'Recorded on your account' },
        { icon: 'wallet', label: 'Account', value: row.account, note: data.portfolio.cashAccount.mask },
      ]} />
      <div className="mt-8 grid gap-6 xl:grid-cols-2">
        <Card title="Transaction details">
          <dl>
            <Row label="Reference" value={row.reference} />
            <Row label="Account holder" value={data.account.displayName} />
            <Row label="Method" value={row.method || 'Bank transfer'} />
            <Row label="Source bank" value={data.banking.bankName ? `${data.banking.bankName} · ${data.banking.accountNumberMasked}` : 'Not linked'} />
            <Row label="Destination" value={row.investment || 'GBP cash account'} />
            <Row label="Recorded" value={row.dateLabel} />
          </dl>
        </Card>
        <Card title="Transaction timeline" subtitle="Status recorded on your account">
          <ol className="space-y-5 text-sm">
            <li>
              <p className="text-xs text-[#67758c]">{row.dateLabel}</p>
              <p className="mt-1 font-medium">Request recorded</p>
              <p className="text-[#67758c]">{row.title}</p>
            </li>
            <li>
              <p className="text-xs text-[#67758c]">{row.status}</p>
              <p className="mt-1 font-medium">{followUp[0]}</p>
              <p className="text-[#67758c]">{followUp[1]}</p>
            </li>
          </ol>
        </Card>
      </div>
    </Shell>
  )
}

function transactionKind(row: Transaction): 'interest' | 'withdrawal' | 'deposit' | 'transfer' {
  const text = `${row.title} ${row.method}`.toLowerCase()
  if (/interest|dividend|income/.test(text)) return 'interest'
  if (/withdraw/.test(text) || (!row.deposit && row.amount < 0)) return 'withdrawal'
  if (row.deposit || /deposit/.test(text)) return 'deposit'
  return 'transfer'
}

export function KycPage() {
  const { data } = useWealth()
  const client = data?.session.role !== 'ADMIN'
  const [record, setRecord] = useState<KycOverview | null>(null)
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [kind, setKind] = useState<string>(KYC_KINDS[0])
  const [file, setFile] = useState<File | null>(null)
  const [busy, setBusy] = useState(false)
  const [downloading, setDownloading] = useState('')
  const [uploadOpen, setUploadOpen] = useState(false)
  useEffect(() => {
    if (!data || !client) return
    let live = true
    api.kyc()
      .then((next) => { if (live) { setRecord(next); setError('') } })
      .catch((cause: unknown) => { if (live) setError(cause instanceof ApiError ? cause.message : 'Unable to load verification.') })
      .finally(() => { if (live) setLoaded(true) })
    return () => { live = false }
  }, [data, client])
  if (!data) return null
  const kyc = kycView(record)
  async function upload() {
    const issue = kycFileIssue(kind, file)
    if (issue) {
      setError(issue)
      setNotice('')
      return
    }
    if (!file) return
    setBusy(true)
    setError('')
    setNotice('')
    try {
      const result = await api.uploadKyc(kind, file)
      setRecord(result.kyc)
      setFile(null)
      setUploadOpen(false)
      setNotice(`${result.document.kindLabel} was submitted and is pending review. Reference ${result.reference}.`)
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'Unable to upload this file.')
    } finally {
      setBusy(false)
    }
  }
  async function downloadFile(id: string, name: string) {
    setDownloading(id)
    setError('')
    try {
      await api.downloadAttachment(`/kyc/documents/${encodeURIComponent(id)}/file`, name)
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'Unable to download this file.')
    } finally {
      setDownloading('')
    }
  }
  const loading = Boolean(client && !loaded && !record && !error)
  const latest = record?.documents[0]
  return (
    <Shell
      crumb="Identity verification"
      title="Identity verification"
      subtitle="Review your verification status and supporting documents."
      actions={client ? <button type="button" className="inline-flex h-11 w-full items-center justify-center rounded-lg bg-[#2458dc] px-4 text-sm font-medium text-white sm:w-auto" onClick={() => setUploadOpen(true)}>Upload document</button> : undefined}
    >
      {loading && <p className="mb-6 text-sm text-[#67758c]">Loading verification…</p>}
      <div className={`mb-8 rounded-xl border p-6 ${kyc.status === 'Approved' ? 'border-[#e3e8f0] bg-white' : kyc.status === 'Rejected' ? 'border-[#f3e7c3] bg-[#fbf4de]' : 'border-[#e3e8f0] bg-[#eef1f6]'}`}>
        <h2 className="text-base font-semibold text-[#101b3e]">{kyc.bannerTitle}</h2>
        <p className="mt-2 text-sm text-[#67758c]">{kyc.bannerBody}</p>
      </div>
      {notice && <p className="mb-6 text-sm text-[#16816b]" role="status">{notice}</p>}
      {error && <p className="mb-6 text-sm text-[#896b24]" role="alert">{error}</p>}
      <Metrics items={[
        { icon: 'shield', label: 'Verification', value: kyc.status === 'Pending review' ? 'In review' : kyc.status, note: latest?.kindLabel || 'Status stored on this account' },
        { icon: 'file', label: 'Documents', value: kyc.suppliedLabel, note: kyc.suppliedNote },
        { icon: 'clock20', label: 'Last submitted', value: kyc.lastSubmitted, note: latest?.kindLabel || 'No submission date on file' },
      ]} />
      {uploadOpen && client && (
        <form className="mt-8 rounded-xl border border-[#e3e8f0] bg-white p-6" onSubmit={(event) => { event.preventDefault(); void upload() }}>
          <h2 className="font-display text-xl">Upload document</h2>
          <p className="mt-1 text-sm text-[#67758c]">Add a supporting file to the record. PDF, JPEG, or PNG.</p>
          <label className="mt-4 block text-sm font-medium">
            Document category
            <select className="mt-2 h-12 w-full rounded-lg border border-[#e3e8f0] px-3 font-normal" value={kind} onChange={(event) => setKind(event.target.value)}>
              {KYC_KINDS.map((item) => <option key={item} value={item}>{item === 'PASSPORT' ? 'Passport' : item === 'DRIVING_LICENCE' ? 'Driving licence' : item === 'NATIONAL_ID' ? 'National identity card' : 'Proof of address'}</option>)}
            </select>
          </label>
          <label className="mt-4 block text-sm font-medium">
            Selected file
            <input className="mt-2 block w-full text-sm font-normal" type="file" accept="application/pdf,image/jpeg,image/png,.pdf,.jpg,.jpeg,.png" onChange={(event) => setFile(event.target.files?.[0] ?? null)} />
          </label>
          {file && <p className="mt-2 text-xs text-[#67758c]">{file.name}</p>}
          <div className="mt-4 flex gap-3">
            <button type="button" className="inline-flex h-11 items-center rounded-lg border border-[#e3e8f0] px-4 text-sm font-medium text-[#2458dc]" onClick={() => setUploadOpen(false)}>Cancel</button>
            <button type="submit" className="inline-flex h-11 items-center rounded-lg bg-[#2458dc] px-4 text-sm font-medium text-white disabled:opacity-50" disabled={busy}>{busy ? 'Uploading…' : 'Upload document'}</button>
          </div>
        </form>
      )}
      {!client && <p className="mt-8 text-sm text-[#67758c]">Administrators review uploads from the client record. This account cannot submit verification files.</p>}
      <div className="mt-8">
        <Card title="Verification checklist">
          <div className="flex flex-col gap-3 md:hidden">
            {kyc.requirements.map((item) => (
              <article key={item.requirement} className="rounded-xl border border-[#e3e8f0] p-4">
                <h3 className="text-sm font-semibold">{item.requirement}</h3>
                <dl className="mt-3 grid grid-cols-[7rem_1fr] gap-y-2 text-sm">
                  <dt className="text-[#67758c]">Document</dt><dd>{item.document}</dd>
                  <dt className="text-[#67758c]">Submitted</dt><dd>{item.submitted}</dd>
                  <dt className="text-[#67758c]">Status</dt><dd>{item.status === 'Pending review' ? 'In review' : item.status}</dd>
                </dl>
              </article>
            ))}
          </div>
          <div className="hidden md:block">
            <Head columns={['REQUIREMENT', 'DOCUMENT', 'SUBMITTED', 'STATUS']} />
            {kyc.requirements.map((item) => (
              <div key={item.requirement} className="grid grid-cols-4 items-center border-b border-[#e3e8f0] py-4 text-xs">
                <span className="px-3 font-medium">{item.requirement}</span>
                <span className="px-3 text-[#67758c]">{item.document}</span>
                <span className="px-3 text-[#67758c]">{item.submitted}</span>
                <span className="px-3">{item.status === 'Pending review' ? 'In review' : item.status}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>
      <div className="mt-6">
        <Card title="Uploaded files">
          {(record?.documents.length ?? 0) === 0 && <p className="text-sm text-[#67758c]">No identity files are stored for this account.</p>}
          <ul className="divide-y divide-[#e3e8f0]">
            {record?.documents.map((item) => (
              <li key={item.documentId} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                <span>
                  <span className="block font-medium">{item.kindLabel}</span>
                  <span className="text-xs text-[#67758c]">{item.fileName} · {kycStatusLabel(item.status)} · {recordedWhen(item.uploadedAt)}{item.reason ? ` · ${item.reason}` : ''}</span>
                </span>
                <button type="button" className="text-sm font-medium text-[#2458dc] disabled:opacity-50" disabled={downloading === item.documentId} onClick={() => void downloadFile(item.documentId, item.fileName)}>
                  {downloading === item.documentId ? 'Downloading…' : 'Download'}
                </button>
              </li>
            ))}
          </ul>
        </Card>
      </div>
      <div className="mt-6">
        <Card title="Personal information">
          <dl className="grid gap-x-10 md:grid-cols-2">
            <Row label="Legal name" value={data.account.displayName} />
            <Row label="Date of birth" value={formatDob(data.account.dateOfBirth)} />
            <Row label="Nationality" value={data.account.country || 'Not recorded'} />
            <Row label="Residence" value={data.account.country || 'Not recorded'} />
          </dl>
        </Card>
      </div>
      <div className="mt-6">
        <Notice title="Keep your information current" body="Let us know when your name, address or residency changes." action={<GhostLink to="/account">Review profile</GhostLink>} />
      </div>
    </Shell>
  )
}

export function NotificationsPage() {
  const { data, markRead, actionError } = useWealth()
  if (!data) return null
  const items = data.notifications.items
  const unread = data.notifications.unread
  return (
    <Shell
      crumb="Notifications"
      title="Notifications"
      subtitle="Updates about your accounts, documents and requests."
      actions={<GhostButton disabled={unread === 0} onClick={() => void markRead()}>Mark all as read</GhostButton>}
    >
      <Card title="Latest updates" subtitle={items.length > 0 && unread > 0 ? `${unread} unread` : undefined}>
        {items.length === 0 && <p className="text-sm text-[#67758c]">{data.notifications.emptyCopy || 'No updates yet.'}</p>}
        <ul className="divide-y divide-[#e3e8f0]">
          {items.map((item) => (
            <li key={item.key}>
              <Link to={internalPath(item.href, '/notifications')} className={`flex gap-3 py-4 ${item.read ? '' : 'bg-[#f5f7fb] -mx-3 px-3 rounded-lg'}`}>
                <span className="mt-0.5 flex size-7 items-center justify-center rounded-lg bg-[#edf3ff]"><FigmaIcon name="bell" /></span>
                <span>
                  <span className="block text-base leading-[22px] font-semibold text-[#2458dc]">{item.title}</span>
                  <span className="mt-1 block text-sm text-[#67758c]">{item.body}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
        {actionError && <p className="mt-3 text-sm text-[#896b24]" role="alert">{actionError}</p>}
      </Card>
      <div className="mt-6">
        <Notice title="Choose what you hear from us" body="Manage account alerts and optional notifications in Settings." action={<GhostLink to="/settings">Notification preferences</GhostLink>} />
      </div>
    </Shell>
  )
}

type Prefs = {
  transactions: boolean
  documents: boolean
  summaries: boolean
  news: boolean
  paperless: boolean
  motion: boolean
  language: string
  timezone: string
  dateFormat: string
}

const defaultPrefs: Prefs = {
  transactions: true,
  documents: true,
  summaries: true,
  news: false,
  paperless: true,
  motion: false,
  language: 'English (United Kingdom)',
  timezone: 'Europe / London',
  dateFormat: 'DD MMM YYYY',
}

function loadPrefs(): Prefs {
  try {
    const raw = localStorage.getItem('citi-settings')
    return raw ? { ...defaultPrefs, ...JSON.parse(raw) as Prefs } : defaultPrefs
  } catch {
    return defaultPrefs
  }
}

export function SettingsPage() {
  const { data, setOverlay } = useWealth()
  const [prefs, setPrefs] = useState<Prefs>(loadPrefs)
  if (!data) return null
  const currency = data.account.baseCurrency || 'GBP · British pound'
  function toggle(key: keyof Prefs) {
    setPrefs((current) => ({ ...current, [key]: !current[key] }))
  }
  function save() {
    localStorage.setItem('citi-settings', JSON.stringify(prefs))
    applyReducedMotion()
    setOverlay({
      type: 'saved',
      title: 'Changes saved',
      body: 'Your portal preferences are saved on this device.',
      reference: 'SET-LOCAL',
    })
  }
  const alerts: { key: keyof Prefs; title: string; body: string }[] = [
    { key: 'transactions', title: 'Transaction updates', body: 'Deposits, withdrawals and investment movements.' },
    { key: 'documents', title: 'Document alerts', body: 'Statements and account documents.' },
    { key: 'summaries', title: 'Portfolio summaries', body: 'A monthly overview of your portfolio.' },
    { key: 'news', title: 'Product news', body: 'Optional news about available products.' },
  ]
  const access: { key: keyof Prefs; title: string; body: string }[] = [
    { key: 'paperless', title: 'Paperless statements', body: 'Receive account statements digitally.' },
    { key: 'motion', title: 'Reduced motion', body: 'Limit decorative animation.' },
  ]
  return (
    <Shell crumb="Settings" title="Settings" subtitle="Personalise how you use your client portal." actions={<button type="button" className="inline-flex h-11 items-center rounded-lg bg-[#2458dc] px-4 text-sm font-medium text-white" onClick={save}>Save changes</button>}>
      <Card title="Regional preferences">
        <dl>
          <Row label="Language" value={prefs.language} />
          <Row label="Base currency" value={currency} />
          <Row label="Timezone" value={prefs.timezone} />
          <Row label="Date format" value={prefs.dateFormat} />
        </dl>
      </Card>
      <div className="mt-6">
        <Card title="Notifications">
          <div className="divide-y divide-[#e3e8f0]">
            {alerts.map((item) => (
              <Preference key={item.key} title={item.title} body={item.body} on={Boolean(prefs[item.key])} onToggle={() => toggle(item.key)} />
            ))}
          </div>
        </Card>
      </div>
      <div className="mt-6">
        <Card title="Documents & accessibility">
          <div className="divide-y divide-[#e3e8f0]">
            {access.map((item) => (
              <Preference key={item.key} title={item.title} body={item.body} on={Boolean(prefs[item.key])} onToggle={() => toggle(item.key)} />
            ))}
          </div>
        </Card>
      </div>
      <div className="mt-6">
        <Notice title="Profile and account security" body="Manage your contact details or update your sign-in settings." action={<GhostLink to="/security">Manage security</GhostLink>} />
      </div>
    </Shell>
  )
}

function Preference({ title, body, on, onToggle }: { title: string; body: string; on: boolean; onToggle: () => void }) {
  return (
    <div className="flex items-center justify-between gap-4 py-4">
      <div>
        <p className="text-sm font-medium">{title}</p>
        <p className="mt-1 text-sm text-[#67758c]">{body}</p>
      </div>
      <button type="button" aria-pressed={on} aria-label={title} onClick={onToggle}>
        <FigmaIcon name={on ? 'toggleOn' : 'toggleOff'} />
      </button>
    </div>
  )
}
