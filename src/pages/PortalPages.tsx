import { useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import { AllocationDonut, PerformanceChart } from '@/components/Charts'
import { FigmaIcon, type FigmaIconName } from '@/components/FigmaIcon'
import { Shell } from '@/components/Shell'
import { money, moneyWhole } from '@/lib/format'
import { applyReducedMotion, internalPath, isSettledStatus } from '@/lib/portal'
import { Status } from '@/pages/OverviewPage'
import { useWealth } from '@/wealth'
import type { Investment, Transaction } from '@/lib/api'

const assetIds: Record<string, string> = {
  bonds: 'AST-BD-001',
  trading: 'AST-EQ-002',
  deposits: 'AST-TD-003',
}

function assetId(key: string) {
  return assetIds[key] ?? key.toUpperCase()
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
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {items.map((item) => (
        <section key={item.label} className="flex min-h-[148px] flex-col gap-3 rounded-xl border border-[#e3e8f0] bg-white p-6">
          <p className="flex items-center gap-2 text-sm font-medium">
            <FigmaIcon name={item.icon} />
            {item.label}
          </p>
          <p className={`text-[28px] leading-[39px] font-semibold ${item.green ? 'text-[#16816b]' : ''}`}>{item.value}</p>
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
    <section className={`rounded-xl border border-[#e3e8f0] bg-white p-6 ${className}`}>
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

function GhostButton({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return <button type="button" className="inline-flex h-11 items-center justify-center rounded-lg border border-[#e3e8f0] bg-white px-4 text-sm font-medium text-[#2458dc]" onClick={onClick}>{children}</button>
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
  const accounts = data.portfolio.investments.length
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
            <p className="text-xs text-[#67758c]">A balanced view of your accounts</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="relative size-[132px] shrink-0">
              <AllocationDonut slices={data.portfolio.allocation} active={activeSlice} onHover={setActiveSlice} onSelect={(key) => setOverlay({ type: 'allocation', key })} />
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-display text-xl leading-7">{data.portfolio.allocation.length}</span>
                <span className="text-[11px] font-medium text-[#67758c]">accounts</span>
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
        <div className="overflow-x-auto">
          <div className="min-w-[760px]">
            <Head columns={['HOLDING', 'CATEGORY', 'CURRENT VALUE', 'GROWTH', 'WEIGHT', '']} />
            {data.portfolio.investments.length === 0 && <p className="px-3 py-6 text-sm text-[#67758c]">No data to display</p>}
            {data.portfolio.investments.map((row) => (
              <div key={row.key} className="grid grid-cols-6 items-center border-b border-[#e3e8f0] py-4 text-xs">
                <span className="px-3 font-medium">{row.name}</span>
                <span className="px-3 text-[#67758c]">{row.category}</span>
                <span className="px-3">{money(row.currentValue)}</span>
                <span className={`px-3 ${row.profit >= 0 ? 'text-[#16816b]' : ''}`}>{money(row.profit, true)}</span>
                <span className="px-3">{row.weight.toFixed(1)}%</span>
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
  const rows = data.portfolio.investments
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
          <div className="overflow-x-auto">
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
  if (!data) return null
  const asset = data.portfolio.investments.find((item) => item.key === key)
  if (!asset) {
    return (
      <Shell crumb="Assets / Asset details" title="Asset details" subtitle="This asset is not on your account.">
        <GhostLink to="/assets">Back to assets</GhostLink>
      </Shell>
    )
  }
  return <AssetDetail asset={asset} transactions={data.transactions} />
}

function AssetDetail({ asset, transactions }: { asset: Investment; transactions: Transaction[] }) {
  const related = transactions.filter((row) => row.investment.toLowerCase().includes(asset.name.toLowerCase()) || row.account.toLowerCase().includes(asset.name.toLowerCase())).slice(0, 4)
  const term = /deposit|bond|fixed|term/i.test(`${asset.category} ${asset.name}`)
  return (
    <Shell
      crumb="Assets / Asset details"
      title={asset.name}
      subtitle={`${assetId(asset.key)} · ${asset.category} · GBP`}
      actions={<PrimaryLink to={`/investments/${asset.key}`}>View investment</PrimaryLink>}
    >
      <Metrics items={[
        { icon: assetIcon(asset.key), label: 'Your exposure', value: money(asset.currentValue), note: 'Current holding value' },
        { icon: 'up', label: term ? 'Capital appreciation' : (asset.profitLabel || 'Trading profit'), value: money(asset.profit), note: 'Growth to date', green: asset.profit > 0 },
        { icon: 'wallet', label: 'Amount invested', value: money(asset.invested), note: 'Recorded on your account' },
        { icon: 'file', label: term ? 'Annual rate' : 'Income', value: 'Not recorded', note: term ? 'Coupon is not on this holding' : 'Income is not stored separately' },
      ]} />
      <div className="mt-8 grid gap-6 xl:grid-cols-2">
        <Card title="Asset information">
          <dl>
            <Row label="Asset ID" value={assetId(asset.key)} />
            <Row label="Category" value={asset.category} />
            <Row label="Currency" value="GBP" />
            <Row label="Account" value={asset.accountLabel} />
            <Row label="Status" value={asset.status} />
            <Row label="Liquidity" value="Subject to product terms" />
          </dl>
        </Card>
        <Card title="Product documents" subtitle="Review the product summary and terms for the complete description of this asset.">
          <GhostLink to="/documents">Open product summary</GhostLink>
        </Card>
      </div>
      <div className="mt-6">
        <Card title="Recent asset activity">
          {related.length === 0 && <p className="text-sm text-[#67758c]">No activity recorded against this asset yet.</p>}
          <ul className="divide-y divide-[#e3e8f0]">
            {related.map((row) => (
              <li key={row.reference}>
                <Link to={`/transactions/${encodeURIComponent(row.reference)}`} className="flex items-center justify-between gap-4 py-4 text-sm">
                  <span>
                    <span className="block font-medium">{row.title}</span>
                    <span className="text-xs text-[#67758c]">{row.dateLabel}</span>
                  </span>
                  <span className={row.amount >= 0 ? 'text-[#16816b]' : ''}>{money(row.amount, true)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      </div>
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
      subtitle="Manage cash balances, deposits and withdrawals."
      actions={
        <div className="flex gap-3">
          <GhostLink to="/withdraw">Withdraw funds</GhostLink>
          <PrimaryLink to="/add-funds">Add funds</PrimaryLink>
        </div>
      }
    >
      <Metrics items={[
        { icon: 'wallet', label: 'Cash balance', value: money(data.account.summary.availableCash), note: 'GBP cash account' },
        { icon: 'bank', label: 'Pending deposits', value: money(depositTotal), note: pendingDeposits.length ? `${pendingDeposits.length} request${pendingDeposits.length === 1 ? '' : 's'} awaiting review` : 'None awaiting review' },
        { icon: 'up20', label: 'Pending withdrawals', value: money(withdrawalTotal), note: pendingWithdrawals.length ? `${pendingWithdrawals.length} request${pendingWithdrawals.length === 1 ? '' : 's'} awaiting review` : 'None awaiting review' },
        { icon: 'bank', label: 'Linked banks', value: data.banking.bankName ? '1' : '0', note: data.banking.bankName ? 'Verified bank account' : 'No bank linked' },
      ]} />
      <div className="mt-8 grid gap-6 xl:grid-cols-2">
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
          <div className="overflow-x-auto">
            <div className="min-w-[520px]">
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
      <div className="mt-6">
        <Notice
          title="Funding details"
          body="Use the correct transfer reference so payments can be matched to your account."
          action={<GhostLink to="/banking">Manage banking details</GhostLink>}
        />
      </div>
    </Shell>
  )
}

export function TransactionsPage() {
  const { data, setOverlay } = useWealth()
  if (!data) return null
  const rows = data.transactions
  const inflows = rows.filter((row) => row.amount > 0).reduce((sum, row) => sum + row.amount, 0)
  const pending = rows.filter((row) => !isSettledStatus(row.status))
  const last = rows.find((row) => isSettledStatus(row.status) && /completed/i.test(row.status))
  return (
    <Shell
      crumb="Transactions"
      title="Transactions"
      subtitle="Follow every deposit, withdrawal, income payment and investment movement."
      actions={<GhostButton onClick={() => setOverlay({ type: 'export' })}>Export statement</GhostButton>}
    >
      <Metrics items={[
        { icon: 'arrow', label: 'Recorded inflows', value: money(inflows), note: 'Deposits and income' },
        { icon: 'clock20', label: 'Pending requests', value: String(pending.length), note: pending.length ? 'Awaiting review' : 'Nothing pending' },
        { icon: 'bank', label: 'Last completed', value: last?.dateLabel ?? 'None', note: last ? `${last.title} · ${money(last.amount)}` : 'No completed movement yet' },
      ]} />
      <div className="mt-8">
        <Card title="Transaction history" subtitle="Latest activity · amounts in GBP">
          <div className="overflow-x-auto">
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
        </Card>
      </div>
    </Shell>
  )
}

export function TransactionDetailPage() {
  const { reference = '' } = useParams()
  const { data } = useWealth()
  if (!data) return null
  const row = data.transactions.find((item) => item.reference === decodeURIComponent(reference))
  if (!row) {
    return (
      <Shell crumb="Transactions / Transaction details" title="Transaction details" subtitle="This reference is not on your account.">
        <GhostLink to="/transactions">Back to transactions</GhostLink>
      </Shell>
    )
  }
  const kind = transactionKind(row)
  const pending = !isSettledStatus(row.status)
  const followUp = kind === 'interest'
    ? ['Interest credited', `${money(Math.abs(row.amount))} recorded as income`]
    : kind === 'withdrawal'
      ? [pending ? 'Awaiting operations review' : 'Withdrawal recorded', pending ? 'The request stays open until operations reviews it' : `${money(Math.abs(row.amount))} recorded as a withdrawal`]
      : kind === 'deposit' && pending
        ? ['Awaiting bank transfer matching', 'The deposit stays pending until the transfer is matched']
        : ['Funds credited', `${money(Math.abs(row.amount))} recorded on your account`]
  return (
    <Shell
      crumb="Transactions / Transaction details"
      title={row.title}
      subtitle={`${row.reference} · ${row.status} · ${row.dateLabel}`}
      actions={<GhostLink to="/documents">View documents</GhostLink>}
    >
      <Link to="/transactions" className="mb-6 inline-flex text-sm font-medium text-[#2458dc]">←  Back to transactions</Link>
      <Metrics items={[
        { icon: 'arrow', label: 'Amount', value: money(row.amount, true), note: row.amount >= 0 ? 'GBP · incoming' : 'GBP · outgoing', green: row.amount > 0 },
        { icon: 'shield', label: 'Status', value: row.status, note: pending ? 'Awaiting the next update' : 'Recorded on your account' },
        { icon: 'wallet', label: 'Account', value: row.account, note: data.portfolio.cashAccount.mask },
      ]} />
      <div className="mt-8 grid gap-6 xl:grid-cols-2">
        <Card title="Transaction details">
          <dl>
            <Row label="Reference" value={row.reference} />
            <Row label="Account holder" value={data.account.displayName} />
            <Row label="Method" value={row.method || 'Bank transfer'} />
            <Row label="Source bank" value={data.banking.bankName ? `${data.banking.bankName} · ${data.banking.accountNumberMasked}` : 'Linked bank'} />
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
  const { data, setOverlay, openDocument, busy, actionError } = useWealth()
  if (!data) return null
  const documents = data.documents
  const latest = documents[0]
  return (
    <Shell
      crumb="Identity verification"
      title="Identity verification"
      subtitle="Review your verification status and supporting documents."
      actions={<button type="button" className="inline-flex h-11 items-center rounded-lg bg-[#2458dc] px-4 text-sm font-medium text-white" onClick={() => setOverlay({ type: 'upload' })}>Upload document</button>}
    >
      <div className="mb-8 rounded-xl border border-[#f3e7c3] bg-[#fbf4de] p-6">
        <h2 className="text-base font-semibold text-[#896b24]">{documents.length ? 'Verification in progress' : 'Verification has not started'}</h2>
        <p className="mt-2 text-sm text-[#896b24]">{documents.length ? 'The submitted documents are ready for review.' : 'Your account team records identity documents against this account.'}</p>
      </div>
      <Metrics items={[
        { icon: 'shield', label: 'Verification', value: documents.length ? 'In review' : data.account.status || 'Not started', note: 'Updated address document' },
        { icon: 'file', label: 'Documents', value: String(documents.length), note: 'Documents supplied on this account' },
        { icon: 'clock20', label: 'Last submitted', value: latest ? latest.title : 'None', note: latest?.subtitle || 'No document on file' },
      ]} />
      <div className="mt-8">
        <Card title="Verification checklist">
          <div className="overflow-x-auto">
            <div className="min-w-[720px]">
              <Head columns={['REQUIREMENT', 'DOCUMENT', 'STATUS', '']} />
              {documents.length === 0 && <p className="px-3 py-6 text-sm text-[#67758c]">No data to display</p>}
              {documents.map((item) => (
                <div key={item.slug} className="grid grid-cols-4 items-center border-b border-[#e3e8f0] py-4 text-xs">
                  <span className="px-3 font-medium">{item.title}</span>
                  <span className="px-3 text-[#67758c]">{item.subtitle}</span>
                  <span className="px-3"><Status status={item.category || 'On file'} /></span>
                  <button type="button" className="px-3 text-left font-medium text-[#2458dc] disabled:opacity-60" disabled={busy} onClick={() => void openDocument(item.slug)}>View</button>
                </div>
              ))}
            </div>
          </div>
        </Card>
        {busy && <p className="mt-3 text-sm text-[#67758c]">Opening document…</p>}
        {actionError && <p className="mt-3 text-sm text-[#896b24]" role="alert">{actionError}</p>}
      </div>
      <div className="mt-6">
        <Card title="Personal information">
          <dl>
            <Row label="Legal name" value={data.account.displayName} />
            <Row label="Date of birth" value={formatDob(data.account.dateOfBirth)} />
            <Row label="Nationality" value={data.account.country || 'Not recorded'} />
            <Row label="Residence" value={[data.account.town, data.account.country].filter(Boolean).join(', ') || 'Not recorded'} />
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
  return (
    <Shell
      crumb="Notifications"
      title="Notifications"
      subtitle="Updates about your accounts, documents and requests."
      actions={<GhostButton onClick={() => void markRead()}>Mark all as read</GhostButton>}
    >
      <Card title="Latest updates" subtitle={data.notifications.unread > 0 ? `${data.notifications.unread} unread` : data.notifications.emptyCopy}>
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
