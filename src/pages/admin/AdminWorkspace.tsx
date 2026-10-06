import { type FormEvent, useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { AdminShell } from '@/components/AdminShell'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { FigmaIcon } from '@/components/FigmaIcon'
import { adminApi, type AdminInvestment, type AdminTransaction, type AuditRow, type Bond, type ClientRow, type Holding, type Stock } from '@/lib/admin'
import { ApiError } from '@/lib/api'
import { money } from '@/lib/format'
import { quantityLabel, transactionPath, transactionUpdateBody } from '@/lib/portal'
import { useWealth } from '@/wealth'

function useLoad<T>(load: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    let live = true
    load()
      .then((next) => { if (live) setData(next) })
      .catch((cause: unknown) => { if (live) setError(cause instanceof Error ? cause.message : 'Unable to load this page.') })
      .finally(() => { if (live) setLoading(false) })
    return () => { live = false }
  }, [load])
  return { data, error, loading }
}

function State({ loading, error }: { loading: boolean; error: string }) {
  if (loading) return <p className="text-sm text-[#67758c]">Loading…</p>
  if (error) return <p className="rounded-xl border border-[#e3e8f0] bg-white p-6 text-sm text-[#896b24]">{error}</p>
  return null
}

export function AdminAssets() {
  const load = useState(() => () => Promise.all([adminApi.bonds(), adminApi.stocks()]))[0]
  const { data, error, loading } = useLoad(load)
  const bonds = data?.[0].items ?? []
  const stocks = data?.[1].items ?? []
  return (
    <AdminShell crumb="Assets" title="Assets" subtitle="Bonds and stocks available to client accounts." actions={<Link to="/admin/bonds" className="text-sm font-medium text-[#2458dc]">Manage bonds</Link>}>
      <State loading={loading} error={error} />
      {data && (
        <div className="grid gap-6">
          <Catalogue title="Fixed income" rows={bonds.map((row: Bond) => ({ id: row.bondId, name: row.name, code: row.code, status: row.status, value: money(row.faceValue), to: `/admin/assets/bond/${encodeURIComponent(row.bondId)}` }))} />
          <Catalogue title="Equities" rows={stocks.map((row: Stock) => ({ id: row.stockId, name: row.companyName, code: row.symbol, status: row.status, value: money(row.currentPrice), to: `/admin/assets/stock/${encodeURIComponent(row.stockId)}` }))} />
        </div>
      )}
    </AdminShell>
  )
}

function Catalogue({ title, rows }: { title: string; rows: { id: string; name: string; code: string; status: string; value: string; to: string }[] }) {
  return (
    <section className="overflow-x-auto rounded-xl border border-[#e3e8f0] bg-white p-6">
      <h2 className="font-display text-xl">{title}</h2>
      <div className="mt-4 min-w-[640px]">
        <div className="grid grid-cols-5 bg-[#f5f7fb] text-[11px] font-medium text-[#67758c]">
          {['NAME', 'CODE', 'VALUE', 'STATUS', 'ACTION'].map((label) => <span key={label} className="px-3 py-2">{label === 'ACTION' ? '' : label}</span>)}
        </div>
        {rows.length === 0 && <p className="px-3 py-6 text-sm text-[#67758c]">No data to display</p>}
        {rows.map((row) => (
          <div key={row.id} className="grid grid-cols-5 items-center border-b border-[#e3e8f0] py-3 text-xs">
            <span className="px-3 font-medium">{row.name}</span>
            <span className="px-3">{row.code}</span>
            <span className="px-3">{row.value}</span>
            <span className="px-3">{row.status}</span>
            <Link to={row.to} className="px-3 font-medium text-[#2458dc]">View</Link>
          </div>
        ))}
      </div>
    </section>
  )
}

export function AdminFunds() {
  const load = useState(() => () => adminApi.transactions('&status='))[0]
  const { data, error, loading } = useLoad(load)
  const rows = (data?.items ?? []).filter((row) => /deposit|withdraw/i.test(row.type))
  return (
    <AdminShell crumb="Funds" title="Funds" subtitle="Deposits and withdrawals recorded against client cash accounts.">
      <State loading={loading} error={error} />
      {data && (
        <section className="overflow-x-auto rounded-xl border border-[#e3e8f0] bg-white p-6">
          <div className="min-w-[720px]">
            <div className="grid grid-cols-5 bg-[#f5f7fb] text-[11px] font-medium text-[#67758c]">
              {['CLIENT', 'TYPE', 'DATE', 'AMOUNT', 'STATUS'].map((label) => <span key={label} className="px-3 py-2">{label}</span>)}
            </div>
            {rows.length === 0 && <p className="px-3 py-6 text-sm text-[#67758c]">No data to display</p>}
            {rows.map((row) => (
              <div key={row.transactionId} className="grid grid-cols-5 items-center border-b border-[#e3e8f0] py-3 text-xs">
                <Link to={`/admin/funds/${encodeURIComponent(row.clientId)}`} className="px-3 font-medium text-[#2458dc]">{row.clientName}</Link>
                <span className="px-3">{row.type}</span>
                <span className="px-3">{row.dateLabel}</span>
                <span className="px-3">{money(row.amount, true)}</span>
                <span className="px-3">{prettyStatus(row.status)} · <Link to={transactionPath(row.reference, row.clientId)} className="font-medium text-[#2458dc]">Review</Link></span>
              </div>
            ))}
          </div>
        </section>
      )}
    </AdminShell>
  )
}

export function AdminKyc() {
  const load = useState(() => () => adminApi.clients())[0]
  const { data, error, loading } = useLoad(load)
  const [note, setNote] = useState('')
  const rows = data?.items ?? []
  const awaiting = rows.filter((row) => !/active|verified/i.test(row.status)).length
  const needs = rows.filter((row) => /info|pending|review/i.test(row.status)).length
  const verified = rows.filter((row) => /active|verified/i.test(row.status)).length
  return (
    <AdminShell crumb="KYC management" title="KYC management" subtitle="Prioritise verification reviews and outstanding client requirements." actions={<button type="button" className="inline-flex h-11 items-center rounded-lg border border-[#e3e8f0] bg-white px-4 text-sm font-medium text-[#2458dc]" onClick={() => setNote('This desk does not export a file. The queue below is the current client list.')}>Export review queue</button>}>
      {note && <p className="mb-6 text-sm text-[#67758c]">{note}</p>}
      <State loading={loading} error={error} />
      {data && (
        <div className="grid gap-6">
          <div className="grid gap-6 lg:grid-cols-3">
            <Metric label="Awaiting review" value={String(awaiting)} caption="Complete submissions" />
            <Metric label="Needs information" value={String(needs)} caption="Client response required" />
            <Metric label="Verified" value={String(verified)} caption="On the current client list" />
          </div>
          <section className="overflow-x-auto rounded-xl border border-[#e3e8f0] bg-white p-6">
            <h2 className="font-display text-xl">Verification queue</h2>
            <div className="mt-5 min-w-[760px]">
              <div className="grid grid-cols-6 bg-[#f5f7fb] py-3 text-[11px] font-medium text-[#67758c]">
                {['CLIENT', 'CLIENT ID', 'REVIEW TYPE', 'SUBMITTED', 'STATUS', 'ACTION'].map((label) => <span key={label} className="px-2">{label === 'ACTION' ? '' : label}</span>)}
              </div>
              {rows.length === 0 && <p className="py-6 text-sm text-[#67758c]">No data to display</p>}
              {rows.map((row) => (
                <div key={row.accountId} className="grid grid-cols-6 items-center border-b border-[#e3e8f0] py-3 text-sm">
                  <span>{row.displayName}</span>
                  <span>{row.accountId}</span>
                  <span>Account review</span>
                  <span>Not recorded</span>
                  <span className={statusClass(row.status)}>{row.status}</span>
                  <Link to={`/admin/kyc/${row.accountId}`} className="font-medium text-[#2458dc]">Review</Link>
                </div>
              ))}
            </div>
          </section>
          <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-[#edf3ff] p-6">
            <div>
              <h2 className="text-base font-semibold text-[#101b3e]">Review with context</h2>
              <p className="mt-2 max-w-xl text-sm text-[#67758c]">Open the client record, compare submitted documents and record the reason for your decision.</p>
            </div>
            <Link to="/admin/clients" className="text-sm font-medium text-[#2458dc]">View client directory</Link>
          </section>
        </div>
      )}
    </AdminShell>
  )
}

export function AdminKycDetail() {
  const { id = '' } = useParams()
  const [data, setData] = useState<Awaited<ReturnType<typeof adminApi.client>> | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    let live = true
    setLoading(true)
    adminApi.client(id)
      .then((next) => { if (live) setData(next) })
      .catch((cause: unknown) => { if (live) setError(cause instanceof Error ? cause.message : 'Unable to load this page.') })
      .finally(() => { if (live) setLoading(false) })
    return () => { live = false }
  }, [id])
  const client = data?.client
  const [ask, setAsk] = useState<'changes' | 'approve' | ''>('')
  const [note, setNote] = useState('')
  return (
    <AdminShell
      crumb={client ? `${client.displayName} · KYC review` : 'KYC review'}
      eyebrow="KYC management / KYC details"
      title={client ? `${client.displayName} · KYC review` : 'KYC review'}
      subtitle={client ? `${client.accountId} · ${client.status}` : 'Loading the client record.'}
      back={{ to: '/admin/kyc', label: '←  Back to KYC' }}
      actions={client ? (
        <div className="flex flex-wrap gap-3">
          <button type="button" className="inline-flex h-11 items-center rounded-lg border border-[#e3e8f0] bg-white px-4 text-sm font-medium text-[#2458dc]" onClick={() => setAsk('changes')}>Request changes</button>
          <button type="button" className="inline-flex h-11 items-center rounded-lg bg-[#2458dc] px-4 text-sm font-medium text-white" onClick={() => setAsk('approve')}>Approve verification</button>
        </div>
      ) : undefined}
    >
      <Dialog open={ask !== ''} onOpenChange={(open) => !open && setAsk('')}>
        <DialogContent>
          <span className="mb-4 flex size-14 items-center justify-center rounded-2xl bg-[#edf3ff]"><FigmaIcon name="shield" /></span>
          <DialogTitle>{ask === 'approve' ? `Approve verification for ${client?.displayName ?? 'this client'}?` : 'Request more information'}</DialogTitle>
          <DialogDescription>
            {ask === 'approve'
              ? 'This desk does not store a separate KYC decision. The status on the client record stays as it is.'
              : 'Information requests are not sent from this portal. Use the email on the client record.'}
          </DialogDescription>
          <div className="mt-6 flex gap-3">
            <button type="button" className="h-11 rounded-lg border border-[#e3e8f0] px-4 text-sm font-medium text-[#2458dc]" onClick={() => setAsk('')}>Cancel</button>
            <button type="button" className="h-11 flex-1 rounded-lg bg-[#2458dc] text-sm font-medium text-white" onClick={() => { setNote(ask === 'approve' ? 'No KYC decision was stored.' : `Ask ${client?.email ?? 'the client'} directly. No message was sent.`); setAsk('') }}>
              {ask === 'approve' ? 'Approve verification' : 'Record the request'}
            </button>
          </div>
        </DialogContent>
      </Dialog>
      <State loading={loading} error={error} />
      {note && <p className="mb-6 rounded-xl border border-[#f3e7c3] bg-[#fbf4de] p-4 text-sm text-[#896b24]">{note}</p>}
      {client && (
        <div className="grid gap-6">
          <section className="rounded-xl border border-[#f3e7c3] bg-[#fbf4de] p-6">
            <h2 className="text-base font-semibold text-[#896b24]">{/active|verified/i.test(client.status) ? 'Verification recorded' : 'Verification ready for review'}</h2>
            <p className="mt-2 text-sm text-[#896b24]">Supporting documents are not stored in a separate library. The status below is the record on the client.</p>
          </section>
          <section className="rounded-xl border border-[#e3e8f0] bg-white p-6">
            <h2 className="font-display text-xl">Client verification details</h2>
            <div className="mt-5 grid gap-6 md:grid-cols-2">
              <Detail label="Legal name" value={client.displayName} />
              <Detail label="Date of birth" value={client.dateOfBirth || 'Not recorded'} />
              <Detail label="Email" value={client.email} />
              <Detail label="Status" value={client.status} />
              <Detail label="Account" value={client.accountId} />
              <Detail label="Related activity" value={`${data.transactions.length} transactions · ${data.investments.length} investments`} />
            </div>
          </section>
          <section className="rounded-xl border border-[#e3e8f0] bg-white p-6">
            <h2 className="font-display text-xl">Supporting documents</h2>
            <p className="mt-4 text-sm text-[#67758c]">No documents are stored on this review. Passport and address files are not invented for the sample layout.</p>
            <Link to={`/admin/clients/${client.accountId}`} className="mt-4 inline-flex text-sm font-medium text-[#2458dc]">Open client record</Link>
          </section>
          <section className="rounded-xl border border-[#e3e8f0] bg-white p-6">
            <h2 className="font-display text-xl">Review history</h2>
            <div className="mt-5">
              <Trail when={client.status} title={/active|verified/i.test(client.status) ? 'Identity verified' : 'Review assigned'} body="No separate review timeline is stored. This is the status on the client record." />
            </div>
          </section>
        </div>
      )}
    </AdminShell>
  )
}

export function AdminDocuments() {
  const [open, setOpen] = useState(false)
  const [note, setNote] = useState('')
  const [category, setCategory] = useState('Verification')
  return (
    <AdminShell crumb="Documents" title="Documents" subtitle="Manage client statements, verification files and product documents." actions={<button type="button" className="inline-flex h-11 items-center rounded-lg bg-[#2458dc] px-4 text-sm font-medium text-white" onClick={() => setOpen(true)}>Upload document</button>}>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogTitle>Upload document</DialogTitle>
          <DialogDescription>Files are not accepted on this desk. Statements stay on each client record.</DialogDescription>
          <label className="mt-5 flex flex-col gap-2 text-sm font-medium">Document category
            <select className="h-11 rounded-lg border border-[#e3e8f0] px-3 font-normal" value={category} onChange={(event) => setCategory(event.target.value)}>
              {['Verification', 'Statement', 'Product summary'].map((item) => <option key={item}>{item}</option>)}
            </select>
          </label>
          <p className="mt-4 text-sm text-[#67758c]">Selected file: none. {category} documents are added by the account team.</p>
          <div className="mt-6 flex gap-3">
            <button type="button" className="h-11 rounded-lg border border-[#e3e8f0] px-4 text-sm font-medium text-[#2458dc]" onClick={() => setOpen(false)}>Cancel</button>
            <button type="button" className="h-11 flex-1 rounded-lg bg-[#2458dc] text-sm font-medium text-white" onClick={() => { setNote('No file was stored.'); setOpen(false) }}>Close</button>
          </div>
        </DialogContent>
      </Dialog>
      {note && <p className="mb-6 text-sm text-[#67758c]">{note}</p>}
      <div className="grid gap-6 lg:grid-cols-3">
        <Metric label="Documents" value="0" caption="Stored across client accounts" />
        <Metric label="Awaiting review" value="0" caption="Verification documents" />
        <Metric label="Added this week" value="0" caption="Statements and supporting files" />
      </div>
      <section className="mt-6 rounded-xl border border-[#e3e8f0] bg-white p-6">
        <h2 className="font-display text-xl">Document register</h2>
        <p className="mt-4 text-sm text-[#67758c]">No documents are stored in a separate register. Open a client to see the statements prepared from their account.</p>
        <Link to="/admin/clients" className="mt-4 inline-flex text-sm font-medium text-[#2458dc]">View clients</Link>
      </section>
    </AdminShell>
  )
}

export function AdminAudit() {
  const load = useState(() => () => adminApi.audits())[0]
  const { data, error, loading } = useLoad(load)
  const [note, setNote] = useState('')
  const items = data?.items ?? []
  const today = new Date().toDateString()
  const eventsToday = items.filter((row) => new Date(row.timestamp).toDateString() === today).length
  const actors = new Set(items.map((row) => row.actorId)).size
  return (
    <AdminShell crumb="Audit logs" title="Audit logs" subtitle="A chronological record of changes, access and approvals." actions={<button type="button" className="inline-flex h-11 items-center rounded-lg border border-[#e3e8f0] bg-white px-4 text-sm font-medium text-[#2458dc]" onClick={() => setNote('The audit log is read only. The table on this page is the record.')}>Export audit log</button>}>
      {note && <p className="mb-6 text-sm text-[#67758c]">{note}</p>}
      <State loading={loading} error={error} />
      {data && (
        <div className="grid gap-6">
          <div className="grid gap-6 lg:grid-cols-3">
            <Metric label="Events today" value={String(eventsToday)} caption="Across the workspace" />
            <Metric label="Actors" value={String(actors)} caption="Accounts on this log" />
            <Metric label="Log mode" value="Read only" caption="Event history is preserved" />
          </div>
          <section className="overflow-x-auto rounded-xl border border-[#e3e8f0] bg-white p-6">
            <div className="flex items-center justify-between gap-4">
              <h2 className="font-display text-xl">Activity log</h2>
              <p className="text-xs text-[#67758c]">Times shown in Europe / London</p>
            </div>
            <div className="mt-5 min-w-[760px]">
              <div className="grid grid-cols-5 bg-[#f5f7fb] py-3 text-[11px] font-medium text-[#67758c]">
                {['TIME', 'ACTOR', 'ACTION', 'RECORD', 'RESULT'].map((label) => <span key={label} className="px-2">{label}</span>)}
              </div>
              {items.length === 0 && <p className="py-6 text-sm text-[#67758c]">No data to display</p>}
              {items.map((row: AuditRow) => (
                <div key={row.id} className="grid grid-cols-5 items-center border-b border-[#e3e8f0] py-3 text-sm">
                  <span>{new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/London' }).format(new Date(row.timestamp))}</span>
                  <span>{row.actorId}</span>
                  <span>{row.action}</span>
                  <span>{row.entityType} {row.entityId}</span>
                  <span className="text-[#16816b]">Recorded</span>
                </div>
              ))}
            </div>
          </section>
          <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-[#edf3ff] p-6">
            <div>
              <h2 className="text-base font-semibold text-[#101b3e]">Trace every decision</h2>
              <p className="mt-2 max-w-xl text-sm text-[#67758c]">Approval records show who acted, when it happened and the related client or transaction.</p>
            </div>
            <Link to="/admin/transactions" className="text-sm font-medium text-[#2458dc]">Review transactions</Link>
          </section>
        </div>
      )}
    </AdminShell>
  )
}

export function AdminNotifications() {
  const load = useState(() => () => adminApi.summary())[0]
  const { data, error, loading } = useLoad(load)
  const [read, setRead] = useState(false)
  const [open, setOpen] = useState(false)
  return (
    <AdminShell crumb="Notifications" title="Notifications" subtitle="Operational updates and items that need your attention." actions={<button type="button" className="inline-flex h-11 items-center rounded-lg border border-[#e3e8f0] bg-white px-4 text-sm font-medium text-[#2458dc]" onClick={() => { setRead(true); setOpen(true) }}>Mark all as read</button>}>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogTitle>Updates marked as read</DialogTitle>
          <DialogDescription>The work queue on this browser is marked read. The underlying requests are unchanged.</DialogDescription>
          <button type="button" className="mt-6 h-11 w-full rounded-lg bg-[#2458dc] text-sm font-medium text-white" onClick={() => setOpen(false)}>Done</button>
        </DialogContent>
      </Dialog>
      <State loading={loading} error={error} />
      {data && (
        <div className="grid gap-6">
          <section className="rounded-xl border border-[#e3e8f0] bg-white p-6">
            <h2 className="font-display text-xl">Your work queue</h2>
            {data.pendingActions.length === 0 && <p className="mt-4 text-sm text-[#67758c]">No updates waiting.</p>}
            <ul className="mt-2 divide-y divide-[#e3e8f0]">
              {data.pendingActions.map((row) => (
                <li key={row.transactionId} className="flex items-center justify-between gap-4 py-4">
                  <div>
                    <p className="text-xs text-[#67758c]">{row.dateLabel} · {read ? 'Read' : 'Unread'}</p>
                    <p className="mt-2 text-base font-semibold text-[#101b3e]">{movementTitle(row.type)}</p>
                    <p className="mt-1 text-sm text-[#67758c]">{row.clientName} · {money(Math.abs(row.amount))} · {row.reference}</p>
                  </div>
                  <Link to={transactionPath(row.reference, row.clientId)} className="text-sm font-medium text-[#2458dc]">Review</Link>
                </li>
              ))}
            </ul>
          </section>
          <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-[#edf3ff] p-6">
            <div>
              <h2 className="text-base font-semibold text-[#101b3e]">Notification preferences</h2>
              <p className="mt-2 text-sm text-[#67758c]">Choose which operational alerts you receive.</p>
            </div>
            <Link to="/admin/settings" className="text-sm font-medium text-[#2458dc]">Open settings</Link>
          </section>
        </div>
      )}
    </AdminShell>
  )
}

export function AdminUsers() {
  const load = useState(() => () => adminApi.clients())[0]
  const { data, error, loading } = useLoad(load)
  const [note, setNote] = useState('')
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({ name: '', email: '', role: 'Administrator' })
  const rows = data?.items ?? []
  return (
    <AdminShell crumb="User management" title="User management" subtitle="Manage team access, invitations and assigned roles." actions={<button type="button" className="inline-flex h-11 items-center rounded-lg bg-[#2458dc] px-4 text-sm font-medium text-white" onClick={() => setOpen(true)}>Invite user</button>}>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogTitle>Invite a team member</DialogTitle>
          <DialogDescription>Staff invitations are not stored. Client accounts are created from Clients.</DialogDescription>
          <div className="mt-5 grid gap-4">
            <label className="text-sm font-medium">Name<input className="mt-2 h-11 w-full rounded-lg border border-[#e3e8f0] px-3 font-normal" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></label>
            <label className="text-sm font-medium">Email<input type="email" className="mt-2 h-11 w-full rounded-lg border border-[#e3e8f0] px-3 font-normal" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} /></label>
            <label className="text-sm font-medium">Role
              <select className="mt-2 h-11 w-full rounded-lg border border-[#e3e8f0] px-3 font-normal" value={form.role} onChange={(event) => setForm({ ...form, role: event.target.value })}>
                <option>Administrator</option>
                <option>Client</option>
              </select>
            </label>
          </div>
          <div className="mt-6 flex gap-3">
            <button type="button" className="h-11 rounded-lg border border-[#e3e8f0] px-4 text-sm font-medium text-[#2458dc]" onClick={() => setOpen(false)}>Cancel</button>
            <button type="button" className="h-11 flex-1 rounded-lg bg-[#2458dc] text-sm font-medium text-white" onClick={() => { setNote('No invitation was sent.'); setOpen(false) }}>Close</button>
          </div>
        </DialogContent>
      </Dialog>
      {note && <p className="mb-6 text-sm text-[#67758c]">{note}</p>}
      <State loading={loading} error={error} />
      {data && (
        <div className="grid gap-6">
          <div className="grid gap-6 lg:grid-cols-3">
            <Metric label="Active users" value={String(rows.length)} caption="Accounts on the current list" />
            <Metric label="Pending invitations" value="0" caption="Waiting for activation" />
            <Metric label="MFA coverage" value="Not recorded" caption="This portal does not store MFA" />
          </div>
          <section className="overflow-x-auto rounded-xl border border-[#e3e8f0] bg-white p-6">
            <h2 className="font-display text-xl">Team members</h2>
            <div className="mt-5 min-w-[760px]">
              <div className="grid grid-cols-6 bg-[#f5f7fb] py-3 text-[11px] font-medium text-[#67758c]">
                {['NAME', 'EMAIL', 'ROLE', 'MFA', 'STATUS', 'ACTION'].map((label) => <span key={label} className="px-2">{label === 'ACTION' ? '' : label}</span>)}
              </div>
              {rows.map((row) => (
                <div key={row.accountId} className="grid grid-cols-6 items-center border-b border-[#e3e8f0] py-3 text-sm">
                  <span>{row.displayName}</span>
                  <span>{row.email}</span>
                  <span>{row.role === 'ADMIN' ? 'Administrator' : 'Client'}</span>
                  <span>Not recorded</span>
                  <span className={statusClass(row.status)}>{row.status}</span>
                  <Link to="/admin/roles" className="font-medium text-[#2458dc]">View role</Link>
                </div>
              ))}
            </div>
          </section>
          <section className="rounded-xl bg-[#edf3ff] p-6">
            <h2 className="text-base font-semibold text-[#101b3e]">Access is role based</h2>
            <p className="mt-2 text-sm text-[#67758c]">Review each role’s permissions before assigning access to a new team member.</p>
            <Link to="/admin/roles" className="mt-4 inline-flex text-sm font-medium text-[#2458dc]">Roles & permissions</Link>
          </section>
        </div>
      )}
    </AdminShell>
  )
}

function prettyStatus(status: string) {
  const known: Record<string, string> = { PENDING: 'Pending', COMPLETED: 'Completed', FAILED: 'Failed', CANCELLED: 'Cancelled', REVERSED: 'Reversed' }
  return known[status] ?? status
}

function movementTitle(type: string) {
  if (/withdraw/i.test(type)) return 'Withdrawal request'
  if (/deposit/i.test(type)) return 'Deposit'
  return type.replaceAll('_', ' ').toLowerCase().replace(/^\w/, (letter) => letter.toUpperCase())
}

function prettyDate(value: string) {
  if (!value) return 'Not recorded'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }).format(date)
}

function Metric({ label, value, caption }: { label: string; value: string; caption: string }) {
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

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex min-w-[220px] flex-1 flex-col gap-2">
      <p className="text-xs leading-[17px] text-[#67758c]">{label}</p>
      <p className="text-sm leading-5 font-medium text-[#1b2846]">{value}</p>
    </div>
  )
}

function statusClass(status: string) {
  if (/active|completed/i.test(status)) return 'text-[#16816b]'
  if (/pending/i.test(status)) return 'text-[#896b24]'
  return 'text-[#1b2846]'
}

export function AdminTransactionDetail() {
  const { reference = '' } = useParams()
  const [params] = useSearchParams()
  const id = decodeURIComponent(reference)
  const clientFilter = params.get('clientId')?.trim() ?? ''
  const [row, setRow] = useState<AdminTransaction | null>(null)
  const [client, setClient] = useState<ClientRow | null>(null)
  const [error, setError] = useState('')
  const [note, setNote] = useState('')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [tick, setTick] = useState(0)
  const [matches, setMatches] = useState<AdminTransaction[]>([])

  useEffect(() => {
    let live = true
    setLoading(true)
    setError('')
    setMatches([])
    const query = clientFilter
      ? `&q=${encodeURIComponent(id)}&clientId=${encodeURIComponent(clientFilter)}`
      : `&q=${encodeURIComponent(id)}`
    adminApi.transactions(query)
      .then(async (page) => {
        const found = page.items.filter((item) => item.reference === id || item.transactionId === id)
        const chosen = clientFilter ? found.filter((item) => item.clientId === clientFilter) : found
        if (!live) return
        const unique = chosen.length === 1 && (clientFilter || page.total <= page.items.length)
        if (!unique) {
          setRow(null)
          setClient(null)
          setMatches(found)
          if (chosen.length === 0) setError(page.total > page.items.length ? 'The reference search did not return every match.' : 'This transaction is not on the current records.')
          return
        }
        const detail = await adminApi.client(chosen[0].clientId).catch(() => null)
        if (!live) return
        setRow(chosen[0])
        setMatches(chosen)
        setClient(detail?.client ?? null)
      })
      .catch((cause: unknown) => { if (live) setError(cause instanceof Error ? cause.message : 'Unable to load this transaction.') })
      .finally(() => { if (live) setLoading(false) })
    return () => { live = false }
  }, [id, clientFilter, tick])

  const cash = client?.summary.availableCash ?? client?.availableCash ?? 0
  const requested = row ? Math.abs(row.amount) : 0
  const withdrawal = row ? /withdraw/i.test(row.type) : false
  const deposit = row ? /deposit/i.test(row.type) : false
  const interest = row ? /interest|dividend/i.test(row.type) : false
  const pending = row?.status === 'PENDING'
  const review = pending && withdrawal
  const after = pending && withdrawal ? cash - requested : pending && deposit ? cash + requested : cash
  const mask = client ? client.accountId.slice(-4) : '····'

  async function approve() {
    if (!row) return
    setBusy(true)
    setNote('')
    try {
      const decision = transactionUpdateBody('COMPLETED', row.clientId)
      if (!decision.ok) {
        setNote(decision.reason)
        return
      }
      await adminApi.updateTransaction(row.reference, decision.body)
      setTick((value) => value + 1)
    } catch (cause) {
      setNote(cause instanceof ApiError ? cause.message : 'Unable to approve this request.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <AdminShell
      crumb={row ? movementTitle(row.type) : 'Transaction details'}
      eyebrow="Transactions / Transaction details"
      title={row ? movementTitle(row.type) : 'Transaction details'}
      subtitle={row ? `${row.reference} · ${row.clientName} · ${pending ? 'Awaiting review' : prettyStatus(row.status)}` : 'Loading the record.'}
      back={{ to: '/admin/transactions', label: '←  Back to transactions' }}
      actions={row && review ? (
        <div className="flex flex-wrap gap-3">
          <button type="button" className="inline-flex h-11 items-center rounded-lg border border-[#e3e8f0] bg-white px-4 text-sm font-medium text-[#2458dc]" onClick={() => setNote('This desk does not send information requests. Use the email on the client record.')}>Request information</button>
          <button type="button" className="inline-flex h-11 items-center rounded-lg bg-[#2458dc] px-4 text-sm font-medium text-white disabled:opacity-50" disabled={busy} onClick={() => setConfirming(true)}>Approve request</button>
        </div>
      ) : row ? (
        <div className="flex flex-wrap gap-3">
          {pending && <button type="button" className="inline-flex h-11 items-center rounded-lg border border-[#e3e8f0] bg-white px-4 text-sm font-medium text-[#2458dc] disabled:opacity-50" disabled={busy} onClick={() => void approve()}>Approve request</button>}
          <Link to={`/admin/clients/${encodeURIComponent(row.clientId)}`} className="inline-flex h-11 items-center rounded-lg bg-[#2458dc] px-4 text-sm font-medium text-white">View client</Link>
        </div>
      ) : undefined}
    >
      <Dialog open={confirming} onOpenChange={setConfirming}>
        <DialogContent>
          <span className="mb-4 flex size-14 items-center justify-center rounded-2xl bg-[#edf3ff]"><FigmaIcon name="shield" /></span>
          <DialogTitle>Approve {money(requested)} withdrawal?</DialogTitle>
          <DialogDescription>Transfer for {row?.clientName}. The cash balance after this approval would be {money(after)}. The linked bank account is not stored on this record.</DialogDescription>
          <div className="mt-6 flex gap-3">
            <button type="button" className="h-11 rounded-lg border border-[#e3e8f0] px-4 text-sm font-medium text-[#2458dc]" onClick={() => setConfirming(false)}>Cancel</button>
            <button type="button" className="h-11 flex-1 rounded-lg bg-[#2458dc] text-sm font-medium text-white disabled:opacity-50" disabled={busy} onClick={() => { setConfirming(false); void approve() }}>Approve withdrawal</button>
          </div>
        </DialogContent>
      </Dialog>
      <State loading={loading} error={error} />
      {!loading && !row && matches.length > 0 && (
        <section className="mb-6 rounded-xl border border-[#e3e8f0] bg-white p-6">
          <h2 className="font-display text-xl">{matches.length > 1 ? 'Shared reference' : 'Record not opened'}</h2>
          <p className="mt-2 text-sm text-[#67758c]">{matches.length > 1 ? 'More than one transaction uses that reference. Include the client id.' : 'The reference search did not return every match, so this record was not opened.'}</p>
          <ul className="mt-4 space-y-2 text-sm">
            {matches.map((item) => (
              <li key={`${item.transactionId}-${item.clientId}`}>
                <Link to={transactionPath(item.reference, item.clientId)} className="font-medium text-[#2458dc]">{item.clientName} · {item.clientId}</Link>
                {` · ${prettyStatus(item.status)} · ${money(item.amount, true)}`}
              </li>
            ))}
          </ul>
        </section>
      )}
      {note && <p className="mb-6 rounded-xl border border-[#f3e7c3] bg-[#fbf4de] p-4 text-sm text-[#896b24]" role="alert">{note}</p>}
      {row && review && (
        <div className="grid gap-6">
          <div className="grid gap-6 lg:grid-cols-3">
            <Metric label="Requested amount" value={money(requested)} caption={`${row.currency} withdrawal`} />
            <Metric label="Available cash" value={money(cash)} caption={cash >= requested ? 'Sufficient balance' : 'Below the requested amount'} />
            <Metric label="After withdrawal" value={money(after)} caption="Subject to approval" />
          </div>
          <section className="rounded-xl border border-[#e3e8f0] bg-white p-6">
            <h2 className="font-display text-xl">Request details</h2>
            <div className="mt-5 grid gap-6 md:grid-cols-2">
              <Detail label="Client" value={`${row.clientName} · ${row.clientId}`} />
              <Detail label="Source" value={`${row.currency} cash · •••• ${mask}`} />
              <Detail label="Destination bank" value="Not recorded on this account" />
              <Detail label="Requested" value={row.dateLabel} />
              <Detail label="Reference" value={row.reference} />
              <Detail label="Review status" value={prettyStatus(row.status)} />
            </div>
          </section>
          <section className="rounded-xl border border-[#e3e8f0] bg-white p-6">
            <h2 className="font-display text-xl">Review trail</h2>
            <div className="mt-5 grid gap-5">
              <Trail when={row.dateLabel} title="Request submitted" body={row.description || `Client submitted a ${money(requested)} withdrawal`} />
              <Trail when="Pending" title="Operations review" body="Awaiting reviewer decision" />
            </div>
          </section>
        </div>
      )}
      {row && !review && (
        <div className="grid gap-6">
          <div className="grid gap-6 lg:grid-cols-3">
            <Metric label="Amount" value={money(requested)} caption={row.currency} />
            <Metric label="Status" value={prettyStatus(row.status)} caption={pending ? 'Awaiting the next update' : 'Recorded on the account'} />
            <Metric label="Account" value={`${row.currency} cash`} caption={`•••• ${mask}`} />
          </div>
          <section className="rounded-xl border border-[#e3e8f0] bg-white p-6">
            <h2 className="font-display text-xl">{deposit ? 'Transfer details' : 'Transaction details'}</h2>
            <div className="mt-5 grid gap-6 md:grid-cols-2">
              <Detail label="Client" value={`${row.clientName} · ${row.clientId}`} />
              <Detail label="Reference" value={row.reference} />
              <Detail label="Method" value={deposit ? 'Bank transfer' : movementTitle(row.type)} />
              <Detail label="Recorded" value={row.dateLabel} />
              <Detail label="Description" value={row.description || 'Not recorded'} />
              <Detail label="Review status" value={prettyStatus(row.status)} />
            </div>
          </section>
          <section className="rounded-xl border border-[#e3e8f0] bg-white p-6">
            <h2 className="font-display text-xl">Transaction timeline</h2>
            <div className="mt-5 grid gap-5">
              {(interest
                ? [
                    [row.dateLabel, 'Request recorded', row.description || 'Recorded on the client account'],
                    [prettyStatus(row.status), 'Interest credited', `${money(requested)} recorded as income`],
                  ]
                : deposit && !pending
                  ? [
                      [row.dateLabel, 'Transfer received', row.description || 'Bank transfer recorded'],
                      [prettyStatus(row.status), 'Review completed', row.updatedBy ? `Reviewed by ${row.updatedBy}` : 'Review recorded on this transaction'],
                      [prettyStatus(row.status), 'Funds credited', `${money(requested)} on the cash account`],
                    ]
                  : deposit
                    ? [
                        [row.dateLabel, 'Request recorded', row.description || 'Deposit recorded'],
                        ['Pending', 'Awaiting bank transfer matching', 'The deposit stays pending until it is matched'],
                      ]
                    : [
                        [row.dateLabel, 'Request recorded', row.description || movementTitle(row.type)],
                        [pending ? 'Pending' : prettyStatus(row.status), pending ? 'Operations review' : 'Review recorded', pending ? 'Awaiting reviewer decision' : `Status is ${prettyStatus(row.status)}`],
                      ]
              ).map(([when, title, body]) => <Trail key={title} when={when} title={title} body={body} />)}
            </div>
          </section>
        </div>
      )}
    </AdminShell>
  )
}

function Trail({ when, title, body }: { when: string; title: string; body: string }) {
  return (
    <div className="flex gap-5">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[#edf3ff]"><FigmaIcon name="clock20" /></span>
      <div>
        <p className="text-xs leading-[17px] text-[#67758c]">{when}</p>
        <p className="mt-2 text-base leading-[22px] font-semibold text-[#101b3e]">{title}</p>
        <p className="mt-2 text-sm leading-5 text-[#67758c]">{body}</p>
      </div>
    </div>
  )
}

export function AdminAssetDetail() {
  const { kind = 'bond', id = '' } = useParams()
  const assetId = decodeURIComponent(id)
  const [bond, setBond] = useState<Bond | null>(null)
  const [stock, setStock] = useState<Stock | null>(null)
  const [holdings, setHoldings] = useState<Holding[]>([])
  const [clients, setClients] = useState<ClientRow[]>([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let live = true
    setLoading(true)
    Promise.all([adminApi.bonds(), adminApi.stocks(), adminApi.clients()])
      .then(([bonds, stocks, people]) => {
        if (!live) return
        setClients(people.items)
        if (kind === 'stock') {
          const match = stocks.items.find((row) => row.stockId === assetId || row.symbol === assetId)
          setStock(match ?? null)
          setBond(null)
          setHoldings(stocks.holdings.filter((row) => row.stockId === match?.stockId))
          if (!match) setError('This asset is not in the current catalogue.')
        } else {
          const match = bonds.items.find((row) => row.bondId === assetId || row.code === assetId)
          setBond(match ?? null)
          setStock(null)
          setHoldings(bonds.holdings.filter((row) => row.bondId === match?.bondId))
          if (!match) setError('This asset is not in the current catalogue.')
        }
      })
      .catch((cause: unknown) => { if (live) setError(cause instanceof Error ? cause.message : 'Unable to load this asset.') })
      .finally(() => { if (live) setLoading(false) })
    return () => { live = false }
  }, [kind, assetId])

  const name = bond?.name ?? stock?.companyName ?? 'Asset details'
  const allocated = holdings.reduce((sum, row) => sum + row.amount, 0)
  const investors = new Set(holdings.map((row) => row.clientId)).size
  const names = new Map(clients.map((row) => [row.accountId, row.displayName]))
  const [editing, setEditing] = useState(false)
  const [status, setStatus] = useState('')
  const [editNote, setEditNote] = useState('')
  const [saving, setSaving] = useState(false)
  const statusOptions = bond ? ['DRAFT', 'ACTIVE', 'SUSPENDED', 'MATURED', 'CLOSED'] : ['ACTIVE', 'SUSPENDED', 'CLOSED']

  async function saveAsset() {
    if (!statusOptions.includes(status)) {
      setEditNote('Choose a status the catalogue accepts.')
      return
    }
    setSaving(true)
    setEditNote('')
    try {
      if (bond) {
        const next = await adminApi.updateBond(bond.bondId, { status })
        setBond(next)
      } else if (stock) {
        const next = await adminApi.updateStock(stock.stockId, { status })
        setStock(next)
      }
      setEditNote('Availability updated on the catalogue.')
      setEditing(false)
    } catch (cause) {
      setEditNote(cause instanceof ApiError ? cause.message : 'Unable to update this asset.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <AdminShell
      crumb={name}
      eyebrow="Assets / Asset details"
      title={name}
      subtitle={bond ? `${bond.code} · Fixed income · ${bond.currency}` : stock ? `${stock.symbol} · Equity · ${stock.currency}` : 'Loading the asset.'}
      back={{ to: '/admin/assets', label: '←  Back to assets' }}
      actions={(bond || stock) ? <button type="button" className="inline-flex h-11 items-center rounded-lg bg-[#2458dc] px-4 text-sm font-medium text-white" onClick={() => { const current = bond?.status ?? stock?.status ?? ''; setStatus(statusOptions.includes(current) ? current : statusOptions[0]); setEditNote(''); setEditing(true) }}>Edit asset</button> : undefined}
    >
      <Dialog open={editing} onOpenChange={setEditing}>
        <DialogContent>
          <DialogTitle>Edit {name}</DialogTitle>
          <DialogDescription>Update the availability stored on this catalogue record.</DialogDescription>
          <label className="mt-5 flex flex-col gap-2 text-sm font-medium">Availability
            <select className="h-11 rounded-lg border border-[#e3e8f0] px-3 font-normal" value={status} onChange={(event) => setStatus(event.target.value)}>
              {statusOptions.map((item) => <option key={item}>{item}</option>)}
            </select>
          </label>
          {editNote && editing && <p className="mt-3 text-sm text-[#896b24]" role="alert">{editNote}</p>}
          <div className="mt-6 flex gap-3">
            <button type="button" className="h-11 rounded-lg border border-[#e3e8f0] px-4 text-sm font-medium text-[#2458dc]" onClick={() => setEditing(false)}>Cancel</button>
            <button type="button" className="h-11 flex-1 rounded-lg bg-[#2458dc] text-sm font-medium text-white disabled:opacity-50" disabled={saving} onClick={() => void saveAsset()}>{saving ? 'Saving…' : 'Save asset'}</button>
          </div>
        </DialogContent>
      </Dialog>
      {editNote && <p className="mb-6 text-sm text-[#67758c]">{editNote}</p>}
      <State loading={loading} error={error} />
      {(bond || stock) && (
        <div className="grid gap-6">
          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
            <Metric label="Allocated capital" value={money(allocated)} caption="Across client investments" />
            <Metric label="Investors" value={String(investors)} caption="Active allocations" />
            {bond ? <Metric label="Coupon" value={`${bond.couponRate.toFixed(2)}%`} caption="Rate on the bond record" /> : <Metric label="Price" value={money(stock?.currentPrice ?? 0)} caption={stock?.currency ?? ''} />}
            {bond ? <Metric label="Maturity" value={prettyDate(bond.maturityDate)} caption="Fixed-term instrument" /> : <Metric label="Quantity available" value={stock ? quantityLabel(stock.availableQuantity) : '—'} caption={stock?.exchange || 'Listed equity'} />}
          </div>
          <section className="rounded-xl border border-[#e3e8f0] bg-white p-6">
            <h2 className="font-display text-xl">Asset information</h2>
            <div className="mt-5 grid gap-6 md:grid-cols-2">
              <Detail label="Asset ID" value={bond?.bondId ?? stock?.stockId ?? '—'} />
              <Detail label="Asset class" value={bond ? 'Fixed income' : 'Equity'} />
              <Detail label="Minimum subscription" value={bond ? money(bond.minimumInvestment) : 'Not recorded'} />
              <Detail label="Income frequency" value="Not recorded" />
              <Detail label="Currency" value={bond?.currency ?? stock?.currency ?? 'GBP'} />
              <Detail label="Availability" value={bond?.status ?? stock?.status ?? '—'} />
            </div>
          </section>
          <section className="overflow-x-auto rounded-xl border border-[#e3e8f0] bg-white p-6">
            <h2 className="font-display text-xl">Client allocations</h2>
            <div className="mt-5 min-w-[720px]">
              <div className="grid grid-cols-6 bg-[#f5f7fb] py-3 text-[11px] font-medium text-[#67758c]">
                {['CLIENT', 'INVESTMENT ID', 'CURRENT VALUE', 'WEIGHT', 'STATUS', 'ACTION'].map((label) => <span key={label} className="px-1">{label === 'ACTION' ? '' : label}</span>)}
              </div>
              {holdings.length === 0 && <p className="py-6 text-sm text-[#67758c]">No data to display</p>}
              {holdings.map((row) => (
                <div key={row.holdingId} className="grid grid-cols-6 items-center border-b border-[#e3e8f0] py-3 text-sm">
                  <span>{names.get(row.clientId) ?? row.clientId}</span>
                  <span>{row.holdingId}</span>
                  <span>{money(row.amount)}</span>
                  <span>{allocated > 0 ? `${((row.amount / allocated) * 100).toFixed(1)}%` : '—'}</span>
                  <span className={statusClass(row.status)}>{row.status}</span>
                  <Link to={`/admin/clients/${encodeURIComponent(row.clientId)}`} className="font-medium text-[#2458dc]">View</Link>
                </div>
              ))}
            </div>
          </section>
          <section className="flex flex-wrap items-center justify-between gap-6 rounded-xl bg-[#edf3ff] p-6">
            <div className="max-w-3xl">
              <h2 className="text-base leading-[22px] font-semibold text-[#101b3e]">Asset documents</h2>
              <p className="mt-2 text-sm leading-5 text-[#67758c]">Product summary, terms and supporting materials are available in the document register.</p>
            </div>
            <Link to="/admin/documents" className="inline-flex h-11 items-center rounded-lg border border-[#e3e8f0] bg-white px-4 text-sm font-medium text-[#2458dc]">View documents</Link>
          </section>
          <p className="text-xs leading-[17px] text-[#67758c]">© 2026 Citi Prime Brokerage · Design concept · Sample data</p>
        </div>
      )}
    </AdminShell>
  )
}

export function AdminFundDetail() {
  const { clientId = '' } = useParams()
  const id = decodeURIComponent(clientId)
  const [client, setClient] = useState<ClientRow | null>(null)
  const [rows, setRows] = useState<AdminTransaction[]>([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let live = true
    setLoading(true)
    Promise.all([adminApi.client(id), adminApi.transactions(`&clientId=${encodeURIComponent(id)}&limit=100`)])
      .then(([detail, page]) => {
        if (!live) return
        setClient(detail.client)
        setRows(page.items.filter((row) => row.clientId === id && /deposit|withdraw/i.test(row.type)))
      })
      .catch((cause: unknown) => { if (live) setError(cause instanceof Error ? cause.message : 'Unable to load this cash account.') })
      .finally(() => { if (live) setLoading(false) })
    return () => { live = false }
  }, [id])

  const cash = client?.summary.availableCash ?? client?.availableCash ?? 0
  const pendingIn = rows.filter((row) => /deposit/i.test(row.type) && row.status === 'PENDING')
  const pendingOut = rows.filter((row) => /withdraw/i.test(row.type) && row.status === 'PENDING')
  const countLabel = (count: number) => count === 1 ? 'One request' : `${count} requests`

  return (
    <AdminShell
      crumb="GBP cash account"
      eyebrow="Funds / Fund details"
      title="GBP cash account"
      subtitle={client ? `${client.displayName} · Client ${client.accountId}` : 'Loading the cash account.'}
      back={{ to: '/admin/funds', label: '←  Back to funds' }}
      actions={client ? <Link to={`/admin/clients/${encodeURIComponent(client.accountId)}`} className="inline-flex h-11 items-center rounded-lg bg-[#2458dc] px-4 text-sm font-medium text-white">View client</Link> : undefined}
    >
      <State loading={loading} error={error} />
      {client && (
        <div className="grid gap-6">
          <div className="grid gap-6 lg:grid-cols-3">
            <Metric label="Cash balance" value={money(cash)} caption="GBP" />
            <Metric label="Pending deposits" value={money(pendingIn.reduce((sum, row) => sum + Math.abs(row.amount), 0))} caption={countLabel(pendingIn.length)} />
            <Metric label="Pending withdrawals" value={money(pendingOut.reduce((sum, row) => sum + Math.abs(row.amount), 0))} caption={countLabel(pendingOut.length)} />
          </div>
          <section className="rounded-xl border border-[#e3e8f0] bg-white p-6">
            <h2 className="font-display text-xl">Funding account</h2>
            <div className="mt-5 grid gap-6 md:grid-cols-2">
              <Detail label="Owner" value={client.displayName} />
              <Detail label="Account ID" value={client.accountId} />
              <Detail label="Currency" value="GBP" />
              <Detail label="Linked bank" value="Not recorded" />
              <Detail label="Bank verification" value="Not recorded" />
              <Detail label="Account status" value={client.status} />
            </div>
          </section>
          <section className="overflow-x-auto rounded-xl border border-[#e3e8f0] bg-white p-6">
            <h2 className="font-display text-xl">Funding ledger</h2>
            <div className="mt-5 min-w-[720px]">
              <div className="grid grid-cols-6 bg-[#f5f7fb] py-3 text-[11px] font-medium text-[#67758c]">
                {['REFERENCE', 'DATE', 'TYPE', 'AMOUNT', 'STATUS', 'ACTION'].map((label) => <span key={label} className="px-1">{label === 'ACTION' ? '' : label}</span>)}
              </div>
              {rows.length === 0 && <p className="py-6 text-sm text-[#67758c]">No data to display</p>}
              {rows.map((row) => (
                <div key={row.transactionId} className="grid grid-cols-6 items-center border-b border-[#e3e8f0] py-3 text-sm">
                  <span>{row.reference}</span>
                  <span>{row.dateLabel}</span>
                  <span>{movementTitle(row.type)}</span>
                  <span>{money(row.amount, true)}</span>
                  <span className={statusClass(row.status)}>{prettyStatus(row.status)}</span>
                  <Link to={transactionPath(row.reference, row.clientId)} className="font-medium text-[#2458dc]">{row.status === 'PENDING' ? 'Review' : 'View'}</Link>
                </div>
              ))}
            </div>
          </section>
          <p className="text-xs leading-[17px] text-[#67758c]">© 2026 Citi Prime Brokerage · Design concept · Sample data</p>
        </div>
      )}
    </AdminShell>
  )
}

export function AdminAllocation() {
  const { data } = useWealth()
  const clients = useLoad(useState(() => () => adminApi.clients())[0])
  const [form, setForm] = useState({ clientId: '', name: '', type: 'Fixed income', amount: '' })
  const [error, setError] = useState('')
  const [done, setDone] = useState('')
  const [busy, setBusy] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const client = clients.data?.items.find((row) => row.accountId === form.clientId)
  const amount = Number(form.amount) || 0
  const cash = client?.summary.availableCash ?? client?.availableCash ?? 0

  function ask(event: FormEvent) {
    event.preventDefault()
    if (!client || !form.name.trim() || !(amount > 0)) {
      setError('Choose a client, name the asset, and enter an amount greater than zero.')
      return
    }
    setError('')
    setConfirming(true)
  }

  async function submit() {
    if (!client) return
    setBusy(true)
    setError('')
    setConfirming(false)
    try {
      const created = await adminApi.createInvestment({ clientId: form.clientId, name: form.name.trim(), type: form.type, amount, currency: 'GBP', status: 'Pending' })
      setDone(created.investmentId)
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'Unable to record this allocation.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <AdminShell crumb="Investment allocation" title="Investment allocation" subtitle="Prepare a client allocation and review the funding source." back={{ to: '/admin/investments', label: '←  Back to investments' }} actions={<button form="allocation" type="submit" className="inline-flex h-11 items-center rounded-lg bg-[#2458dc] px-4 text-sm font-medium text-white disabled:opacity-50" disabled={busy}>{done ? 'Recorded' : 'Review allocation'}</button>}>
      <Dialog open={confirming} onOpenChange={setConfirming}>
        <DialogContent>
          <span className="mb-4 flex size-14 items-center justify-center rounded-2xl bg-[#edf3ff]"><FigmaIcon name="shield" /></span>
          <DialogTitle>Record {money(amount)} allocation?</DialogTitle>
          <DialogDescription>{form.name} for {client?.displayName}. Cash stays unchanged until a purchase is recorded.</DialogDescription>
          <div className="mt-6 flex gap-3">
            <button type="button" className="h-11 rounded-lg border border-[#e3e8f0] px-4 text-sm font-medium text-[#2458dc]" onClick={() => setConfirming(false)}>Cancel</button>
            <button type="button" className="h-11 flex-1 rounded-lg bg-[#2458dc] text-sm font-medium text-white disabled:opacity-50" disabled={busy} onClick={() => void submit()}>Record allocation</button>
          </div>
        </DialogContent>
      </Dialog>
      <form id="allocation" className="grid gap-6" onSubmit={ask}>
        <section className="rounded-xl border border-[#f3e7c3] bg-[#fbf4de] p-6">
          <h2 className="text-base font-semibold text-[#896b24]">Draft allocation</h2>
          <p className="mt-2 text-sm text-[#896b24]">Review the amount, asset terms and available balance before submitting. Recording an allocation does not move cash.</p>
        </section>
        <section className="rounded-xl border border-[#e3e8f0] bg-white p-6">
          <div className="grid gap-4 md:grid-cols-2">
            <label className="text-sm font-medium text-[#1b2846]">Client
              <select className="mt-2 h-11 w-full rounded-lg border border-[#e3e8f0] px-3 font-normal" value={form.clientId} onChange={(event) => setForm({ ...form, clientId: event.target.value })} required>
                <option value="">Select a client</option>
                {clients.data?.items.map((row) => <option key={row.accountId} value={row.accountId}>{row.displayName} · {row.accountId}</option>)}
              </select>
            </label>
            <label className="text-sm font-medium text-[#1b2846]">Asset
              <input className="mt-2 h-11 w-full rounded-lg border border-[#e3e8f0] px-3 font-normal" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required />
            </label>
            <label className="text-sm font-medium text-[#1b2846]">Allocation amount (GBP)
              <input className="mt-2 h-11 w-full rounded-lg border border-[#e3e8f0] px-3 font-normal" inputMode="decimal" value={form.amount} onChange={(event) => setForm({ ...form, amount: event.target.value })} required />
            </label>
            <label className="text-sm font-medium text-[#1b2846]">Instruction type
              <input className="mt-2 h-11 w-full rounded-lg border border-[#e3e8f0] px-3 font-normal" value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value })} />
            </label>
          </div>
          {error && <p className="mt-4 text-sm text-[#896b24]">{error}</p>}
          {done && <p className="mt-4 text-sm text-[#16816b]">Allocation {done} is pending on the investment register.</p>}
        </section>
        <div className="grid gap-6 lg:grid-cols-3">
          <Metric label="Available cash" value={money(cash)} caption="Before allocation" />
          <Metric label="Allocation amount" value={money(amount)} caption={form.name || 'Asset'} />
          <Metric label="Cash after allocation" value={money(cash)} caption="Cash stays unchanged until a purchase is recorded" />
        </div>
        <section className="rounded-xl border border-[#e3e8f0] bg-white p-6">
          <div className="grid gap-6 md:grid-cols-2">
            <Detail label="Funding account" value={client ? `GBP cash · •••• ${client.accountId.slice(-4)}` : 'Select a client'} />
            <Detail label="Settlement currency" value="GBP" />
            <Detail label="Submitted by" value={data?.account.displayName || 'Administrator'} />
            <Detail label="Approval policy" value="Pending until a reviewer updates the status" />
          </div>
        </section>
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-[#edf3ff] p-6">
          <div>
            <h2 className="text-base font-semibold text-[#101b3e]">Before you submit</h2>
            <p className="mt-2 max-w-xl text-sm text-[#67758c]">Confirm that the client instruction and product documents are attached to the allocation record.</p>
          </div>
          <Link to="/admin/documents" className="text-sm font-medium text-[#2458dc]">View supporting documents</Link>
        </section>
      </form>
    </AdminShell>
  )
}

export function AdminInvestmentDetail() {
  const { id = '' } = useParams()
  const investmentId = decodeURIComponent(id)
  const [row, setRow] = useState<AdminInvestment | null>(null)
  const [client, setClient] = useState<ClientRow | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [status, setStatus] = useState('Active')
  const [note, setNote] = useState('')
  const [saved, setSaved] = useState(false)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let live = true
    setLoading(true)
    adminApi.investments()
      .then(async (page) => {
        const match = page.items.find((item) => item.investmentId === investmentId)
        if (!match) throw new Error('This investment is not in the latest 100 records.')
        const detail = await adminApi.client(match.clientId).catch(() => null)
        if (!live) return
        setRow(match)
        setStatus(match.status)
        setClient(detail?.client ?? null)
      })
      .catch((cause: unknown) => { if (live) setError(cause instanceof Error ? cause.message : 'Unable to load this investment.') })
      .finally(() => { if (live) setLoading(false) })
    return () => { live = false }
  }, [investmentId])

  const invested = client?.summary.activelyInvested ?? 0
  const weight = row && invested > 0 ? `${((row.amount / invested) * 100).toFixed(1)}%` : 'Not recorded'
  const trading = row ? /equity|stock|trading/i.test(`${row.type} ${row.name}`) : false

  async function saveStatus() {
    if (!row || saving) return
    setSaving(true)
    setNote('')
    setSaved(false)
    try {
      const next = await adminApi.updateInvestment(row.investmentId, { status })
      setRow(next)
      setStatus(next.status)
      setSaved(true)
      setNote(`Status is now ${next.status}.`)
    } catch (cause) {
      setSaved(false)
      setNote(cause instanceof ApiError ? cause.message : 'Unable to update the status.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <AdminShell
      crumb={row?.name || 'Investment details'}
      eyebrow="Investments / Investment details"
      title={row?.name || 'Investment details'}
      subtitle={row ? `${row.investmentId} · ${client?.displayName ?? row.clientId} · ${row.status}` : 'Loading the record.'}
      back={{ to: '/admin/investments', label: '←  Back to investments' }}
      actions={row ? (
        <div className="flex flex-wrap gap-3">
          <Link to={`/admin/clients/${encodeURIComponent(row.clientId)}`} className="inline-flex h-11 items-center rounded-lg border border-[#e3e8f0] bg-white px-4 text-sm font-medium text-[#2458dc]">View client</Link>
          <Link to="/admin/assets" className="inline-flex h-11 items-center rounded-lg bg-[#2458dc] px-4 text-sm font-medium text-white">View asset</Link>
        </div>
      ) : undefined}
    >
      <State loading={loading} error={error} />
      {row && (
        <div className="grid gap-6">
          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
            <Metric label="Current value" value={money(row.amount)} caption={row.currency || 'GBP'} />
            <Metric label="Invested cost" value="Not recorded" caption="Original cost is not stored" />
            <Metric label={trading ? 'Trading profit' : 'Capital appreciation'} value="Not recorded" caption="No separate cost basis" />
            <Metric label="Client allocation" value={weight} caption="Of invested account value" />
          </div>
          <section className="rounded-xl border border-[#e3e8f0] bg-white p-6">
            <h2 className="font-display text-xl">Investment record</h2>
            <div className="mt-5 grid gap-6 md:grid-cols-2">
              <Detail label="Client" value={`${client?.displayName ?? row.clientId} · ${row.clientId}`} />
              <Detail label="Asset" value={row.name} />
              <Detail label="Start date" value={prettyDate(row.investmentDate)} />
              <Detail label="Maturity" value={prettyDate(row.maturityDate)} />
              <Detail label="Income treatment" value="Not recorded" />
              <Detail label="Account" value={`${row.type} · •••• ${row.clientId.slice(-4)}`} />
            </div>
            <div className="mt-6 flex flex-wrap items-end gap-3">
              <label className="text-sm font-medium text-[#1b2846]">Status
                <select className="mt-2 h-11 rounded-lg border border-[#e3e8f0] px-3 font-normal" value={status} onChange={(event) => setStatus(event.target.value)}>
                  {['Active', 'Pending', 'Closed', 'Matured'].map((item) => <option key={item}>{item}</option>)}
                </select>
              </label>
              <button type="button" className="h-11 rounded-lg bg-[#2458dc] px-4 text-sm font-medium text-white disabled:opacity-50" disabled={saving} onClick={() => void saveStatus()}>{saving ? 'Saving…' : 'Save status'}</button>
            </div>
            <p className="mt-3 text-xs text-[#67758c]">Status changes stay on this client.</p>
            {note && <p className={`mt-3 text-sm ${saved ? 'text-[#16816b]' : 'text-[#896b24]'}`} role={saved ? 'status' : 'alert'}>{note}</p>}
          </section>
          <section className="rounded-xl border border-[#e3e8f0] bg-white p-6">
            <h2 className="font-display text-xl">Investment history</h2>
            <div className="mt-5">
              <Trail when={prettyDate(row.investmentDate)} title="Investment opened" body={row.description || 'Recorded on the client account'} />
            </div>
          </section>
        </div>
      )}
    </AdminShell>
  )
}

export function AdminRoles() {
  const load = useState(() => () => adminApi.clients())[0]
  const { data, error, loading } = useLoad(load)
  const [note, setNote] = useState('')
  const rows = data?.items ?? []
  const clients = rows.filter((row) => row.role !== 'ADMIN').length
  const permissions = [
    ['View client records', 'Read assigned client and account information.'],
    ['Create allocations', 'Prepare investment instructions for review.'],
    ['Approve withdrawals', 'Approve funding requests on the transaction record.'],
    ['Review KYC', 'Inspect the client record and the documents on file.'],
    ['Manage access', 'Invite staff and change access permissions. Invitations are not stored.'],
  ]
  return (
    <AdminShell crumb="Roles & permissions" title="Roles & permissions" subtitle="Define which actions each staff role can perform." actions={<button type="button" className="inline-flex h-11 items-center rounded-lg bg-[#2458dc] px-4 text-sm font-medium text-white" onClick={() => setNote('Roles are fixed. Administrator and Client are the only roles stored, so this page does not write a permission change.')}>Save permissions</button>}>
      {note && <p className="mb-6 text-sm text-[#67758c]">{note}</p>}
      <State loading={loading} error={error} />
      <section className="rounded-xl border border-[#f3e7c3] bg-[#fbf4de] p-6">
        <h2 className="text-base font-semibold text-[#896b24]">Changes affect assigned users</h2>
        <p className="mt-2 text-sm text-[#896b24]">Review permissions carefully. This portal records Administrator and Client only.</p>
      </section>
      <section className="mt-6 overflow-x-auto rounded-xl border border-[#e3e8f0] bg-white p-6">
        <h2 className="font-display text-xl">Role overview</h2>
        <div className="mt-5 min-w-[640px]">
          <div className="grid grid-cols-4 bg-[#f5f7fb] py-3 text-[11px] font-medium text-[#67758c]">
            {['ROLE', 'USERS', 'SCOPE', 'ACCESS LEVEL'].map((label) => <span key={label} className="px-2">{label}</span>)}
          </div>
          <div className="grid grid-cols-4 border-b border-[#e3e8f0] py-3 text-sm"><span className="px-2">Administrator</span><span className="px-2">Not listed</span><span className="px-2">All workspace areas</span><span className="px-2">Full administration</span></div>
          <div className="grid grid-cols-4 border-b border-[#e3e8f0] py-3 text-sm"><span className="px-2">Client</span><span className="px-2">{clients}</span><span className="px-2">Their own account</span><span className="px-2">Portfolio, funding and profile</span></div>
          <p className="mt-3 text-xs text-[#67758c]">Staff accounts are not included in the client list, so this page does not show an administrator count.</p>
        </div>
      </section>
      <section className="mt-6 rounded-xl border border-[#e3e8f0] bg-white p-6">
        <h2 className="font-display text-xl">Administrator permissions</h2>
        <div className="mt-4 divide-y divide-[#e3e8f0]">
          {permissions.map(([title, body]) => (
            <div key={title} className="py-4">
              <p className="text-sm font-medium text-[#1b2846]">{title}</p>
              <p className="mt-1 text-sm text-[#67758c]">{body}</p>
            </div>
          ))}
        </div>
      </section>
    </AdminShell>
  )
}
