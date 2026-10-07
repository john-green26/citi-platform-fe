import { useEffect, useRef, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { AdminShell } from '@/components/AdminShell'
import { RecordPager } from '@/components/RecordPager'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { FigmaIcon } from '@/components/FigmaIcon'
import { adminApi, type AdminInvestment, type AdminTransaction, type AuditRow, type Bond, type ClientRow, type Holding, type Stock } from '@/lib/admin'
import { ApiError, api, type DocumentSummary, type KycOverview, type MfaStatus } from '@/lib/api'
import { money } from '@/lib/format'
import { administratorDirectory, typeLabel, kycStatusLabel, LIST_LIMIT, moreRecords, quantityLabel, recordedWhen, routeMissing, transactionPath, transactionUpdateBody, type ListShape } from '@/lib/portal'
import { useWealth } from '@/wealth-context'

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
    <AdminShell crumb="Assets" title="Assets" subtitle="Bonds and stocks available to client accounts." actions={<div className="flex flex-wrap gap-3"><Link to="/admin/bonds" className="inline-flex h-11 items-center rounded-lg bg-[#2458dc] px-4 text-sm font-medium text-white">Add bond</Link><Link to="/admin/stocks" className="inline-flex h-11 items-center rounded-lg bg-[#2458dc] px-4 text-sm font-medium text-white">Add stock</Link></div>}>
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
  const [skip, setSkip] = useState(0)
  const shape = useRef<ListShape>('array')
  const [rows, setRows] = useState<AdminTransaction[]>([])
  const [meta, setMeta] = useState<{ count: number; total: number | null; limit: number } | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    let live = true
    adminApi.transactions('&status=', skip, shape.current)
      .then((list) => {
        if (!live) return
        shape.current = list.shape
        setRows(list.items.filter((row) => /deposit|withdraw/i.test(row.type)))
        setMeta({ count: list.items.length, total: list.total, limit: list.limit })
        setError('')
      })
      .catch((cause: unknown) => { if (live) setError(cause instanceof Error ? cause.message : 'Unable to load this page.') })
      .finally(() => { if (live) setLoading(false) })
    return () => { live = false }
  }, [skip])
  return (
    <AdminShell crumb="Funds" title="Funds" subtitle="Deposits and withdrawals recorded against client cash accounts." actions={<Link to="/admin/funds/add" className="inline-flex h-11 items-center rounded-lg bg-[#2458dc] px-4 text-sm font-medium text-white">Add funds</Link>}>
      <State loading={loading} error={error} />
      {!loading && !error && (
        <section className="overflow-x-auto rounded-xl border border-[#e3e8f0] bg-white p-6">
          <div className="min-w-[720px]">
            <div className="grid grid-cols-5 bg-[#f5f7fb] text-[11px] font-medium text-[#67758c]">
              {['CLIENT', 'TYPE', 'DATE', 'AMOUNT', 'STATUS'].map((label) => <span key={label} className="px-3 py-2">{label}</span>)}
            </div>
            {rows.length === 0 && <p className="px-3 py-6 text-sm text-[#67758c]">No data to display</p>}
            {rows.map((row) => (
              <div key={row.transactionId} className="grid grid-cols-5 items-center border-b border-[#e3e8f0] py-3 text-xs">
                <Link to={`/admin/funds/${encodeURIComponent(row.clientId)}`} className="px-3 font-medium text-[#2458dc]">{row.clientName}</Link>
                <span className="px-3">{typeLabel(row.type)}</span>
                <span className="px-3">{row.dateLabel}</span>
                <span className="px-3">{money(row.amount, true)}</span>
                <span className="px-3">{prettyStatus(row.status)} · <Link to={transactionPath(row.reference, row.clientId)} className="font-medium text-[#2458dc]">Review</Link></span>
              </div>
            ))}
          </div>
          <RecordPager skip={skip} limit={meta?.limit ?? LIST_LIMIT} count={meta?.count ?? 0} total={meta?.total ?? null} onSkip={setSkip} />
        </section>
      )}
    </AdminShell>
  )
}

export function AdminKyc() {
  const load = useState(() => async () => {
    const page = await adminApi.clients()
    const clients = page.items.filter((row) => row.role !== 'ADMIN')
    const records = await Promise.all(clients.map((row) => adminApi.clientKyc(row.accountId).catch(() => null)))
    return { items: clients.map((row, index) => ({ client: row, kyc: records[index] })) }
  })[0]
  const { data, error, loading } = useLoad(load)
  const [note, setNote] = useState('')
  const rows = data?.items ?? []
  const kycOf = (row: (typeof rows)[number]) => (row.kyc?.status ?? 'NOT_SUBMITTED').toUpperCase()
  const awaiting = rows.filter((row) => kycOf(row) === 'PENDING').length
  const needs = rows.filter((row) => kycOf(row) === 'REJECTED' || kycOf(row) === 'NOT_SUBMITTED' || kycOf(row) === 'MISSING').length
  const verified = rows.filter((row) => kycOf(row) === 'APPROVED').length
  return (
    <AdminShell crumb="KYC management" title="KYC management" subtitle="Prioritise verification reviews and outstanding client requirements." actions={<button type="button" className="inline-flex h-11 items-center rounded-lg bg-[#2458dc] px-4 text-sm font-medium text-white" onClick={() => setNote('This desk does not export a file. The queue below is the current client list.')}>Export review queue</button>}>
      {note && <p className="mb-6 text-sm text-[#67758c]">{note}</p>}
      <State loading={loading} error={error} />
      {data && (
        <div className="grid gap-6">
          <div className="grid gap-6 lg:grid-cols-3">
            <Metric label="Awaiting review" value={String(awaiting)} caption="Complete submissions" />
            <Metric label="Needs information" value={String(needs)} caption="Client response required" />
            <Metric label="Approved" value={String(verified)} caption="On the current client list" />
          </div>
          <section className="overflow-x-auto rounded-xl border border-[#e3e8f0] bg-white p-6">
            <h2 className="font-display text-xl">Verification queue</h2>
            <div className="mt-5 min-w-[760px]">
              <div className="grid grid-cols-6 bg-[#f5f7fb] py-3 text-[11px] font-medium text-[#67758c]">
                {['CLIENT', 'CLIENT ID', 'DOCUMENTS', 'SUBMITTED', 'STATUS', 'ACTION'].map((label) => <span key={label} className="px-2">{label === 'ACTION' ? '' : label}</span>)}
              </div>
              {rows.length === 0 && <p className="py-6 text-sm text-[#67758c]">No data to display</p>}
              {rows.map(({ client, kyc }) => (
                <div key={client.accountId} className="grid grid-cols-6 items-center border-b border-[#e3e8f0] py-3 text-sm">
                  <span className="px-2">{client.displayName}</span>
                  <span className="px-2">{client.accountId}</span>
                  <span className="px-2">{kyc ? String(kyc.documentCount) : '—'}</span>
                  <span className="px-2">{recordedWhen(kyc?.submittedAt)}</span>
                  <span className="px-2">{kycStatusLabel(kyc?.status)}</span>
                  <Link to={`/admin/kyc/${client.accountId}`} className="px-2 font-medium text-[#2458dc]">Review</Link>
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
  const [clientName, setClientName] = useState('')
  const [kyc, setKyc] = useState<KycOverview | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [ask, setAsk] = useState<'APPROVED' | 'REJECTED' | ''>('')
  const [reason, setReason] = useState('')
  const [formError, setFormError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const [downloading, setDownloading] = useState('')
  useEffect(() => {
    let live = true
    Promise.all([adminApi.client(id), adminApi.clientKyc(id)])
      .then(([profile, overview]) => {
        if (!live) return
        setClientName(profile.client.displayName)
        setKyc(overview)
      })
      .catch((cause: unknown) => { if (live) setError(cause instanceof Error ? cause.message : 'Unable to load this page.') })
      .finally(() => { if (live) setLoading(false) })
    return () => { live = false }
  }, [id])
  async function decide() {
    if (ask === 'REJECTED' && !reason.trim()) {
      setFormError('Give a reason so the client knows what to resubmit.')
      return
    }
    if (!ask) return
    setBusy(true)
    setFormError('')
    try {
      const result = await adminApi.kycDecision(id, { decision: ask, reason: reason.trim() || undefined })
      setKyc(result.kyc)
      setNotice(`Verification is ${result.status.toLowerCase()}.`)
      setAsk('')
      setReason('')
    } catch (cause) {
      setFormError(cause instanceof ApiError ? cause.message : 'Unable to record this decision.')
    } finally {
      setBusy(false)
    }
  }
  async function downloadFile(documentId: string, name: string) {
    setDownloading(documentId)
    setFormError('')
    try {
      await api.downloadAttachment(`/kyc/documents/${encodeURIComponent(documentId)}/file`, name)
    } catch (cause) {
      setFormError(cause instanceof ApiError ? cause.message : 'Unable to download this file.')
    } finally {
      setDownloading('')
    }
  }
  const status = kycStatusLabel(kyc?.status)
  return (
    <AdminShell
      crumb={clientName ? `${clientName} · KYC review` : 'KYC review'}
      eyebrow="KYC management / KYC details"
      title={clientName ? `${clientName} · KYC review` : 'KYC review'}
      subtitle={kyc ? `${id} · ${status}` : 'Loading the verification record.'}
      back={{ to: '/admin/kyc', label: '←  Back to KYC' }}
      actions={kyc ? (
        <div className="flex flex-wrap gap-3">
          <button type="button" className="inline-flex h-11 items-center rounded-lg border border-[#e3e8f0] bg-white px-4 text-sm font-medium text-[#2458dc]" onClick={() => { setFormError(''); setAsk('REJECTED') }}>Reject</button>
          <button type="button" className="inline-flex h-11 items-center rounded-lg bg-[#2458dc] px-4 text-sm font-medium text-white" onClick={() => { setFormError(''); setAsk('APPROVED') }}>Approve verification</button>
        </div>
      ) : undefined}
    >
      <Dialog open={ask !== ''} onOpenChange={(open) => { if (!open) setAsk('') }}>
        <DialogContent>
          <DialogTitle>{ask === 'APPROVED' ? `Approve verification for ${clientName || 'this client'}?` : 'Reject this verification'}</DialogTitle>
          <DialogDescription>
            {ask === 'APPROVED' ? 'Pending documents are marked approved on this account.' : 'A rejection needs a reason the client will see.'}
          </DialogDescription>
          {ask === 'REJECTED' && (
            <label className="mt-4 flex flex-col gap-2 text-sm font-medium">
              Reason
              <textarea className="min-h-24 rounded-lg border border-[#e3e8f0] px-3 py-2 font-normal" maxLength={500} value={reason} onChange={(event) => setReason(event.target.value)} />
            </label>
          )}
          {formError && <p className="mt-3 text-sm text-[#896b24]" role="alert">{formError}</p>}
          <div className="mt-6 flex gap-3">
            <button type="button" className="h-11 rounded-lg border border-[#e3e8f0] px-4 text-sm font-medium text-[#2458dc]" onClick={() => setAsk('')}>Cancel</button>
            <button type="button" className="h-11 flex-1 rounded-lg bg-[#2458dc] text-sm font-medium text-white disabled:opacity-50" disabled={busy} onClick={() => void decide()}>
              {busy ? 'Saving…' : ask === 'APPROVED' ? 'Approve verification' : 'Reject verification'}
            </button>
          </div>
        </DialogContent>
      </Dialog>
      <State loading={loading} error={error} />
      {notice && <p className="mb-6 rounded-xl border border-[#e3e8f0] bg-white p-4 text-sm text-[#16816b]" role="status">{notice}</p>}
      {formError && !ask && <p className="mb-6 text-sm text-[#896b24]" role="alert">{formError}</p>}
      {kyc && (
        <div className="grid gap-6">
          <section className="rounded-xl border border-[#f3e7c3] bg-[#fbf4de] p-6">
            <h2 className="text-base font-semibold text-[#896b24]">{status}</h2>
            <p className="mt-2 text-sm text-[#896b24]">{kyc.reason || (kyc.pendingCount ? `${kyc.pendingCount} file${kyc.pendingCount === 1 ? '' : 's'} waiting for a decision.` : 'No pending files on this review.')}</p>
          </section>
          <section className="rounded-xl border border-[#e3e8f0] bg-white p-6">
            <h2 className="font-display text-xl">Supporting documents</h2>
            {kyc.documents.length === 0 && <p className="mt-4 text-sm text-[#67758c]">No identity submission is recorded on this review.</p>}
            <ul className="mt-4 divide-y divide-[#e3e8f0]">
              {kyc.documents.map((item) => (
                <li key={item.documentId} className="flex items-center justify-between gap-4 py-4 text-sm">
                  <span>
                    <span className="block font-medium text-[#101b3e]">{item.kindLabel}</span>
                    <span className="text-[#67758c]">{item.fileName} · {kycStatusLabel(item.status)} · {recordedWhen(item.uploadedAt)}</span>
                  </span>
                  <button type="button" className="font-medium text-[#2458dc] disabled:opacity-50" disabled={downloading === item.documentId} onClick={() => void downloadFile(item.documentId, item.fileName)}>
                    {downloading === item.documentId ? 'Downloading…' : 'Download'}
                  </button>
                </li>
              ))}
            </ul>
            <Link to={`/admin/clients/${encodeURIComponent(id)}`} className="mt-4 inline-flex text-sm font-medium text-[#2458dc]">Open client record</Link>
          </section>
          <section className="rounded-xl border border-[#e3e8f0] bg-white p-6">
            <h2 className="font-display text-xl">Review history</h2>
            <div className="mt-5">
              <Trail when={recordedWhen(kyc.submittedAt)} title={kyc.submittedAt ? 'Submission received' : 'No submission'} body={kyc.decidedAt ? `${status} on ${recordedWhen(kyc.decidedAt)}.` : 'Waiting for a decision on the pending files.'} />
            </div>
          </section>
        </div>
      )}
    </AdminShell>
  )
}

export function AdminDocuments() {
  const clients = useLoad(useState(() => () => adminApi.clients())[0])
  const [clientId, setClientId] = useState('')
  const [documents, setDocuments] = useState<DocumentSummary[]>([])
  const [loadedClient, setLoadedClient] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busySlug, setBusySlug] = useState('')
  const loadingDocs = Boolean(clientId) && loadedClient !== clientId
  const shownDocuments = loadedClient === clientId ? documents : []
  useEffect(() => {
    if (!clientId) return
    let live = true
    adminApi.clientDocuments(clientId)
      .then((rows) => { if (live) setDocuments(rows) })
      .catch((cause: unknown) => { if (live) setError(cause instanceof Error ? cause.message : 'Unable to load documents.') })
      .finally(() => { if (live) setLoadedClient(clientId) })
    return () => { live = false }
  }, [clientId])
  async function download(slug: string, title: string) {
    setBusySlug(slug)
    setError('')
    setNotice('')
    try {
      await api.downloadPdf(`/clients/${encodeURIComponent(clientId)}/documents/${encodeURIComponent(slug)}/pdf`, `${slug}.pdf`)
      setNotice(`${title} downloaded.`)
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'Unable to download this PDF.')
    } finally {
      setBusySlug('')
    }
  }
  return (
    <AdminShell crumb="Documents" title="Documents" subtitle="Download the statements prepared from a client account. Verification files are uploaded by the client.">
      <section className="rounded-xl border border-[#e3e8f0] bg-white p-6">
        <h2 className="font-display text-xl">Client statements</h2>
        <label className="mt-4 flex max-w-md flex-col gap-2 text-sm font-medium">
          Client
          <select className="h-11 rounded-lg border border-[#e3e8f0] px-3 font-normal" value={clientId} onChange={(event) => setClientId(event.target.value)}>
            <option value="">Select a client</option>
            {clients.data?.items.map((row) => <option key={row.accountId} value={row.accountId}>{row.displayName} · {row.accountId}</option>)}
          </select>
        </label>
        {clients.loading && <p className="mt-4 text-sm text-[#67758c]">Loading clients…</p>}
        {clients.error && <p className="mt-4 text-sm text-[#896b24]" role="alert">{clients.error}</p>}
        {loadingDocs && <p className="mt-4 text-sm text-[#67758c]">Loading documents…</p>}
        {notice && <p className="mt-4 text-sm text-[#16816b]" role="status">{notice}</p>}
        {error && <p className="mt-4 text-sm text-[#896b24]" role="alert">{error}</p>}
        {clientId && !loadingDocs && shownDocuments.length === 0 && !error && <p className="mt-4 text-sm text-[#67758c]">No statements are prepared for this client yet.</p>}
        <ul className="mt-4 divide-y divide-[#e3e8f0]">
          {shownDocuments.map((item) => (
            <li key={item.slug} className="flex items-center justify-between gap-4 py-3 text-sm">
              <span>
                <span className="block font-medium">{item.title}</span>
                <span className="text-xs text-[#67758c]">{item.subtitle} · {item.category}</span>
              </span>
              <button type="button" className="font-medium text-[#2458dc] disabled:opacity-50" disabled={busySlug === item.slug} onClick={() => void download(item.slug, item.title)}>
                {busySlug === item.slug ? 'Preparing…' : 'Download PDF'}
              </button>
            </li>
          ))}
        </ul>
      </section>
    </AdminShell>
  )
}

const auditToday = new Date().toDateString()

export function AdminAudit() {
  const load = useState(() => () => adminApi.audits())[0]
  const { data, error, loading } = useLoad(load)
  const [note, setNote] = useState('')
  const items = data?.items ?? []
  const today = auditToday
  const eventsToday = items.filter((row) => new Date(row.timestamp).toDateString() === today).length
  const actors = new Set(items.map((row) => row.actorId)).size
  return (
    <AdminShell crumb="Audit logs" title="Audit logs" subtitle="A chronological record of changes, access and approvals." actions={<button type="button" className="inline-flex h-11 items-center rounded-lg bg-[#2458dc] px-4 text-sm font-medium text-white" onClick={() => setNote('The audit log is read only. The table on this page is the record.')}>Export audit log</button>}>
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
  const { data: wealth } = useWealth()
  const selfId = wealth?.account.accountId ?? ''
  const load = useState(() => () => Promise.all([adminApi.clients(), adminApi.settings(), adminApi.admins()]))[0]
  const { data, error, loading } = useLoad(load)
  const [note, setNote] = useState('')
  const [statusError, setStatusError] = useState('')
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({ name: '', email: '', role: 'Administrator' })
  const [statusById, setStatusById] = useState<Record<string, string>>({})
  const [busyId, setBusyId] = useState('')
  const [confirm, setConfirm] = useState<{ id: string; name: string; next: 'Active' | 'Suspended' } | null>(null)
  const [passwordFor, setPasswordFor] = useState<ClientRow | null>(null)
  const [ownMfa, setOwnMfa] = useState<MfaStatus | null>(null)
  const rows = administratorDirectory(data?.[0].items ?? [], data?.[2] ?? [], data?.[1])
  useEffect(() => {
    let live = true
    api.mfaStatus().then((next) => { if (live) setOwnMfa(next) }).catch(() => { if (live) setOwnMfa(null) })
    return () => { live = false }
  }, [])

  function statusOf(row: ClientRow) {
    return statusById[row.accountId] ?? row.status
  }

  function askStatus(row: ClientRow) {
    const current = statusOf(row)
    const next = current === 'Suspended' ? 'Active' : 'Suspended'
    setStatusError('')
    setConfirm({ id: row.accountId, name: row.displayName, next })
  }

  async function applyStatus() {
    if (!confirm) return
    const pending = confirm
    setBusyId(pending.id)
    setStatusError('')
    try {
      const updated = await adminApi.setClientStatus(pending.id, pending.next)
      setStatusById((current) => ({ ...current, [pending.id]: updated.status }))
      setConfirm(null)
    } catch (cause) {
      setStatusError(cause instanceof Error ? cause.message : 'Unable to update the account status.')
      setConfirm(null)
    } finally {
      setBusyId('')
    }
  }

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
      <Dialog open={Boolean(confirm)} onOpenChange={(next) => { if (!next) setConfirm(null) }}>
        <DialogContent>
          <DialogTitle>{confirm?.next === 'Suspended' ? `Suspend ${confirm.name}` : `Activate ${confirm?.name ?? ''}`}</DialogTitle>
          <DialogDescription>
            {confirm?.next === 'Suspended'
              ? 'They are signed out and cannot sign in until the account is active again.'
              : 'They can sign in again.'}
          </DialogDescription>
          <p className="mt-4 text-sm">Are you sure you want to perform this action?</p>
          <div className="mt-6 flex gap-3">
            <button type="button" className="h-11 flex-1 rounded-lg bg-[#2458dc] text-sm font-medium text-white disabled:opacity-50" disabled={Boolean(busyId)} onClick={() => void applyStatus()}>Confirm</button>
            <button type="button" className="h-11 rounded-lg border border-[#e3e8f0] px-4 text-sm font-medium text-[#2458dc]" onClick={() => setConfirm(null)}>Cancel</button>
          </div>
        </DialogContent>
      </Dialog>
      <AdminPasswordDialog
        admin={passwordFor}
        onClose={() => setPasswordFor(null)}
        onSaved={(name) => {
          setPasswordFor(null)
          setNote(`${name}'s password was updated.`)
        }}
      />
      {note && <p className="mb-6 text-sm text-[#67758c]">{note}</p>}
      {statusError && <p className="mb-6 text-sm text-[#896b24]" role="alert">{statusError}</p>}
      <State loading={loading} error={error} />
      {data && (
        <div className="grid gap-6">
          <div className="grid gap-6 lg:grid-cols-3">
            <Metric label="Active users" value={String(rows.length)} caption="Accounts on the current list" />
            <Metric label="Pending invitations" value="0" caption="Waiting for activation" />
            <Metric label="Your authenticator" value={ownMfa ? (ownMfa.enrolled ? 'On' : 'Off') : '…'} caption="Other accounts are not listed with an authenticator status" />
          </div>
          <section className="overflow-x-auto rounded-xl border border-[#e3e8f0] bg-white p-6">
            <h2 className="font-display text-xl">Team members</h2>
            <div className="mt-5 min-w-[760px]">
              <div className="grid grid-cols-6 bg-[#f5f7fb] py-3 text-[11px] font-medium text-[#67758c]">
                {['NAME', 'EMAIL', 'ROLE', 'MFA', 'STATUS', 'ACTION'].map((label) => <span key={label} className="px-2">{label === 'ACTION' ? '' : label}</span>)}
              </div>
              {rows.map((row) => {
                const status = statusOf(row)
                const administrator = row.role === 'ADMIN'
                return (
                  <div key={row.accountId} className="grid grid-cols-6 items-center border-b border-[#e3e8f0] py-3 text-sm">
                    <span>{row.displayName}</span>
                    <span>{row.email}</span>
                    <span>{administrator ? 'Administrator' : 'Client'}</span>
                    <span>{row.accountId === selfId ? (ownMfa?.enrolled ? 'On' : ownMfa ? 'Off' : '…') : 'Not listed'}</span>
                    <span className={statusClass(status)}>{status}</span>
                    <span className="flex flex-col items-start gap-1">
                      {administrator && (
                        <button type="button" className="font-medium text-[#2458dc] disabled:opacity-50" disabled={busyId === row.accountId} onClick={() => askStatus(row)}>
                          {status === 'Suspended' ? 'Activate' : 'Suspend'}
                        </button>
                      )}
                      {administrator && row.accountId !== selfId && (
                        <button type="button" className="font-medium text-[#2458dc]" onClick={() => { setStatusError(''); setPasswordFor(row) }}>Set password</button>
                      )}
                      <Link to="/admin/roles" className="font-medium text-[#2458dc]">View role</Link>
                    </span>
                  </div>
                )
              })}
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

function passwordProblem(password: string, confirm: string, currentPassword: string): string {
  if (password.length > 72) return 'Use a password of 72 characters or fewer.'
  if (password.length < 8 || !/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/[0-9]|[^A-Za-z0-9]/.test(password)) {
    return 'Use 8 or more characters with an uppercase letter, a lowercase letter, and a number or symbol.'
  }
  if (password !== confirm) return 'Enter the same password in both fields.'
  if (!currentPassword) return 'Enter your password.'
  return ''
}

function AdminPasswordDialog({
  admin,
  onClose,
  onSaved,
}: {
  admin: ClientRow | null
  onClose: () => void
  onSaved: (name: string) => void
}) {
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [currentPassword, setCurrentPassword] = useState('')
  const [error, setError] = useState('')
  const [review, setReview] = useState(false)
  const [busy, setBusy] = useState(false)

  const adminId = admin?.accountId ?? ''
  const [seenAdmin, setSeenAdmin] = useState(adminId)
  if (seenAdmin !== adminId) {
    setSeenAdmin(adminId)
    setPassword('')
    setConfirm('')
    setCurrentPassword('')
    setError('')
    setReview(false)
    setBusy(false)
  }

  async function submit() {
    if (!admin) return
    if (!review) {
      const problem = passwordProblem(password, confirm, currentPassword)
      setError(problem)
      if (!problem) setReview(true)
      return
    }
    setBusy(true)
    setError('')
    try {
      await adminApi.setAdminPassword(admin.accountId, { password, currentPassword })
      onSaved(admin.displayName)
    } catch (cause) {
      setReview(false)
      setError(cause instanceof Error ? cause.message : 'Unable to update the password.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open={Boolean(admin)} onOpenChange={(next) => { if (!next) onClose() }}>
      <DialogContent>
        <DialogTitle>Set password</DialogTitle>
        <DialogDescription>
          {review
            ? `Set a new password for ${admin?.displayName}. They will use it to sign in. There is no email.`
            : `Choose a password for ${admin?.displayName ?? 'this administrator'}. Enter your own password to confirm. There is no email.`}
        </DialogDescription>
        {!review && (
          <form className="mt-5 grid gap-4" onSubmit={(event) => { event.preventDefault(); void submit() }}>
            <label className="text-sm font-medium">New password
              <input type="password" autoComplete="new-password" className="mt-2 h-11 w-full rounded-lg border border-[#e3e8f0] px-3 font-normal" value={password} onChange={(event) => setPassword(event.target.value)} />
            </label>
            <label className="text-sm font-medium">Confirm new password
              <input type="password" autoComplete="new-password" className="mt-2 h-11 w-full rounded-lg border border-[#e3e8f0] px-3 font-normal" value={confirm} onChange={(event) => setConfirm(event.target.value)} />
            </label>
            <label className="text-sm font-medium">Your password
              <input type="password" autoComplete="current-password" className="mt-2 h-11 w-full rounded-lg border border-[#e3e8f0] px-3 font-normal" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} />
            </label>
            {error && <p className="text-sm text-[#896b24]" role="alert">{error}</p>}
            <div className="flex gap-3">
              <button type="button" className="h-11 rounded-lg border border-[#e3e8f0] px-4 text-sm font-medium text-[#2458dc]" onClick={onClose}>Cancel</button>
              <button type="submit" className="h-11 flex-1 rounded-lg bg-[#2458dc] text-sm font-medium text-white">Review</button>
            </div>
          </form>
        )}
        {review && (
          <div className="mt-6">
            <p className="text-sm">Are you sure you want to perform this action?</p>
            {error && <p className="mt-3 text-sm text-[#896b24]" role="alert">{error}</p>}
            <div className="mt-6 flex gap-3">
              <button type="button" className="h-11 flex-1 rounded-lg bg-[#2458dc] text-sm font-medium text-white disabled:opacity-50" disabled={busy} onClick={() => void submit()}>{busy ? 'Saving…' : 'Confirm'}</button>
              <button type="button" className="h-11 rounded-lg border border-[#e3e8f0] px-4 text-sm font-medium text-[#2458dc]" onClick={() => setReview(false)}>Back</button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}

function prettyStatus(status: string) {
  const known: Record<string, string> = { DRAFT: 'Draft', PENDING: 'Pending review', COMPLETED: 'Completed', FAILED: 'Failed', CANCELLED: 'Cancelled', REVERSED: 'Reversed' }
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
    const query = clientFilter
      ? `&q=${encodeURIComponent(id)}&clientId=${encodeURIComponent(clientFilter)}`
      : `&q=${encodeURIComponent(id)}`
    const openLedger = async () => {
      let skip = 0
      let shape: ListShape = 'array'
      const collected: AdminTransaction[] = []
      for (let pageNumber = 0; pageNumber < 20; pageNumber += 1) {
        const page = await adminApi.transactions(query, skip, shape)
        shape = page.shape
        const found = page.items.filter((item) => item.reference === id || item.transactionId === id)
        const chosen = clientFilter ? found.filter((item) => item.clientId === clientFilter) : found
        collected.push(...chosen)
        if (!live) return
        const older = moreRecords(page.items.length, page.limit, page.skip, page.total)
        if (collected.length > 1 || !older) break
        skip += page.limit
      }
      if (!live) return
      if (collected.length === 1) {
        const detail = await adminApi.client(collected[0].clientId).catch(() => null)
        if (!live) return
        setRow(collected[0])
        setMatches(collected)
        setClient(detail?.client ?? null)
        return
      }
      setRow(null)
      setClient(null)
      setMatches(collected)
      setError(collected.length === 0 ? 'This transaction is not on the current records.' : '')
    }
    openLedger()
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
          {pending && <button type="button" className="inline-flex h-11 items-center rounded-lg border border-[#e3e8f0] bg-white px-4 text-sm font-medium text-[#2458dc] disabled:opacity-50" disabled={busy} onClick={() => void approve()}>{busy ? 'Approving…' : 'Approve request'}</button>}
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
            <button type="button" className="h-11 flex-1 rounded-lg bg-[#2458dc] text-sm font-medium text-white disabled:opacity-50" disabled={busy} onClick={() => { setConfirming(false); void approve() }}>{busy ? 'Approving…' : 'Approve withdrawal'}</button>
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
          <p className="text-xs leading-[17px] text-[#67758c]">© 2026 Citi Prime Brokerage</p>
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
  const [meta, setMeta] = useState<{ count: number; total: number | null; limit: number } | null>(null)
  const [skip, setSkip] = useState(0)
  const shape = useRef<ListShape>('array')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let live = true
    Promise.all([adminApi.client(id), adminApi.transactions(`&clientId=${encodeURIComponent(id)}`, skip, shape.current)])
      .then(([detail, page]) => {
        if (!live) return
        shape.current = page.shape
        setClient(detail.client)
        setRows(page.items.filter((row) => row.clientId === id && /deposit|withdraw/i.test(row.type)))
        setMeta({ count: page.items.length, total: page.total, limit: page.limit })
      })
      .catch((cause: unknown) => { if (live) setError(cause instanceof Error ? cause.message : 'Unable to load this cash account.') })
      .finally(() => { if (live) setLoading(false) })
    return () => { live = false }
  }, [id, skip])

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
            <RecordPager skip={skip} limit={meta?.limit ?? LIST_LIMIT} count={meta?.count ?? 0} total={meta?.total ?? null} onSkip={setSkip} />
          </section>
          <p className="text-xs leading-[17px] text-[#67758c]">© 2026 Citi Prime Brokerage</p>
        </div>
      )}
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
    const show = async (match: AdminInvestment) => {
      const detail = await adminApi.client(match.clientId).catch(() => null)
      if (!live) return
      setRow(match)
      setStatus(match.status)
      setClient(detail?.client ?? null)
    }
    adminApi.investment(investmentId)
      .then((match) => show(match))
      .catch(async (cause: unknown) => {
        if (!live) return
        if (cause instanceof ApiError && routeMissing(cause.status, cause.message)) {
          let skip = 0
          let shape: ListShape = 'array'
          for (let pageNumber = 0; pageNumber < 20; pageNumber += 1) {
            const page = await adminApi.investments('', skip, shape)
            shape = page.shape
            const match = page.items.find((item) => item.investmentId === investmentId || item.key === investmentId)
            if (match) {
              await show(match)
              return
            }
            if (!moreRecords(page.items.length, page.limit, page.skip, page.total)) break
            skip += page.limit
          }
          if (!live) return
          setError('This investment is not on the current records.')
          return
        }
        if (!live) return
        setError(cause instanceof Error ? cause.message : 'Unable to load this investment.')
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
