import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { AccountAlert } from '@/components/AccountAlert'
import { AdminShell } from '@/components/AdminShell'
import { FigmaIcon } from '@/components/FigmaIcon'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { adminApi, type AdminTransaction, type ClientRow } from '@/lib/admin'
import { ApiError } from '@/lib/api'
import { money } from '@/lib/format'
import { accountActionMessage, statusLabel } from '@/lib/portal'
import { useWealth } from '@/wealth-context'

export function AdminAddFunds() {
  const { data } = useWealth()
  const [params] = useSearchParams()
  const initial = params.get('mode') === 'withdrawal' ? 'WITHDRAWAL' : 'DEPOSIT'
  const [clients, setClients] = useState<ClientRow[] | null>(null)
  const [loadError, setLoadError] = useState('')
  const [clientId, setClientId] = useState('')
  const [kind, setKind] = useState<'DEPOSIT' | 'WITHDRAWAL'>(initial)
  const [raw, setRaw] = useState('')
  const [review, setReview] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [errorCode, setErrorCode] = useState<string | undefined>()
  const [done, setDone] = useState<AdminTransaction | null>(null)

  useEffect(() => {
    let live = true
    adminApi.clients()
      .then((page) => { if (live) setClients(page.items.filter((row) => row.role === 'CLIENT')) })
      .catch((cause: unknown) => { if (live) setLoadError(cause instanceof Error ? cause.message : 'Unable to load clients.') })
    return () => { live = false }
  }, [])

  const client = clients?.find((row) => row.accountId === clientId) ?? null
  const cash = client?.summary?.availableCash ?? client?.availableCash ?? 0
  const amount = Number(raw.replace(/[^0-9.]/g, ''))
  const valid = Number.isFinite(amount) && amount >= 0.01
  const deposit = kind === 'DEPOSIT'

  function openReview() {
    if (!client) {
      setError('Choose a client.')
      setErrorCode(undefined)
      return
    }
    if (!valid) {
      setError('Enter an amount greater than zero.')
      setErrorCode(undefined)
      return
    }
    if (!deposit && amount > cash) {
      const message = 'The client does not have enough available cash for this transaction.'
      setErrorCode('INSUFFICIENT_CASH')
      setError(accountActionMessage('INSUFFICIENT_CASH', message, message))
      return
    }
    if (client.status && client.status !== 'Active') {
      const message = 'This client account is not active, so funds and assets cannot be assigned.'
      setErrorCode('ACCOUNT_NOT_ACTIVE')
      setError(accountActionMessage('ACCOUNT_NOT_ACTIVE', message, message))
      return
    }
    setError('')
    setErrorCode(undefined)
    setReview(true)
  }

  async function confirm() {
    if (!client || !valid) return
    setBusy(true)
    setError('')
    setErrorCode(undefined)
    try {
      const created = await adminApi.createTransaction({
        clientId: client.accountId,
        type: kind,
        amount,
        currency: 'GBP',
        status: 'PENDING',
        description: 'Bank transfer',
        direction: deposit ? 'credit' : 'debit',
      })
      setReview(false)
      setDone(created)
      setRaw('')
    } catch (cause) {
      const code = cause instanceof ApiError ? cause.code : undefined
      const message = cause instanceof Error ? cause.message : undefined
      setErrorCode(code)
      setError(accountActionMessage(code, message, 'Unable to record this funding.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <AdminShell
      crumb={deposit ? 'Add funds' : 'Withdraw funds'}
      title={deposit ? 'Add funds' : 'Withdraw funds'}
      subtitle="Record a bank transfer for a client. It stays pending review until you complete it."
      back={{ to: '/admin/funds', label: '←  Back to funds' }}
    >
      <div className="mb-6 flex gap-2">
        <button type="button" className={`h-11 rounded-lg px-4 text-sm ${deposit ? 'bg-[#edf3ff] text-[#2458dc]' : 'border border-[#e3e8f0] bg-white'}`} onClick={() => setKind('DEPOSIT')}>Add funds</button>
        <button type="button" className={`h-11 rounded-lg px-4 text-sm ${!deposit ? 'bg-[#edf3ff] text-[#2458dc]' : 'border border-[#e3e8f0] bg-white'}`} onClick={() => setKind('WITHDRAWAL')}>Withdraw funds</button>
      </div>
      <form className="grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_320px]" onSubmit={(event) => { event.preventDefault(); openReview() }}>
        <section className="rounded-xl border border-[#e3e8f0] bg-white p-6">
          <h2 className="font-display text-xl">{deposit ? 'Deposit details' : 'Withdrawal details'}</h2>
          <p className="mt-1 text-sm text-[#67758c]">Enter an amount and choose the client account.</p>
          {loadError && <p className="mt-4 text-sm text-[#896b24]" role="alert">{loadError}</p>}
          <label className="mt-6 block text-sm font-medium">
            Client
            <select className="mt-2 h-12 w-full rounded-lg border border-[#e3e8f0] px-3 font-normal" value={clientId} onChange={(event) => setClientId(event.target.value)}>
              <option value="">{clients ? 'Select a client' : 'Loading clients…'}</option>
              {clients?.map((row) => <option key={row.accountId} value={row.accountId}>{row.displayName} · {row.accountId}</option>)}
            </select>
          </label>
          <p className="mt-6 text-xs text-[#67758c]">Available cash</p>
          <p className="font-display text-[26px] leading-9">{client ? money(cash) : '—'}</p>
          <label className="mt-6 block text-sm font-medium">
            Amount (GBP)
            <input className="mt-2 h-12 w-full rounded-lg border border-[#e3e8f0] px-3 font-normal outline-none focus:border-[#2458dc]" inputMode="decimal" value={raw} onChange={(event) => setRaw(event.target.value)} />
          </label>
          <p className="mt-6 text-sm font-medium">Method</p>
          <p className="mt-2 text-sm">Bank transfer</p>
          {error && !review && <div className="mt-4"><AccountAlert code={errorCode} message={error} /></div>}
          <div className="mt-6 flex gap-3">
            <button type="submit" className="inline-flex h-11 items-center rounded-lg bg-[#2458dc] px-4 text-sm font-medium text-white">Review {deposit ? 'deposit' : 'withdrawal'}</button>
            <Link to="/admin/funds" className="inline-flex h-11 items-center text-sm font-medium text-[#2458dc]">Cancel</Link>
          </div>
        </section>
        <aside className="h-fit rounded-xl border border-[#e3e8f0] bg-white p-6">
          <h2 className="font-display text-xl">At a glance</h2>
          <dl className="mt-4 space-y-3 text-sm">
            <div className="flex justify-between gap-4"><dt className="text-[#67758c]">Available cash</dt><dd>{client ? money(cash) : '—'}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-[#67758c]">Amount</dt><dd>{valid ? money(amount) : '—'}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-[#67758c]">Status</dt><dd>Pending review</dd></div>
          </dl>
          <p className="mt-6 text-sm text-[#67758c]">Recorded by {data?.account.displayName || 'the administrator'}. Completing the record is a separate step.</p>
        </aside>
      </form>
      <Dialog open={review} onOpenChange={setReview}>
        <DialogContent className="w-[min(420px,calc(100%-32px))]">
          <p className="text-[11px] font-medium tracking-wide text-[#67758c]">STEP 2 · REVIEW REQUEST</p>
          <DialogTitle className="mt-3">{deposit ? 'Review deposit' : 'Review withdrawal'}</DialogTitle>
          <DialogDescription>Confirm the amount, account, and method before the record is saved as pending review.</DialogDescription>
          <dl className="mt-6 grid gap-3 rounded-xl bg-[#f5f7fb] p-4 text-sm">
            <div className="flex justify-between gap-4"><dt className="text-[#67758c]">Amount</dt><dd className="font-medium">{money(valid ? amount : 0)}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-[#67758c]">Account</dt><dd className="text-right font-medium">Cash · •••• {client?.accountId.slice(-4)}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-[#67758c]">Method</dt><dd className="font-medium">Bank transfer</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-[#67758c]">Status</dt><dd className="font-medium">Pending review</dd></div>
          </dl>
          {error && <div className="mt-4"><AccountAlert code={errorCode} message={error} /></div>}
          <button type="button" className="mt-5 h-11 w-full rounded-lg bg-[#2458dc] text-sm font-medium text-white disabled:opacity-50" disabled={busy} onClick={() => void confirm()}>{busy ? 'Saving…' : deposit ? 'Confirm deposit' : 'Confirm withdrawal'}</button>
          <button type="button" className="mt-3 w-full text-sm font-medium text-[#2458dc]" onClick={() => setReview(false)}>Back to details</button>
        </DialogContent>
      </Dialog>
      <Dialog open={Boolean(done)} onOpenChange={(open) => !open && setDone(null)}>
        <DialogContent className="w-[min(420px,calc(100%-32px))]">
          <span className="mb-5 flex size-12 items-center justify-center rounded-2xl bg-[#eaf7f1] text-[#16816b]"><FigmaIcon name="check" /></span>
          <DialogTitle>{deposit ? 'Deposit pending review' : 'Withdrawal pending review'}</DialogTitle>
          <DialogDescription>The record is saved. Available cash changes when the status is completed.</DialogDescription>
          <dl className="mt-6 grid gap-3 text-sm">
            <div className="flex justify-between gap-4"><dt className="text-[#67758c]">Status</dt><dd className="font-medium">{statusLabel(done?.status || 'PENDING')}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-[#67758c]">Reference</dt><dd className="font-medium">{done?.reference || done?.transactionId}</dd></div>
          </dl>
          <button type="button" className="mt-6 h-11 w-full rounded-lg bg-[#2458dc] text-sm font-medium text-white" onClick={() => setDone(null)}>Done</button>
        </DialogContent>
      </Dialog>
    </AdminShell>
  )
}
