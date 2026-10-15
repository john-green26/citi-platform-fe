import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import { PerformanceChart } from '@/components/Charts'
import { barPaintPercent } from '@/lib/charts'
import { AdminShell } from '@/components/AdminShell'
import { FigmaIcon } from '@/components/FigmaIcon'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { RecordPager } from '@/components/RecordPager'
import { adminApi, type AdminTransaction, type Bond, type ClientRow, type Summary } from '@/lib/admin'
import { MfaPanel } from '@/components/MfaPanel'
import { AccountAlert } from '@/components/AccountAlert'
import { ApiError } from '@/lib/api'
import { money } from '@/lib/format'
import { bondPurchaseAmount, clientCreateBody, clientCreateNotice, LIST_LIMIT, passwordIssue, quantityLabel, statusLabel, transactionPath, transactionUpdateBody, typeLabel, type ListShape } from '@/lib/portal'

type Confirm = { title: string; detail: string; run: () => Promise<void> }

function useResource<T>(load: () => Promise<T>, key: string) {
  const loadRef = useRef(load)
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState('')
  const [errorKey, setErrorKey] = useState('')
  const [loadedKey, setLoadedKey] = useState('')
  const [tick, setTick] = useState(0)
  const requestKey = `${key}:${tick}`
  useEffect(() => {
    loadRef.current = load
  })
  useEffect(() => {
    let live = true
    loadRef.current()
      .then((next) => {
        if (!live) return
        setData(next)
        setError('')
        setLoadedKey(requestKey)
      })
      .catch((cause: unknown) => {
        if (!live) return
        setError(cause instanceof Error ? cause.message : 'Unable to load this page.')
        setErrorKey(requestKey)
        setLoadedKey(requestKey)
      })
    return () => { live = false }
  }, [requestKey])
  const visibleError = errorKey === requestKey ? error : ''
  return { data, error: visibleError, loading: loadedKey !== requestKey && !visibleError, reload: () => setTick((value) => value + 1) }
}

function Panel({ loading, error, empty, children }: { loading: boolean; error: string; empty?: boolean; children: ReactNode }) {
  if (loading) return <p className="text-sm text-[#67758c]">Loading…</p>
  if (error) return <p className="rounded-xl border border-[#e3e8f0] bg-white p-6 text-sm text-[#896b24]">{error}</p>
  if (empty) return <p className="rounded-xl border border-[#e3e8f0] bg-white p-6 text-sm text-[#67758c]">No data to display</p>
  return <>{children}</>
}

function ConfirmDialog({ confirm, busy, onClose }: { confirm: Confirm | null; busy: boolean; onClose: () => void }) {
  return (
    <Dialog open={Boolean(confirm)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogTitle>{confirm?.title}</DialogTitle>
        <DialogDescription>{confirm?.detail}</DialogDescription>
        <p className="mt-4 text-sm">Are you sure you want to perform this action?</p>
        <div className="mt-6 flex gap-3">
          <Button disabled={busy} onClick={() => void confirm?.run()}>Confirm</Button>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="flex flex-col gap-2 text-sm font-medium">
      {label}
      {children}
    </label>
  )
}

const inputClass = 'h-11 rounded-lg border border-[#e3e8f0] px-3 font-normal outline-none focus:border-[#2458dc]'

export function AdminHome() {
  const { data, error, loading } = useResource(adminApi.summary, 'summary')
  const today = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format()
  const invested = data?.portfolioSummary.activelyInvested ?? 0
  const cash = data?.portfolioSummary.availableCash ?? 0
  const base = invested + cash || 1
  return (
    <AdminShell crumb="Operations overview" title="Operations overview" subtitle={`${today} · Your workspace at a glance.`} actions={<Link to="/admin/reports" className="inline-flex h-11 items-center rounded-lg bg-[#2458dc] px-4 text-sm font-medium text-white">View reports</Link>}>
      <Panel loading={loading} error={error}>
        {data && (
          <>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {[
                ['Assets under management', money(data.totalAssets), 'Across active client accounts'],
                ['Active clients', String(data.totalClients), 'Accounts on the book'],
                ['Pending approvals', String(data.pendingTransactions), 'Funding and allocations'],
                ['KYC reviews', String(data.pendingActions.length), 'Ready for review'],
              ].map(([label, value, note]) => (
                <section key={label} className="rounded-xl border border-[#e3e8f0] bg-white p-6">
                  <p className="text-sm font-medium">{label}</p>
                  <p className="mt-3 text-[28px] leading-[39px] font-semibold">{value}</p>
                  <p className="mt-2 text-xs text-[#67758c]">{note}</p>
                </section>
              ))}
            </div>
            <section className="mt-8 rounded-xl border border-[#e3e8f0] bg-white p-6">
              <h2 className="font-display text-xl">Recorded balances</h2>
              <p className="text-xs text-[#67758c]">Allocation across cash and invested balances</p>
              <div className="mt-4 space-y-4">
                <Bar label="Invested balances" value={invested} share={invested / base} />
                <Bar label="Available cash" value={cash} share={cash / base} />
              </div>
            </section>
            <section className="mt-6 overflow-x-auto rounded-xl border border-[#e3e8f0] bg-white p-6">
              <h2 className="font-display text-xl">Your action queue</h2>
              <div className="mt-4 min-w-[720px]">
                <div className="grid grid-cols-5 bg-[#f5f7fb] text-[11px] font-medium text-[#67758c]">
                  {['CLIENT', 'REQUEST', 'RECEIVED', 'STATUS', 'ACTION'].map((label) => <span key={label} className="px-3 py-2">{label === 'ACTION' ? '' : label}</span>)}
                </div>
                {data.pendingActions.length === 0 && <p className="px-3 py-6 text-sm text-[#67758c]">No data to display</p>}
                {data.pendingActions.map((row) => (
                  <div key={row.transactionId} className="grid grid-cols-5 items-center border-b border-[#e3e8f0] py-3 text-xs">
                    <span className="px-3">{row.clientName}</span>
                    <span className="px-3">{typeLabel(row.type)} · {money(row.amount)}</span>
                    <span className="px-3">{row.dateLabel}</span>
                    <span className="px-3">{statusLabel(row.status)}</span>
                    <Link className="px-3 font-medium text-[#2458dc]" to={`/admin/clients/${row.clientId}`}>Review</Link>
                  </div>
                ))}
              </div>
            </section>
            <section className="mt-6 rounded-xl border border-[#e3e8f0] bg-white p-6">
              <h2 className="font-display text-xl">Financial activity</h2>
              <p className="text-xs text-[#67758c]">Net completed movement by day</p>
              <div className="mt-4">
                <PerformanceChart points={data.activity} onExplore={() => undefined} />
              </div>
            </section>
            <div className="mt-6 grid gap-6 xl:grid-cols-2">
              <List title="Recent transactions" rows={data.recentTransactions.map((row) => `${row.clientName} · ${typeLabel(row.type)} · ${money(row.amount, true)}`)} />
              <List title="Recent clients" rows={data.recentClients.map((row) => `${row.displayName} · ${row.email}`)} />
              <List title="Recent investments" rows={data.recentInvestments.filter((row) => row.amount > 0).map((row) => `${row.name} · ${money(row.amount)}`)} />
              <List title="Pending actions" rows={data.pendingActions.map((row) => `${row.reference} · ${row.clientName} · ${statusLabel(row.status)}`)} />
            </div>
          </>
        )}
      </Panel>
    </AdminShell>
  )
}

function Bar({ label, value, share }: { label: string; value: number; share: number }) {
  const width = barPaintPercent(value, share)
  return (
    <div>
      <div className="flex items-center justify-between text-sm">
        <span>{label}</span>
        <span className="text-[#67758c]">{money(value)} · {Math.round(share * 100)}%</span>
      </div>
      <div className="mt-2 h-2 rounded-full bg-[#edf3ff]">
        {width > 0 && <div className="h-2 rounded-full bg-[#2458dc]" style={{ width: `${width}%` }} />}
      </div>
    </div>
  )
}

function List({ title, rows }: { title: string; rows: string[] }) {
  return (
    <section className="rounded-xl border border-[#e3e8f0] bg-white p-6">
      <h2 className="font-display text-xl">{title}</h2>
      {rows.length === 0 ? <p className="mt-4 text-sm text-[#67758c]">No data to display</p> : (
        <ul className="mt-4 divide-y divide-[#e3e8f0] text-sm">
          {rows.map((row) => <li key={row} className="py-3">{row}</li>)}
        </ul>
      )}
    </section>
  )
}

export function AdminClients() {
  const [q, setQ] = useState('')
  const [query, setQuery] = useState('')
  const { data, error, loading, reload } = useResource(() => adminApi.clients(query), query)
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' })
  const [formError, setFormError] = useState('')
  const [notice, setNotice] = useState('')
  const [confirm, setConfirm] = useState<Confirm | null>(null)
  const [busy, setBusy] = useState(false)

  function ask(event: FormEvent) {
    event.preventDefault()
    setFormError('')
    const ready = clientCreateBody(form)
    if (!ready.ok) {
      setFormError(ready.message)
      return
    }
    setConfirm({
      title: 'Create client account',
      detail: `${ready.body.name} · ${ready.body.email}`,
      run: async () => {
        setBusy(true)
        try {
          const created = await adminApi.createClient(ready.body)
          setFormError('')
          setNotice(clientCreateNotice(created.emailSent))
          setForm({ name: '', email: '', password: '', confirm: '' })
          setConfirm(null)
          reload()
        } catch (cause) {
          setFormError(cause instanceof ApiError ? cause.message : 'Unable to create the client.')
          setConfirm(null)
        } finally {
          setBusy(false)
        }
      },
    })
  }

  return (
    <AdminShell crumb="Clients" title="Clients" subtitle="Manage client relationships, accounts and verification." actions={<a href="#create-client" className="inline-flex h-11 items-center rounded-lg bg-[#2458dc] px-4 text-sm font-medium text-white">Add client</a>}>
      {data && (
        <div className="mb-6 grid gap-4 sm:grid-cols-3">
          {[
            ['Total clients', String(data.total), 'Across all account states'],
            ['Active', String(data.items.filter((row) => row.status === 'Active').length), 'Accounts in good standing'],
            ['Other states', String(data.items.filter((row) => row.status !== 'Active').length), 'Verification or restricted accounts'],
          ].map(([label, value, note]) => (
            <section key={label} className="rounded-xl border border-[#e3e8f0] bg-white p-6">
              <p className="text-sm font-medium">{label}</p>
              <p className="mt-3 text-[28px] leading-[39px] font-semibold">{value}</p>
              <p className="mt-2 text-xs text-[#67758c]">{note}</p>
            </section>
          ))}
        </div>
      )}
      <form id="create-client" className="grid gap-3 rounded-xl border border-[#e3e8f0] bg-white p-6 md:grid-cols-2" onSubmit={ask}>
        <Field label="Full name"><input className={inputClass} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required /></Field>
        <Field label="Email"><input type="email" className={inputClass} value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} required /></Field>
        <Field label="Temporary password"><input type="password" className={inputClass} value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} autoComplete="new-password" /></Field>
        <Field label="Confirm password"><input type="password" className={inputClass} value={form.confirm} onChange={(event) => setForm({ ...form, confirm: event.target.value })} autoComplete="new-password" /></Field>
        {formError && <p className="text-sm text-[#896b24] md:col-span-2">{formError}</p>}
        {notice && <p className="text-sm text-[#16816b] md:col-span-2" role="status">{notice}</p>}
        <Button className="md:col-span-2 md:w-fit">Create client</Button>
      </form>
      <form className="mt-6 flex gap-3" onSubmit={(event) => { event.preventDefault(); setQuery(q.trim()) }}>
        <input className={`${inputClass} flex-1`} placeholder="Search name, email, or account id" value={q} onChange={(event) => setQ(event.target.value)} />
        <Button type="submit" variant="outline">Search</Button>
      </form>
      <section className="mt-4 overflow-x-auto rounded-xl border border-[#e3e8f0] bg-white">
        <Panel loading={loading} error={error} empty={!data?.items.length}>
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="bg-[#f5f7fb] text-[11px] tracking-wide text-[#67758c]">
              <tr><th className="px-4 py-3 font-medium">CLIENT</th><th className="px-4 py-3 font-medium">EMAIL</th><th className="px-4 py-3 font-medium">CASH</th><th className="px-4 py-3 font-medium">STATUS</th></tr>
            </thead>
            <tbody>
              {data?.items.map((row) => (
                <tr key={row.accountId} className="border-t border-[#e3e8f0]">
                  <td className="px-4 py-3"><Link className="font-medium text-[#2458dc]" to={`/admin/clients/${row.accountId}`}>{row.displayName}</Link><p className="text-xs text-[#67758c]">{row.accountId}</p></td>
                  <td className="px-4 py-3">{row.email}</td>
                  <td className="px-4 py-3">{money(row.availableCash)}</td>
                  <td className="px-4 py-3">{row.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
      </section>
      <ConfirmDialog confirm={confirm} busy={busy} onClose={() => setConfirm(null)} />
    </AdminShell>
  )
}

export function AdminClient() {
  const { id = '' } = useParams()
  const { data, error, loading, reload } = useResource(() => adminApi.client(id), id)
  const [confirm, setConfirm] = useState<Confirm | null>(null)
  const [busy, setBusy] = useState(false)
  const [statusError, setStatusError] = useState('')
  const [mfaNote, setMfaNote] = useState('')
  const client = data?.client
  const nextStatus = client?.status === 'Suspended' ? 'Active' : 'Suspended'

  async function clearMfa() {
    if (!client) return
    setBusy(true)
    setStatusError('')
    setMfaNote('')
    try {
      const result = await adminApi.resetClientMfa(client.accountId)
      setMfaNote(result.enrolled ? 'The authenticator is still on.' : 'The authenticator was cleared.')
    } catch (cause) {
      setStatusError(cause instanceof ApiError ? cause.message : 'Unable to clear the authenticator.')
    } finally {
      setBusy(false)
    }
  }

  function askStatus() {
    if (!client) return
    setStatusError('')
    setConfirm({
      title: nextStatus === 'Suspended' ? `Suspend ${client.displayName}` : `Activate ${client.displayName}`,
      detail: nextStatus === 'Suspended'
        ? 'The client is signed out and cannot sign in until the account is active again.'
        : 'The client can sign in again.',
      run: async () => {
        setBusy(true)
        try {
          await adminApi.setClientStatus(client.accountId, nextStatus)
          setConfirm(null)
          reload()
        } catch (cause) {
          setStatusError(cause instanceof ApiError ? cause.message : 'Unable to update the account status.')
          setConfirm(null)
        } finally {
          setBusy(false)
        }
      },
    })
  }

  return (
    <AdminShell crumb="Clients / Client details" title={client?.displayName || 'Client'} subtitle={client ? `Client ID ${client.accountId} · ${client.status}` : 'Profile, balance, and holdings.'} actions={client ? (
      <div className="flex flex-wrap gap-3">
        <button type="button" className="inline-flex h-11 items-center rounded-lg border border-[#e3e8f0] bg-white px-4 text-sm font-medium text-[#2458dc] disabled:opacity-50" disabled={busy} onClick={askStatus}>{nextStatus === 'Suspended' ? 'Suspend account' : 'Activate account'}</button>
        <Link to={`/admin/kyc/${client.accountId}`} className="inline-flex h-11 items-center rounded-lg border border-[#e3e8f0] bg-white px-4 text-sm font-medium text-[#2458dc]">Review KYC</Link>
        <button type="button" className="inline-flex h-11 items-center rounded-lg border border-[#e3e8f0] bg-white px-4 text-sm font-medium text-[#2458dc] disabled:opacity-50" disabled={busy} onClick={() => void clearMfa()}>Clear authenticator</button>
        <Link to={`/admin/funds/${encodeURIComponent(client.accountId)}`} className="inline-flex h-11 items-center rounded-lg bg-[#2458dc] px-4 text-sm font-medium text-white">View cash account</Link>
      </div>
    ) : undefined}>
      {mfaNote && <p className="mb-4 text-sm text-[#16816b]" role="status">{mfaNote}</p>}
      {statusError && <p className="mb-4 text-sm text-[#896b24]" role="alert">{statusError}</p>}
      <Panel loading={loading} error={error}>
        {data && (
          <>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {[
                ['Portfolio value', money(data.client.summary.currentBalance), 'Across this client account'],
                ['Invested value', money(data.client.summary.activelyInvested), 'Recorded investment positions'],
                ['Cash balance', money(data.client.availableCash), 'GBP cash account'],
                ['Account status', data.client.status, 'Recorded on the client'],
              ].map(([label, value, note]) => (
                <section key={label} className="rounded-xl border border-[#e3e8f0] bg-white p-6">
                  <p className="text-sm font-medium">{label}</p>
                  <p className="mt-3 text-[28px] leading-[39px] font-semibold">{value}</p>
                  <p className="mt-2 text-xs text-[#67758c]">{note}</p>
                </section>
              ))}
            </div>
            <div className="mt-6 grid gap-6 xl:grid-cols-2">
              <section className="rounded-xl border border-[#e3e8f0] bg-white p-6 text-sm">
                <h2 className="font-display text-xl">Client information</h2>
                <dl className="mt-4">
                  <Row label="Email" value={data.client.email} />
                  <Row label="Account" value={data.client.accountId} />
                  <Row label="Account status" value={data.client.status} />
                </dl>
              </section>
              <section className="rounded-xl border border-[#e3e8f0] bg-white p-6">
                <h2 className="font-display text-xl">Investments</h2>
                {data.investments.length === 0 ? <p className="mt-3 text-sm text-[#67758c]">No data to display</p> : (
                  <ul className="mt-3 divide-y divide-[#e3e8f0] text-sm">
                    {data.investments.map((row) => <li key={row.investmentId} className="flex justify-between gap-4 py-3"><span>{row.name}</span><span>{money(row.amount)} · {row.status}</span></li>)}
                  </ul>
                )}
              </section>
            </div>
            <div className="mt-6 space-y-6">
              <Simple title="Transactions" rows={data.transactions.map((row) => `${row.dateLabel} · ${row.type} · ${money(row.amount, true)} · ${row.status}`)} />
              <Simple title="Bonds" rows={data.bonds.map((row) => `${row.bondId} · ${row.units} units · ${money(row.amount)}`)} />
              <Simple title="Stocks" rows={data.stocks.map((row) => `${row.stockId} · ${row.units} units · ${money(row.amount)}`)} />
            </div>
          </>
        )}
      </Panel>
      <ConfirmDialog confirm={confirm} busy={busy} onClose={() => setConfirm(null)} />
    </AdminShell>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return <div className="flex justify-between gap-4"><dt className="text-[#67758c]">{label}</dt><dd>{value}</dd></div>
}

function Simple({ title, rows }: { title: string; rows: string[] }) {
  return (
    <section className="rounded-xl border border-[#e3e8f0] bg-white p-6">
      <h2 className="font-display text-xl">{title}</h2>
      {rows.length === 0 ? <p className="mt-3 text-sm text-[#67758c]">No data to display</p> : <ul className="mt-3 space-y-2 text-sm">{rows.map((row, index) => <li key={`${row}-${index}`}>{row}</li>)}</ul>}
    </section>
  )
}

const TYPES = ['DEPOSIT', 'WITHDRAWAL', 'INVESTMENT_PURCHASE', 'INVESTMENT_SALE', 'BOND_PURCHASE', 'BOND_MATURITY', 'DIVIDEND', 'INTEREST', 'FEE', 'REFUND', 'ADJUSTMENT']

export function AdminTransactions() {
  const [status, setStatus] = useState('')
  const [skip, setSkip] = useState(0)
  const shape = useRef<ListShape>('array')
  const { data, error, loading, reload } = useResource(async () => {
    const list = await adminApi.transactions(status ? `&status=${status}` : '', skip, shape.current)
    shape.current = list.shape
    return list
  }, `${status || 'all'}-${skip}`)
  const clients = useResource(() => adminApi.clients(), 'clients')
  const stocks = useResource(() => adminApi.stocks(), 'txn-stocks')
  const bonds = useResource(() => adminApi.bonds(), 'txn-bonds')
  const [form, setForm] = useState({ clientId: '', type: 'DEPOSIT', amount: '', description: '', status: 'COMPLETED', direction: 'credit', stockId: '', bondId: '', units: '' })
  const [formError, setFormError] = useState('')
  const [statusError, setStatusError] = useState('')
  const [confirm, setConfirm] = useState<Confirm | null>(null)
  const [busy, setBusy] = useState(false)
  const selected = clients.data?.items.find((row) => row.accountId === form.clientId)
  const stockMove = form.type === 'INVESTMENT_PURCHASE' || form.type === 'INVESTMENT_SALE'
  const bondMove = form.type === 'BOND_PURCHASE' || form.type === 'BOND_MATURITY'
  const selectedStock = stocks.data?.items.find((row) => row.stockId === form.stockId)
  const selectedBond = bonds.data?.items.find((row) => row.bondId === form.bondId)

  function withBondAmount<T extends { type: string; bondId: string; units: string; amount: string }>(next: T): T {
    if (next.type !== 'BOND_PURCHASE' && next.type !== 'BOND_MATURITY') return next
    const face = bonds.data?.items.find((row) => row.bondId === next.bondId)?.faceValue
    const amount = bondPurchaseAmount(next.units, face)
    return amount == null ? next : { ...next, amount }
  }

  function ask(event: FormEvent) {
    event.preventDefault()
    const amount = Number(form.amount)
    const units = Number(form.units)
    if (!selected || !(amount > 0)) {
      setFormError('Choose a client and enter an amount greater than zero.')
      return
    }
    if (stockMove && (!form.stockId || !(units > 0))) {
      setFormError('Choose a stock and enter the number of units.')
      return
    }
    if (bondMove && (!form.bondId || !(units > 0))) {
      setFormError('Choose a bond and enter the number of units.')
      return
    }
    setFormError('')
    setConfirm({
      title: `${form.type.replaceAll('_', ' ')} for ${selected.displayName}`,
      detail: `${money(amount)} · ${form.status} · account ${selected.accountId}`,
      run: async () => {
        setBusy(true)
        try {
          await adminApi.createTransaction({
            clientId: form.clientId,
            type: form.type,
            amount,
            currency: 'GBP',
            status: form.status,
            description: form.description,
            direction: form.type === 'ADJUSTMENT' ? form.direction : undefined,
            stockId: stockMove ? form.stockId : undefined,
            bondId: bondMove ? form.bondId : undefined,
            units: stockMove || bondMove ? units : undefined,
          })
          setForm({ ...form, amount: '', description: '', units: '' })
          setConfirm(null)
          reload()
        } catch (cause) {
          setFormError(cause instanceof ApiError ? cause.message : 'Unable to record the transaction.')
          setConfirm(null)
        } finally {
          setBusy(false)
        }
      },
    })
  }

  return (
    <AdminShell title="Transactions" subtitle="Record a movement against a client. The balance changes only with the transaction and its audit row.">
      <form className="grid gap-3 rounded-xl border border-[#e3e8f0] bg-white p-6 md:grid-cols-2" onSubmit={ask}>
        <Field label="Client">
          <select className={inputClass} value={form.clientId} onChange={(event) => setForm({ ...form, clientId: event.target.value })} required>
            <option value="">Select a client</option>
            {clients.data?.items.map((row) => <option key={row.accountId} value={row.accountId}>{row.displayName} · {row.accountId}</option>)}
          </select>
        </Field>
        <Field label="Type">
          <select className={inputClass} value={form.type} onChange={(event) => setForm(withBondAmount({ ...form, type: event.target.value }))}>
            {TYPES.map((type) => <option key={type}>{type}</option>)}
          </select>
        </Field>
        <Field label="Amount (GBP)"><input className={inputClass} inputMode="decimal" value={form.amount} onChange={(event) => setForm({ ...form, amount: event.target.value })} required /></Field>
        <Field label="Status">
          <select className={inputClass} value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}>
            {['DRAFT', 'PENDING', 'COMPLETED', 'FAILED', 'CANCELLED'].map((item) => <option key={item} value={item}>{statusLabel(item)}</option>)}
          </select>
        </Field>
        {form.type === 'ADJUSTMENT' && (
          <Field label="Direction">
            <select className={inputClass} value={form.direction} onChange={(event) => setForm({ ...form, direction: event.target.value })}>
              <option value="credit">Credit</option>
              <option value="debit">Debit</option>
            </select>
          </Field>
        )}
        <Field label="Description"><input className={inputClass} maxLength={500} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></Field>
        <Button className="h-11 self-end md:w-fit" disabled={busy || Boolean(confirm)}>Record transaction</Button>
        {formError && <div className="md:col-span-2"><AccountAlert message={formError} /></div>}
        {stockMove && (
          <>
            <Field label="Stock">
              <select className={inputClass} value={form.stockId} onChange={(event) => setForm({ ...form, stockId: event.target.value })} required>
                <option value="">Select a stock</option>
                {stocks.data?.items.map((row) => <option key={row.stockId} value={row.stockId}>{row.symbol} · {row.companyName} · {quantityLabel(row.availableQuantity)}</option>)}
              </select>
            </Field>
            <Field label="Units"><input className={inputClass} inputMode="decimal" value={form.units} onChange={(event) => setForm({ ...form, units: event.target.value })} required /></Field>
            {selectedStock && <p className="text-sm text-[#67758c] md:col-span-2">{quantityLabel(selectedStock.availableQuantity)}</p>}
          </>
        )}
        {bondMove && (
          <>
            <Field label="Bond">
              <select className={inputClass} value={form.bondId} onChange={(event) => setForm(withBondAmount({ ...form, bondId: event.target.value }))} required>
                <option value="">Select a bond</option>
                {bonds.data?.items.map((row) => <option key={row.bondId} value={row.bondId}>{row.code} · {row.name}</option>)}
              </select>
            </Field>
            <Field label="Units"><input className={inputClass} inputMode="decimal" value={form.units} onChange={(event) => setForm(withBondAmount({ ...form, units: event.target.value }))} required /></Field>
            {selectedBond && <p className="text-sm text-[#67758c] md:col-span-2">Face value {money(selectedBond.faceValue)} per unit</p>}
          </>
        )}
      </form>
      <div className="mt-6 flex flex-wrap gap-2">
        {['', 'DRAFT', 'PENDING', 'COMPLETED', 'FAILED', 'CANCELLED', 'REVERSED'].map((item) => (
          <button key={item || 'all'} type="button" className={`rounded-lg px-3 py-2 text-sm ${status === item ? 'bg-[#edf3ff] text-[#2458dc]' : 'bg-white text-[#67758c]'}`} onClick={() => { setStatus(item); setSkip(0) }}>{item ? statusLabel(item) : 'All'}</button>
        ))}
      </div>
      <TxnTable rows={data?.items ?? []} loading={loading} error={error} onStatus={async (row, next) => {
        setConfirm({
          title: `Update ${row.reference}`,
          detail: `${row.clientName} · ${money(Math.abs(row.amount))} · ${row.status} to ${next}`,
          run: async () => {
            setBusy(true)
            setStatusError('')
            try {
              const decision = transactionUpdateBody(next, row.clientId)
              if (!decision.ok) {
                setStatusError(decision.reason)
                setConfirm(null)
                return
              }
              await adminApi.updateTransaction(row.reference, decision.body)
              setConfirm(null)
              reload()
            } catch (cause) {
              setStatusError(cause instanceof ApiError ? cause.message : 'Unable to update the status.')
              setConfirm(null)
            } finally {
              setBusy(false)
            }
          },
        })
      }} />
      <RecordPager skip={skip} limit={data?.limit ?? LIST_LIMIT} count={data?.items.length ?? 0} total={data?.total ?? null} onSkip={setSkip} />
      {statusError && <p className="mt-3 text-sm text-[#896b24]" role="alert">{statusError}</p>}
      <ConfirmDialog confirm={confirm} busy={busy} onClose={() => setConfirm(null)} />
    </AdminShell>
  )
}

function TxnTable({ rows, loading, error, onStatus }: { rows: AdminTransaction[]; loading: boolean; error: string; onStatus: (row: AdminTransaction, status: string) => void }) {
  return (
    <section className="mt-4 overflow-x-auto rounded-xl border border-[#e3e8f0] bg-white">
      <Panel loading={loading} error={error} empty={rows.length === 0}>
        <table className="w-full min-w-[860px] text-left text-sm">
          <thead className="bg-[#f5f7fb] text-[11px] text-[#67758c]"><tr><th className="px-4 py-3 font-medium">RECORD</th><th className="px-4 py-3 font-medium">CLIENT</th><th className="px-4 py-3 font-medium">AMOUNT</th><th className="px-4 py-3 font-medium">STATUS</th></tr></thead>
          <tbody>
            {rows.map((row) => (
              <tr key={`${row.transactionId}-${row.clientId}`} className="border-t border-[#e3e8f0]">
                <td className="px-4 py-3">{typeLabel(row.type)}<p className="text-xs text-[#67758c]">{row.reference} · {row.dateLabel}</p><Link to={transactionPath(row.reference, row.clientId)} className="text-xs font-medium text-[#2458dc]">Review</Link></td>
                <td className="px-4 py-3">{row.clientName}</td>
                <td className="px-4 py-3">{money(row.amount, true)}</td>
                <td className="px-4 py-3">
                  <select className="h-9 rounded-lg border border-[#e3e8f0] px-2" value={row.status} onChange={(event) => onStatus(row, event.target.value)}>
                    {['DRAFT', 'PENDING', 'COMPLETED', 'FAILED', 'CANCELLED', 'REVERSED'].map((item) => <option key={item} value={item}>{statusLabel(item)}</option>)}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>
    </section>
  )
}

export function AdminInvestments() {
  const [skip, setSkip] = useState(0)
  const shape = useRef<ListShape>('array')
  const { data, error, loading } = useResource(async () => {
    const list = await adminApi.investments('', skip, shape.current)
    shape.current = list.shape
    return list
  }, `investments-${skip}`)
  const clients = useResource(() => adminApi.clients(), 'clients')
  const rows = data?.items ?? []
  const names = new Map(clients.data?.items.map((row) => [row.accountId, row.displayName]) ?? [])
  const invested = rows.reduce((sum, row) => sum + row.amount, 0)
  const active = rows.filter((row) => /active/i.test(row.status)).length
  const pending = rows.filter((row) => /pending/i.test(row.status)).length
  return (
    <AdminShell crumb="Investments" title="Investments" subtitle="Monitor client holdings. Assign bonds and stocks from Transactions.">
      <div className="grid gap-6 lg:grid-cols-3">
        <MetricCard label="Invested capital" value={money(invested)} caption="Across the current list" />
        <MetricCard label="Active investments" value={String(active)} caption="All client accounts" />
        <MetricCard label="Pending allocations" value={String(pending)} caption="Awaiting approval" />
      </div>
      <section className="mt-6 overflow-x-auto rounded-xl border border-[#e3e8f0] bg-white p-6">
        <h2 className="font-display text-xl">Investment register</h2>
        <Panel loading={loading} error={error} empty={rows.length === 0}>
          <table className="mt-5 w-full min-w-[860px] text-left text-sm">
            <thead className="bg-[#f5f7fb] text-[11px] font-medium text-[#67758c]"><tr><th className="px-3 py-3">INVESTMENT</th><th className="px-3 py-3">CLIENT</th><th className="px-3 py-3">ASSET</th><th className="px-3 py-3">CURRENT VALUE</th><th className="px-3 py-3">STATUS</th><th className="px-3 py-3" /></tr></thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.investmentId} className="border-b border-[#e3e8f0]">
                  <td className="px-3 py-3">{row.investmentId}</td>
                  <td className="px-3 py-3">{names.get(row.clientId) ?? row.clientId}</td>
                  <td className="px-3 py-3">{row.name}</td>
                  <td className="px-3 py-3">{money(row.amount)}</td>
                  <td className={`px-3 py-3 ${/active/i.test(row.status) ? 'text-[#16816b]' : 'text-[#896b24]'}`}>{row.status}</td>
                  <td className="px-3 py-3"><Link to={`/admin/investments/${encodeURIComponent(row.investmentId)}`} className="font-medium text-[#2458dc]">View</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
        <RecordPager skip={skip} limit={data?.limit ?? LIST_LIMIT} count={rows.length} total={data?.total ?? null} onSkip={setSkip} />
      </section>
    </AdminShell>
  )
}

export function AdminBonds() {
  return <Catalog kind="bond" />
}

export function AdminStocks() {
  return <Catalog kind="stock" />
}

function Catalog({ kind }: { kind: 'bond' | 'stock' }) {
  const bonds = useResource(adminApi.bonds, `bonds-${kind}`)
  const stocks = useResource(adminApi.stocks, `stocks-${kind}`)
  const active = kind === 'bond' ? bonds : stocks
  const { error, loading, reload } = active
  const rows = kind === 'bond'
    ? (bonds.data?.items ?? []).map((row) => ({ id: row.bondId, title: row.name, code: row.code, detail: money(row.faceValue), status: row.status }))
    : (stocks.data?.items ?? []).map((row) => ({ id: row.stockId, title: row.companyName, code: row.symbol, detail: `${money(row.currentPrice)} · ${quantityLabel(row.availableQuantity)}`, status: row.status }))
  const [formError, setFormError] = useState('')
  const [confirm, setConfirm] = useState<Confirm | null>(null)
  const [busy, setBusy] = useState(false)
  const title = kind === 'bond' ? 'Bonds' : 'Stocks'

  return (
    <AdminShell title={title} subtitle={kind === 'bond' ? 'Issue and maintain the bond book. Clients can view active bonds only.' : 'Maintain listed stocks. Clients can view active stocks and their own holdings.'}>
      <form className="grid gap-3 rounded-xl border border-[#e3e8f0] bg-white p-6 md:grid-cols-2" onSubmit={(event) => {
        event.preventDefault()
        const formElement = event.currentTarget
        const form = new FormData(formElement)
        const name = String(form.get('name') || '')
        const amount = kind === 'bond' ? Number(form.get('face')) : Number(form.get('price'))
        if (!name.trim() || !(amount > 0)) {
          setFormError(kind === 'bond' ? 'Enter a name and a face value greater than zero.' : 'Enter a company and a price greater than zero.')
          return
        }
        setFormError('')
        setConfirm({
          title: `Create ${kind} ${name}`,
          detail: kind === 'bond' ? `${name} · face ${money(Number(form.get('face')))}` : `${name} · ${money(Number(form.get('price')))}`,
          run: async () => {
            setBusy(true)
            try {
              if (kind === 'bond') {
                await adminApi.createBond({
                  name,
                  code: String(form.get('code') || ''),
                  issuer: String(form.get('issuer') || ''),
                  faceValue: Number(form.get('face')),
                  minimumInvestment: Number(form.get('minimum') || 0),
                  couponRate: Number(form.get('coupon') || 0),
                  totalAvailableUnits: Number(form.get('units') || 0),
                  currency: 'GBP',
                  status: 'ACTIVE',
                })
              } else {
                await adminApi.createStock({
                  symbol: String(form.get('symbol') || ''),
                  companyName: name,
                  exchange: String(form.get('exchange') || ''),
                  sector: String(form.get('sector') || ''),
                  currentPrice: Number(form.get('price')),
                  availableQuantity: Number(form.get('quantity') || 0),
                  currency: 'GBP',
                  status: 'ACTIVE',
                })
              }
              formElement.reset()
              setConfirm(null)
              reload()
            } catch (cause) {
              setFormError(cause instanceof ApiError ? cause.message : 'Unable to save the record.')
              setConfirm(null)
            } finally {
              setBusy(false)
            }
          },
        })
      }}>
        {kind === 'bond' ? (
          <>
            <Field label="Name"><input name="name" className={inputClass} required /></Field>
            <Field label="Code"><input name="code" className={inputClass} required /></Field>
            <Field label="Issuer"><input name="issuer" className={inputClass} /></Field>
            <Field label="Face value"><input name="face" className={inputClass} inputMode="decimal" required /></Field>
            <Field label="Minimum"><input name="minimum" className={inputClass} inputMode="decimal" defaultValue="0" /></Field>
            <Field label="Coupon %"><input name="coupon" className={inputClass} inputMode="decimal" defaultValue="0" /></Field>
            <Field label="Units available"><input name="units" className={inputClass} inputMode="decimal" defaultValue="0" /></Field>
          </>
        ) : (
          <>
            <Field label="Company"><input name="name" className={inputClass} required /></Field>
            <Field label="Symbol"><input name="symbol" className={inputClass} required /></Field>
            <Field label="Exchange"><input name="exchange" className={inputClass} /></Field>
            <Field label="Sector"><input name="sector" className={inputClass} /></Field>
            <Field label="Price (GBP)"><input name="price" className={inputClass} inputMode="decimal" required /></Field>
            <Field label="Quantity available"><input name="quantity" className={inputClass} inputMode="decimal" defaultValue="0" /></Field>
            <p className="text-xs text-[#67758c] md:col-span-2">Purchases are refused when quantity available is zero.</p>
          </>
        )}
        {formError && <p className="text-sm text-[#896b24] md:col-span-2" role="alert">{formError}</p>}
        <Button className="md:w-fit" disabled={busy || Boolean(confirm)}>Save {kind}</Button>
      </form>
      <section className="mt-6 overflow-x-auto rounded-xl border border-[#e3e8f0] bg-white">
        <Panel loading={loading} error={error} empty={rows.length === 0}>
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="bg-[#f5f7fb] text-[11px] text-[#67758c]"><tr><th className="px-4 py-3 font-medium">NAME</th><th className="px-4 py-3 font-medium">DETAIL</th><th className="px-4 py-3 font-medium">STATUS</th></tr></thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} className="border-t border-[#e3e8f0]">
                  <td className="px-4 py-3">{row.title}<p className="text-xs text-[#67758c]">{row.code}</p></td>
                  <td className="px-4 py-3">{row.detail}</td>
                  <td className="px-4 py-3">
                    <select className="h-9 rounded-lg border border-[#e3e8f0] px-2" value={row.status} onChange={(event) => {
                      const next = event.target.value
                      setConfirm({
                        title: `Change status of ${row.code}`,
                        detail: `${row.status} to ${next}`,
                        run: async () => {
                          setBusy(true)
                          try {
                            if (kind === 'bond') await adminApi.updateBond(row.id, { status: next })
                            else await adminApi.updateStock(row.id, { status: next })
                            setConfirm(null)
                            reload()
                          } catch (cause) {
                            setFormError(cause instanceof ApiError ? cause.message : 'Unable to update the status.')
                            setConfirm(null)
                          } finally {
                            setBusy(false)
                          }
                        },
                      })
                    }}>
                      {(kind === 'bond' ? ['DRAFT', 'ACTIVE', 'SUSPENDED', 'MATURED', 'CLOSED'] : ['ACTIVE', 'SUSPENDED', 'CLOSED']).map((item) => <option key={item}>{item}</option>)}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
      </section>
      <ConfirmDialog confirm={confirm} busy={busy} onClose={() => setConfirm(null)} />
    </AdminShell>
  )
}

const reportKinds = [
  ['Portfolio performance', 'AUM, valuation and growth'],
  ['Client funding', 'Deposits and withdrawals'],
  ['KYC operations', 'Queue, outcomes and ageing'],
  ['Investment allocation', 'Client and asset exposure'],
] as const

const reportClock = new Date()
const reportPeriod = {
  now: new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric' }).format(reportClock),
  start: new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(reportClock.getFullYear(), reportClock.getMonth(), 1)),
  end: new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }).format(reportClock),
}

export function AdminReports() {
  const { data, error, loading } = useResource(adminApi.reports, 'reports')
  const [picked, setPicked] = useState('')
  const now = reportPeriod.now
  const start = reportPeriod.start
  const end = reportPeriod.end
  const funding = (data?.byType ?? []).filter((row) => /deposit|withdraw/i.test(row.type))
  const net = funding.reduce((sum, row) => sum + (/withdraw/i.test(row.type) ? -Math.abs(row.amount) : Math.abs(row.amount)), 0)
  return (
    <AdminShell crumb="Reports" title="Reports" subtitle="Build operational and portfolio reports for your team." actions={<button type="button" className="inline-flex h-11 items-center rounded-lg bg-[#2458dc] px-4 text-sm font-medium text-white" onClick={() => setPicked(reportKinds[0][0])}>Generate report</button>}>
      <Panel loading={loading} error={error}>
        {data && (
          <>
            <div className="grid gap-6 lg:grid-cols-3">
              <MetricCard label="Reporting period" value={now.split(' ')[0]} caption={`${start} – ${end}`} />
              <MetricCard label="AUM at period end" value={money(data.portfolioSummary.currentBalance)} caption="GBP equivalent" />
              <MetricCard label="Net funding" value={money(net, true)} caption="Deposits less withdrawals" />
            </div>
            <section className="mt-6 overflow-x-auto rounded-xl border border-[#e3e8f0] bg-white p-6">
              <h2 className="font-display text-xl">Available reports</h2>
              <table className="mt-5 w-full min-w-[720px] text-left text-sm">
                <thead className="bg-[#f5f7fb] text-[11px] font-medium text-[#67758c]"><tr><th className="px-3 py-3">REPORT</th><th className="px-3 py-3">INCLUDES</th><th className="px-3 py-3">PERIOD</th><th className="px-3 py-3">FORMAT</th><th className="px-3 py-3" /></tr></thead>
                <tbody>
                  {reportKinds.map(([title, includes]) => (
                    <tr key={title} className="border-b border-[#e3e8f0]">
                      <td className="px-3 py-3">{title}</td>
                      <td className="px-3 py-3">{includes}</td>
                      <td className="px-3 py-3">{now}</td>
                      <td className="px-3 py-3">On screen</td>
                      <td className="px-3 py-3"><button type="button" className="font-medium text-[#2458dc]" onClick={() => setPicked(title)}>Generate</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
            <Dialog open={Boolean(picked)} onOpenChange={(open) => !open && setPicked('')}>
              <DialogContent>
                <DialogTitle>{picked || 'Generate report'}</DialogTitle>
                <DialogDescription>This desk does not write a PDF or CSV. The figures below are live for {now}.</DialogDescription>
                <div className="mt-5 grid gap-3 text-sm">
                  <p>Period {start} – {end}</p>
                  <p>Format On screen</p>
                  {data && (
                    <ul className="space-y-2 text-[#67758c]">
                      <li>Portfolio value {money(data.portfolioSummary.currentBalance)}</li>
                      <li>Cash {money(data.portfolioSummary.availableCash)}</li>
                      <li>Invested {money(data.portfolioSummary.activelyInvested)}</li>
                    </ul>
                  )}
                </div>
                <button type="button" className="mt-6 h-11 w-full rounded-lg bg-[#2458dc] text-sm font-medium text-white" onClick={() => setPicked('')}>Close</button>
              </DialogContent>
            </Dialog>
            {picked && (
              <section className="mt-6 rounded-xl border border-[#e3e8f0] bg-white p-6">
                <h2 className="font-display text-xl">{picked}</h2>
                <p className="mt-2 text-sm text-[#67758c]">This desk does not write a PDF or CSV. These are the live figures for {now}.</p>
                <ul className="mt-4 space-y-2 text-sm">
                  <li>Portfolio value {money(data.portfolioSummary.currentBalance)}</li>
                  <li>Cash {money(data.portfolioSummary.availableCash)}</li>
                  <li>Invested {money(data.portfolioSummary.activelyInvested)}</li>
                  {(data.byType ?? []).map((row) => <li key={row.type}>{row.type} · {row.count} · {money(row.amount, true)}</li>)}
                </ul>
              </section>
            )}
          </>
        )}
      </Panel>
    </AdminShell>
  )
}

function MetricCard({ label, value, caption }: { label: string; value: string; caption: string }) {
  return (
    <section className="flex min-h-[126px] flex-col gap-[7px] rounded-xl border border-[#e3e8f0] bg-white p-5">
      <div className="flex items-center gap-2">
        <p className="text-xs leading-[17px] text-[#67758c]">{label}</p>
        <span className="ml-auto"><FigmaIcon name="wallet" /></span>
      </div>
      <p className="text-[28px] leading-[39px] font-semibold text-[#1b2846]">{value}</p>
      <p className="text-xs leading-[17px] text-[#67758c]">{caption}</p>
    </section>
  )
}

type AdminPrefs = { funding: boolean; kyc: boolean; reports: boolean; mfa: boolean; devices: boolean }

function loadAdminPrefs(): AdminPrefs {
  const defaults = { funding: true, kyc: true, reports: true, mfa: false, devices: true }
  try {
    const raw = localStorage.getItem('citi-admin-settings')
    return raw ? { ...defaults, ...JSON.parse(raw) as Partial<AdminPrefs> } : defaults
  } catch {
    return defaults
  }
}

export function AdminSettings() {
  const { data, error, loading } = useResource(adminApi.settings, 'settings')
  const [prefs, setPrefs] = useState<AdminPrefs>(loadAdminPrefs)
  const [note, setNote] = useState('')
  function toggle(key: keyof AdminPrefs) {
    setPrefs((current) => ({ ...current, [key]: !current[key] }))
  }
  return (
    <AdminShell crumb="Settings" title="Settings" subtitle="Workspace preferences, operational defaults and notifications." actions={<button type="button" className="inline-flex h-11 items-center rounded-lg bg-[#2458dc] px-4 text-sm font-medium text-white" onClick={() => { localStorage.setItem('citi-admin-settings', JSON.stringify(prefs)); setNote('Saved on this browser. The API does not store workspace preferences.') }}>Save settings</button>}>
      <Panel loading={loading} error={error}>
        {data && (
          <div className="grid gap-6">
            {note && <p className="text-sm text-[#67758c]">{note}</p>}
            <section className="rounded-xl border border-[#e3e8f0] bg-white p-6">
              <h2 className="font-display text-xl">Organisation</h2>
              <div className="mt-5 grid gap-6 md:grid-cols-2">
                <Row label="Workspace" value="Citi Prime Brokerage" />
                <Row label="Default currency" value="GBP" />
                <Row label="Timezone" value="Europe / London" />
                <Row label="Report date format" value="DD MMM YYYY" />
                <Row label="Current role" value={data.role === 'ADMIN' ? 'Administrator' : data.role} />
                <Row label="Approval workflow" value="Recorded by an administrator" />
              </div>
            </section>
            <section className="rounded-xl border border-[#e3e8f0] bg-white p-6">
              <h2 className="font-display text-xl">Operations alerts</h2>
              <Pref label="Funding approvals" body="Notify me about pending deposits and withdrawals." on={prefs.funding} onClick={() => toggle('funding')} />
              <Pref label="KYC reviews" body="Notify me when verification is ready for review." on={prefs.kyc} onClick={() => toggle('kyc')} />
              <Pref label="Report delivery" body="Notify me when report generation is complete." on={prefs.reports} onClick={() => toggle('reports')} />
            </section>
            <section className="rounded-xl border border-[#e3e8f0] bg-white p-6">
              <h2 className="font-display text-xl">Access preferences</h2>
              <p className="mt-2 text-sm text-[#67758c]">Each person turns on their own authenticator. A saved switch on this page does not enrol anyone else.</p>
              <MfaPanel />
              <Pref label="New-device alerts" body="Notify staff when a new device signs in." on={prefs.devices} onClick={() => toggle('devices')} />
            </section>
            <AdminPasswordChange accountId={data.accountId} />
          </div>
        )}
      </Panel>
    </AdminShell>
  )
}

function AdminPasswordChange({ accountId }: { accountId: string }) {
  const [currentPassword, setCurrentPassword] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [busy, setBusy] = useState(false)
  async function submit(event: FormEvent) {
    event.preventDefault()
    setSuccess('')
    if (!currentPassword) {
      setError('Enter your password.')
      return
    }
    const issue = passwordIssue(password, confirm)
    if (issue) {
      setError(issue)
      return
    }
    setBusy(true)
    setError('')
    try {
      await adminApi.setAdminPassword(accountId, { password, currentPassword })
      setCurrentPassword('')
      setPassword('')
      setConfirm('')
      setSuccess('Your password was updated.')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to update the password.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <section className="rounded-xl border border-[#e3e8f0] bg-white p-6">
      <h2 className="font-display text-xl">Password</h2>
      <p className="mt-2 text-sm text-[#67758c]">Change the password for the administrator who is signed in.</p>
      <form className="mt-5 grid max-w-md gap-4" onSubmit={(event) => { void submit(event) }}>
        <Field label="Current password"><input type="password" autoComplete="current-password" className={inputClass} value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} /></Field>
        <Field label="New password"><input type="password" autoComplete="new-password" className={inputClass} value={password} onChange={(event) => setPassword(event.target.value)} /></Field>
        <Field label="Confirm new password"><input type="password" autoComplete="new-password" className={inputClass} value={confirm} onChange={(event) => setConfirm(event.target.value)} /></Field>
        {error && <p className="text-sm text-[#896b24]" role="alert">{error}</p>}
        {success && <p className="text-sm text-[#16816b]" role="status">{success}</p>}
        <Button className="w-fit" disabled={busy}>{busy ? 'Saving…' : 'Change password'}</Button>
      </form>
    </section>
  )
}

function Pref({ label, body, on, onClick, disabled = false }: { label: string; body: string; on: boolean; onClick?: () => void; disabled?: boolean }) {
  return (
    <div className="mt-4 flex items-center justify-between gap-4 border-b border-[#e3e8f0] py-3">
      <div>
        <p className="text-sm font-medium text-[#1b2846]">{label}</p>
        <p className="mt-1 text-sm text-[#67758c]">{body}</p>
      </div>
      <button type="button" aria-pressed={on} disabled={disabled} onClick={onClick}><FigmaIcon name={on ? 'toggleOn' : 'toggleOff'} /></button>
    </div>
  )
}

export type AdminSummary = Summary
export type AdminClientRow = ClientRow
export type AdminBond = Bond
