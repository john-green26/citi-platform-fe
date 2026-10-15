import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import { PerformanceChart } from '@/components/Charts'
import { AdminShell } from '@/components/AdminShell'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { adminApi, type AdminInvestment, type AdminTransaction, type Bond, type ClientRow, type Summary } from '@/lib/admin'
import { ApiError } from '@/lib/api'
import { money } from '@/lib/format'

type Confirm = { title: string; detail: string; run: () => Promise<void> }

function useResource<T>(load: () => Promise<T>, key: string) {
  const loadRef = useRef(load)
  loadRef.current = load
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [tick, setTick] = useState(0)
  useEffect(() => {
    let live = true
    setLoading(true)
    setError('')
    loadRef.current()
      .then((next) => { if (live) setData(next) })
      .catch((cause: unknown) => { if (live) setError(cause instanceof Error ? cause.message : 'Unable to load this page.') })
      .finally(() => { if (live) setLoading(false) })
    return () => { live = false }
  }, [key, tick])
  return { data, error, loading, reload: () => setTick((value) => value + 1) }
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
  const cards = data
    ? [
        ['Total clients', String(data.totalClients)],
        ['Total assets', money(data.totalAssets)],
        ['Total investments', String(data.totalInvestments)],
        ['Total transactions', String(data.totalTransactions)],
        ['Pending transactions', String(data.pendingTransactions)],
        ['Active bonds', String(data.activeBonds)],
        ['Active stocks', String(data.activeStocks)],
      ]
    : []
  return (
    <AdminShell title="Administration" subtitle="Figures are counted from the accounts stored in the database.">
      <Panel loading={loading} error={error}>
        {data && (
          <>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {cards.map(([label, value]) => (
                <section key={label} className="rounded-xl border border-[#e3e8f0] bg-white p-5">
                  <p className="text-xs text-[#67758c]">{label}</p>
                  <p className="mt-2 font-display text-2xl">{value}</p>
                </section>
              ))}
            </div>
            <section className="mt-6 rounded-xl border border-[#e3e8f0] bg-white p-6">
              <h2 className="font-display text-xl">Financial activity</h2>
              <p className="text-xs text-[#67758c]">Net completed movement by day</p>
              <div className="mt-4">
                <PerformanceChart points={data.activity} onExplore={() => undefined} />
              </div>
            </section>
            <div className="mt-6 grid gap-6 xl:grid-cols-2">
              <List title="Recent transactions" rows={data.recentTransactions.map((row) => `${row.clientName} · ${row.type} · ${money(row.amount, true)}`)} />
              <List title="Recent clients" rows={data.recentClients.map((row) => `${row.displayName} · ${row.email}`)} />
              <List title="Recent investments" rows={data.recentInvestments.map((row) => `${row.name} · ${money(row.amount)}`)} />
              <List title="Pending actions" rows={data.pendingActions.map((row) => `${row.reference} · ${row.clientName} · ${row.status}`)} />
            </div>
          </>
        )}
      </Panel>
    </AdminShell>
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
    if (form.password !== form.confirm) {
      setFormError('Enter the same password in both fields.')
      return
    }
    setConfirm({
      title: 'Create client account',
      detail: `${form.name.trim()} · ${form.email.trim()}`,
      run: async () => {
        setBusy(true)
        try {
          await adminApi.createClient({ name: form.name.trim(), email: form.email.trim(), password: form.password })
          setNotice(`${form.name.trim()} can sign in with the email and password you entered.`)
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
    <AdminShell title="Clients" subtitle="Search the book and open a client account. The password is not shown again.">
      <form className="grid gap-3 rounded-xl border border-[#e3e8f0] bg-white p-6 md:grid-cols-2" onSubmit={ask}>
        <Field label="Full name"><input className={inputClass} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required /></Field>
        <Field label="Email"><input type="email" className={inputClass} value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} required /></Field>
        <Field label="Temporary password"><input type="password" className={inputClass} value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} required minLength={8} /></Field>
        <Field label="Confirm password"><input type="password" className={inputClass} value={form.confirm} onChange={(event) => setForm({ ...form, confirm: event.target.value })} required minLength={8} /></Field>
        {formError && <p className="text-sm text-[#896b24] md:col-span-2">{formError}</p>}
        {notice && <p className="text-sm text-[#16816b] md:col-span-2">{notice}</p>}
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
  const { data, error, loading } = useResource(() => adminApi.client(id), id)
  return (
    <AdminShell title={data?.client.displayName || 'Client'} subtitle="Profile, balance, and holdings. Financial records are changed from Transactions.">
      <Panel loading={loading} error={error}>
        {data && (
          <div className="grid gap-6 xl:grid-cols-[320px_1fr]">
            <section className="rounded-xl border border-[#e3e8f0] bg-white p-6 text-sm">
              <p className="text-xs text-[#67758c]">Available cash</p>
              <p className="mt-1 font-display text-3xl">{money(data.client.availableCash)}</p>
              <dl className="mt-4 grid gap-2">
                <Row label="Email" value={data.client.email} />
                <Row label="Account" value={data.client.accountId} />
                <Row label="Status" value={data.client.status} />
                <Row label="Balance" value={money(data.client.summary.currentBalance)} />
              </dl>
            </section>
            <div className="space-y-6">
              <Simple title="Transactions" rows={data.transactions.map((row) => `${row.dateLabel} · ${row.type} · ${money(row.amount, true)} · ${row.status}`)} />
              <Simple title="Investments" rows={data.investments.map((row) => `${row.name} · ${money(row.amount)} · ${row.status}`)} />
              <Simple title="Bonds" rows={data.bonds.map((row) => `${row.bondId} · ${row.units} units · ${money(row.amount)}`)} />
              <Simple title="Stocks" rows={data.stocks.map((row) => `${row.stockId} · ${row.units} units · ${money(row.amount)}`)} />
            </div>
          </div>
        )}
      </Panel>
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
      {rows.length === 0 ? <p className="mt-3 text-sm text-[#67758c]">No data to display</p> : <ul className="mt-3 space-y-2 text-sm">{rows.map((row) => <li key={row}>{row}</li>)}</ul>}
    </section>
  )
}

const TYPES = ['DEPOSIT', 'WITHDRAWAL', 'INVESTMENT_PURCHASE', 'INVESTMENT_SALE', 'BOND_PURCHASE', 'BOND_MATURITY', 'DIVIDEND', 'INTEREST', 'FEE', 'REFUND', 'ADJUSTMENT']

export function AdminTransactions() {
  const [status, setStatus] = useState('')
  const { data, error, loading, reload } = useResource(() => adminApi.transactions(status ? `&status=${status}` : ''), status || 'all')
  const clients = useResource(() => adminApi.clients(), 'clients')
  const [form, setForm] = useState({ clientId: '', type: 'DEPOSIT', amount: '', description: '', status: 'COMPLETED', direction: 'credit' })
  const [formError, setFormError] = useState('')
  const [confirm, setConfirm] = useState<Confirm | null>(null)
  const [busy, setBusy] = useState(false)
  const selected = clients.data?.items.find((row) => row.accountId === form.clientId)

  function ask(event: FormEvent) {
    event.preventDefault()
    const amount = Number(form.amount)
    if (!selected || !(amount > 0)) {
      setFormError('Choose a client and enter an amount greater than zero.')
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
          })
          setForm({ ...form, amount: '', description: '' })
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
          <select className={inputClass} value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value })}>
            {TYPES.map((type) => <option key={type}>{type}</option>)}
          </select>
        </Field>
        <Field label="Amount (GBP)"><input className={inputClass} inputMode="decimal" value={form.amount} onChange={(event) => setForm({ ...form, amount: event.target.value })} required /></Field>
        <Field label="Status">
          <select className={inputClass} value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}>
            {['PENDING', 'COMPLETED', 'FAILED', 'CANCELLED'].map((item) => <option key={item}>{item}</option>)}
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
        <Field label="Description"><input className={inputClass} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></Field>
        {formError && <p className="text-sm text-[#896b24] md:col-span-2">{formError}</p>}
        <Button className="md:w-fit">Record transaction</Button>
      </form>
      <div className="mt-6 flex gap-2">
        {['', 'PENDING', 'COMPLETED', 'FAILED', 'REVERSED'].map((item) => (
          <button key={item || 'all'} type="button" className={`rounded-lg px-3 py-2 text-sm ${status === item ? 'bg-[#edf3ff] text-[#2458dc]' : 'bg-white text-[#67758c]'}`} onClick={() => setStatus(item)}>{item || 'All'}</button>
        ))}
      </div>
      <TxnTable rows={data?.items ?? []} loading={loading} error={error} onStatus={async (row, next) => {
        setConfirm({
          title: `Update ${row.reference}`,
          detail: `${row.clientName} · ${money(Math.abs(row.amount))} · ${row.status} to ${next}`,
          run: async () => {
            setBusy(true)
            try {
              await adminApi.updateTransaction(row.reference, { status: next })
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
      }} />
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
              <tr key={row.reference} className="border-t border-[#e3e8f0]">
                <td className="px-4 py-3">{row.type}<p className="text-xs text-[#67758c]">{row.reference} · {row.dateLabel}</p></td>
                <td className="px-4 py-3">{row.clientName}</td>
                <td className="px-4 py-3">{money(row.amount, true)}</td>
                <td className="px-4 py-3">
                  <select className="h-9 rounded-lg border border-[#e3e8f0] px-2" value={row.status} onChange={(event) => onStatus(row, event.target.value)}>
                    {['PENDING', 'COMPLETED', 'FAILED', 'CANCELLED', 'REVERSED'].map((item) => <option key={item}>{item}</option>)}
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
  const { data, error, loading, reload } = useResource(() => adminApi.investments(), 'investments')
  const clients = useResource(() => adminApi.clients(), 'clients')
  const [form, setForm] = useState({ clientId: '', name: '', type: 'Equity', amount: '' })
  const [formError, setFormError] = useState('')
  const [confirm, setConfirm] = useState<Confirm | null>(null)
  const [busy, setBusy] = useState(false)
  const [edit, setEdit] = useState<AdminInvestment | null>(null)

  function ask(event: FormEvent) {
    event.preventDefault()
    const client = clients.data?.items.find((row) => row.accountId === form.clientId)
    const amount = Number(form.amount)
    if (!client || !form.name.trim()) return
    setConfirm({
      title: `Create investment for ${client.displayName}`,
      detail: `${form.name.trim()} · ${money(amount || 0)}`,
      run: async () => {
        setBusy(true)
        try {
          await adminApi.createInvestment({ clientId: form.clientId, name: form.name.trim(), type: form.type, amount: amount || 0, currency: 'GBP', status: 'Active' })
          setForm({ ...form, name: '', amount: '' })
          setConfirm(null)
          reload()
        } catch (cause) {
          setFormError(cause instanceof ApiError ? cause.message : 'Unable to create the investment.')
          setConfirm(null)
        } finally {
          setBusy(false)
        }
      },
    })
  }

  return (
    <AdminShell title="Investments" subtitle="Positions recorded for a client. Cash moves only when you record a purchase or sale.">
      <form className="grid gap-3 rounded-xl border border-[#e3e8f0] bg-white p-6 md:grid-cols-4" onSubmit={ask}>
        <Field label="Client">
          <select className={inputClass} value={form.clientId} onChange={(event) => setForm({ ...form, clientId: event.target.value })} required>
            <option value="">Select</option>
            {clients.data?.items.map((row) => <option key={row.accountId} value={row.accountId}>{row.displayName}</option>)}
          </select>
        </Field>
        <Field label="Name"><input className={inputClass} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required /></Field>
        <Field label="Type"><input className={inputClass} value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value })} required /></Field>
        <Field label="Amount (GBP)"><input className={inputClass} inputMode="decimal" value={form.amount} onChange={(event) => setForm({ ...form, amount: event.target.value })} /></Field>
        {formError && <p className="text-sm text-[#896b24] md:col-span-4">{formError}</p>}
        <Button className="md:w-fit">Add investment</Button>
      </form>
      <section className="mt-6 overflow-x-auto rounded-xl border border-[#e3e8f0] bg-white">
        <Panel loading={loading} error={error} empty={!data?.items.length}>
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-[#f5f7fb] text-[11px] text-[#67758c]"><tr><th className="px-4 py-3 font-medium">INVESTMENT</th><th className="px-4 py-3 font-medium">CLIENT</th><th className="px-4 py-3 font-medium">AMOUNT</th><th className="px-4 py-3 font-medium">STATUS</th></tr></thead>
            <tbody>
              {data?.items.map((row) => (
                <tr key={row.investmentId} className="border-t border-[#e3e8f0]">
                  <td className="px-4 py-3">{row.name}<p className="text-xs text-[#67758c]">{row.type}</p></td>
                  <td className="px-4 py-3">{row.clientId}</td>
                  <td className="px-4 py-3">{money(row.amount)}</td>
                  <td className="px-4 py-3"><button type="button" className="text-[#2458dc]" onClick={() => setEdit(row)}>{row.status}</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
      </section>
      <Dialog open={Boolean(edit)} onOpenChange={(open) => !open && setEdit(null)}>
        <DialogContent>
          <DialogTitle>Update {edit?.name}</DialogTitle>
          <DialogDescription>Client {edit?.clientId}. Amount {edit ? money(edit.amount) : ''}.</DialogDescription>
          <form className="mt-4 grid gap-3" onSubmit={(event) => {
            event.preventDefault()
            if (!edit) return
            const status = new FormData(event.currentTarget).get('status')
            setConfirm({
              title: `Update ${edit.name}`,
              detail: `Client ${edit.clientId} · ${money(edit.amount)} · ${String(status)}`,
              run: async () => {
                setBusy(true)
                try {
                  await adminApi.updateInvestment(edit.investmentId, { status: String(status) })
                  setEdit(null)
                  setConfirm(null)
                  reload()
                } finally {
                  setBusy(false)
                }
              },
            })
          }}>
            <Field label="Status">
              <select name="status" className={inputClass} defaultValue={edit?.status}>
                {['Active', 'Pending', 'Closed', 'Matured'].map((item) => <option key={item}>{item}</option>)}
              </select>
            </Field>
            <Button>Save status</Button>
          </form>
        </DialogContent>
      </Dialog>
      <ConfirmDialog confirm={confirm} busy={busy} onClose={() => setConfirm(null)} />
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
    : (stocks.data?.items ?? []).map((row) => ({ id: row.stockId, title: row.companyName, code: row.symbol, detail: money(row.currentPrice), status: row.status }))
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
          </>
        )}
        {formError && <p className="text-sm text-[#896b24] md:col-span-2">{formError}</p>}
        <Button className="md:w-fit">Save {kind}</Button>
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

export function AdminReports() {
  const { data, error, loading } = useResource(adminApi.reports, 'reports')
  const audits = useResource(adminApi.audits, 'audits')
  return (
    <AdminShell title="Reports" subtitle="Totals and the audit trail. Nothing here is typed in by hand.">
      <Panel loading={loading} error={error}>
        {data && (
          <>
            <div className="grid gap-4 sm:grid-cols-3">
              <Stat label="Assets" value={money(data.totalAssets)} />
              <Stat label="Cash" value={money(data.portfolioSummary.availableCash)} />
              <Stat label="Invested" value={money(data.portfolioSummary.activelyInvested)} />
            </div>
            <section className="mt-6 rounded-xl border border-[#e3e8f0] bg-white p-6">
              <h2 className="font-display text-xl">By transaction type</h2>
              {(data.byType ?? []).length === 0 ? <p className="mt-3 text-sm text-[#67758c]">No data to display</p> : (
                <ul className="mt-3 space-y-2 text-sm">{data.byType?.map((row) => <li key={row.type}>{row.type} · {row.count} · {money(row.amount, true)}</li>)}</ul>
              )}
            </section>
          </>
        )}
      </Panel>
      <section className="mt-6 rounded-xl border border-[#e3e8f0] bg-white p-6">
        <h2 className="font-display text-xl">Audit log</h2>
        <Panel loading={audits.loading} error={audits.error} empty={!audits.data?.items.length}>
          <ul className="mt-3 divide-y divide-[#e3e8f0] text-sm">
            {audits.data?.items.map((row) => (
              <li key={row.id} className="py-3">
                <p>{row.description}</p>
                <p className="text-xs text-[#67758c]">{row.action} · {row.entityType} {row.entityId} · {new Date(row.timestamp).toLocaleString('en-GB')} · {row.actorId}</p>
              </li>
            ))}
          </ul>
        </Panel>
      </section>
    </AdminShell>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return <section className="rounded-xl border border-[#e3e8f0] bg-white p-5"><p className="text-xs text-[#67758c]">{label}</p><p className="mt-2 font-display text-2xl">{value}</p></section>
}

export function AdminSettings() {
  const { data, error, loading } = useResource(adminApi.settings, 'settings')
  return (
    <AdminShell title="Settings" subtitle="This sign-in. Passwords are not shown.">
      <Panel loading={loading} error={error}>
        {data && (
          <section className="max-w-lg rounded-xl border border-[#e3e8f0] bg-white p-6 text-sm">
            <Row label="Name" value={data.displayName} />
            <div className="mt-2"><Row label="Email" value={data.email} /></div>
            <div className="mt-2"><Row label="Role" value={data.role} /></div>
            <div className="mt-2"><Row label="Account" value={data.accountId} /></div>
          </section>
        )}
      </Panel>
    </AdminShell>
  )
}

export type AdminSummary = Summary
export type AdminClientRow = ClientRow
export type AdminBond = Bond
