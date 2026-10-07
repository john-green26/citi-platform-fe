import { useState } from 'react'
import { api, ApiError } from '@/lib/api'
import { useNavigate } from 'react-router-dom'
import { FigmaIcon } from '@/components/FigmaIcon'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { Logo } from '@/components/Logo'
import { money } from '@/lib/format'
import { accountActionMessage, internalPath, membershipLabel, positiveAmounts, statusLabel } from '@/lib/portal'
import { AccountAlert } from '@/components/AccountAlert'
import { useWealth } from '@/wealth-context'

const quickLinks = [
  ['Dashboard', '/'],
  ['Portfolio', '/portfolio'],
  ['Assets', '/assets'],
  ['Investments', '/investments'],
  ['Funds', '/funds'],
  ['Transactions', '/transactions'],
  ['Documents', '/documents'],
  ['Settings', '/settings'],
] as const

export function Overlays() {
  const navigate = useNavigate()
  const wealth = useWealth()
  const { overlay, setOverlay, close, data, document } = wealth
  const [logoutError, setLogoutError] = useState('')
  async function signOut(to: string) {
    setLogoutError('')
    const signedOut = await wealth.logout()
    if (!signedOut) {
      setLogoutError('Unable to sign out. You are still signed in.')
      return
    }
    navigate(to)
  }
  const open = overlay.type !== 'none' && overlay.type !== 'mobile-nav'
  if (!data) return null

  return (
    <>
      {overlay.type === 'mobile-nav' && <MobileNav />}
      <Dialog open={open} onOpenChange={(next) => !next && close()}>
        <DialogContent
          className={overlay.type === 'document' ? 'w-[min(620px,calc(100%-32px))]' : overlay.type.endsWith('success') || overlay.type === 'saved' || overlay.type === 'review-deposit' || overlay.type === 'review-withdrawal' || overlay.type === 'sessions' ? 'w-[min(420px,calc(100%-32px))]' : undefined}
          onCloseAutoFocus={(event) => {
            event.preventDefault()
            wealth.restoreFocus()
          }}
        >
          {overlay.type === 'search' && (
            <>
              <DialogTitle>Quick navigation</DialogTitle>
              <DialogDescription>Jump straight to the screen you need.</DialogDescription>
              <div className="mt-6 flex flex-col gap-3">
                {quickLinks.map(([label, to]) => (
                  <Button key={to} variant="ghost" className="justify-start" onClick={() => { close(); navigate(to) }}>{label}</Button>
                ))}
              </div>
            </>
          )}
          {overlay.type === 'notifications' && data && (
            <>
              <DialogTitle>Notifications</DialogTitle>
              <DialogDescription>Updates about your account and requests.</DialogDescription>
              <p className="mt-4 text-xs text-[#67758c]">{data.notifications.unread > 0 ? `${data.notifications.unread} unread updates` : data.notifications.emptyCopy}</p>
              <div className="mt-3 flex flex-col gap-3">
                {data.notifications.items.map((item) => (
                  <button key={item.key} type="button" className={`rounded-xl border border-[#e3e8f0] p-4 text-left ${item.read ? 'opacity-70' : 'bg-[#f5f7fb]'}`} onClick={() => { close(); navigate(internalPath(item.href, '/notifications')) }}>
                    <p className="text-sm font-medium">{item.title}</p>
                    <p className="mt-2 text-sm text-[#67758c]">{item.body}</p>
                  </button>
                ))}
              </div>
              <div className="mt-5 flex flex-col gap-2">
                <Button variant="outline" disabled={data.notifications.unread === 0} onClick={() => void wealth.markRead()}>Mark all as read</Button>
                {wealth.actionError && <p className="text-sm text-[#896b24]" role="alert">{wealth.actionError}</p>}
                <Button variant="ghost" onClick={close}>Done</Button>
              </div>
            </>
          )}
          {overlay.type === 'account-menu' && data && (
            <>
              <DialogTitle>{data.account.shortName}</DialogTitle>
              <DialogDescription>{membershipLabel(data.account.membership)} · {data.account.accountId}</DialogDescription>
              <div className="mt-6 flex flex-col gap-2">
                {[
                  ['Account details', '/account'],
                  ['Documents', '/documents'],
                  ['Security', '/security'],
                ].map(([label, to]) => (
                  <Button key={to} variant="ghost" className="justify-start" onClick={() => { close(); navigate(to) }}>{label}</Button>
                ))}
                <Button variant="outline" onClick={() => setOverlay({ type: 'logout' })}>Log out</Button>
              </div>
            </>
          )}
          {overlay.type === 'logout' && (
            <>
              <span className="mb-4 flex size-14 items-center justify-center rounded-2xl bg-[#edf3ff]"><FigmaIcon name="shield" /></span>
              <DialogTitle>{data.session.role === 'ADMIN' ? 'Log out of the manager workspace?' : 'Log out of your account?'}</DialogTitle>
              <DialogDescription>{data.session.role === 'ADMIN' ? 'You will need to sign in again to review clients and operations.' : 'You will need to sign in again to view your account.'}</DialogDescription>
              <div className="mt-6 flex gap-3">
                <Button onClick={() => void signOut(data.session.role === 'ADMIN' ? '/admin/signed-out' : '/signed-out')}>Log out</Button>
                <Button variant="ghost" onClick={close}>Cancel</Button>
                {logoutError && <p className="text-sm text-[#896b24]" role="alert">{logoutError}</p>}
              </div>
            </>
          )}
          {overlay.type === 'sessions' && <EndOtherSessions />}
          {overlay.type === 'export' && <StatementDownload />}
          {overlay.type === 'upload' && (
            <>
              <DialogTitle>Upload a verification file</DialogTitle>
              <DialogDescription>Identity files are submitted on the verification page.</DialogDescription>
              <p className="mt-4 text-sm text-[#67758c]">Choose a document type and attach a PDF, JPEG, or PNG. Account statements stay under Documents.</p>
              <div className="mt-6 flex gap-3">
                <Button onClick={() => { close(); navigate('/kyc') }}>Go to verification</Button>
                <Button variant="ghost" onClick={close}>Close</Button>
              </div>
            </>
          )}
          {overlay.type === 'allocation' && data && <AllocationDetail />}
          {overlay.type === 'transaction' && data && <TransactionDetail />}
          {overlay.type === 'performance' && data && <PerformanceDetail />}
          {overlay.type === 'document' && document && (
            <>
              <p className="text-[11px] font-medium tracking-wide text-[#2458dc]">{document.eyebrow}</p>
              <DialogTitle className="mt-3">{document.title}</DialogTitle>
              <DialogDescription>{document.period}</DialogDescription>
              <dl className="mt-6 grid gap-3 text-sm">
                <Row label={document.holderLabel} value={document.holder} />
                <Row label={document.membershipLabel} value={document.membership} />
                <Row label="Current balance" value={money(document.currentBalance)} />
                <Row label="Actively invested" value={money(document.activelyInvested)} />
                <Row label="Growth to date" value={money(document.growthToDate)} />
              </dl>
              <p className="mt-6 text-xs text-[#67758c]">{document.disclaimer}</p>
              <DocumentPdf slug={document.slug} title={document.title} />
            </>
          )}
          {overlay.type === 'choose-deposit' && <AmountPicker kind="deposit" />}
          {overlay.type === 'choose-withdrawal' && <AmountPicker kind="withdrawal" />}
          {overlay.type === 'cash-account' && data && (
            <>
              <DialogTitle>Choose an account</DialogTitle>
              <DialogDescription>Funding uses the cash account on your profile.</DialogDescription>
              <div className="mt-6 rounded-xl border border-[#e3e8f0] p-4">
                <p className="text-xs text-[#67758c]">Account</p>
                <p className="mt-1 text-sm">Cash · {data.portfolio.cashAccount.mask}</p>
                <p className="mt-3 text-xs text-[#67758c]">Available cash</p>
                <p className="mt-1 text-sm">{money(data.portfolio.summary.availableCash)}</p>
              </div>
              <Button className="mt-5 w-full" variant="ghost" onClick={close}>Done</Button>
            </>
          )}
          {overlay.type === 'title' && <ChoiceList title="Choose title" body="Select an option to update the form." options={data?.account.titles ?? []} selected={wealth.draft?.title ?? ''} onSelect={(title) => wealth.draft && wealth.setDraft({ ...wealth.draft, title })} />}
          {overlay.type === 'country' && <ChoiceList title="Choose country" body="Select an option to update the form." options={data?.account.countries ?? []} selected={wealth.draft?.country ?? ''} onSelect={(country) => wealth.draft && wealth.setDraft({ ...wealth.draft, country })} />}
          {overlay.type === 'currency' && <ChoiceList title="Choose account currency" body="Select an option to update the form." options={data?.account.currencies ?? []} selected={wealth.bankDraft?.currency ?? ''} onSelect={(currency) => wealth.bankDraft && wealth.setBankDraft({ ...wealth.bankDraft, currency })} />}
          {overlay.type === 'review-deposit' && <Review kind="deposit" />}
          {overlay.type === 'review-withdrawal' && <Review kind="withdrawal" />}
          {overlay.type === 'processing' && (
            <>
              <DialogTitle>Sending your request</DialogTitle>
              <DialogDescription>
                {processingCopy(overlay.kind)}
              </DialogDescription>
              <p className="mt-6 text-sm text-[#67758c]">Please wait a moment…</p>
            </>
          )}
          {overlay.type === 'deposit-success' && (
            <Success
              title={pendingResult(overlay.result.status) ? 'Deposit pending review' : 'Deposit recorded'}
              body={pendingResult(overlay.result.status)
                ? 'The deposit is pending review. Available cash changes when it is completed.'
                : 'The deposit is recorded on the cash account.'}
              rows={[
                ['Status', statusLabel(overlay.result.status)],
                ['Reference', overlay.result.reference],
                ['Amount', money(overlay.result.amount)],
                ['Available cash', money(overlay.result.cashAfter)],
              ]}
            />
          )}
          {overlay.type === 'withdrawal-success' && (
            <Success
              title={pendingResult(overlay.result.status) ? 'Withdrawal pending review' : 'Withdrawal recorded'}
              body={pendingResult(overlay.result.status)
                ? 'The withdrawal is pending review. Available cash changes when it is completed.'
                : 'The withdrawal is recorded on the cash account.'}
              rows={[
                ['Status', statusLabel(overlay.result.status)],
                ['Reference', overlay.result.reference],
                ['Amount', money(overlay.result.amount)],
                ['Available cash', money(overlay.result.cashAfter)],
              ]}
            />
          )}
          {overlay.type === 'saved' && (
            <Success title={overlay.title} body={overlay.body} rows={[['Status', 'Updated'], ['Reference', overlay.reference]]} />
          )}
          {overlay.type === 'insufficient' && (
            <>
              <DialogTitle>Insufficient cash</DialogTitle>
              <DialogDescription>
                Available cash is {money(data?.portfolio.summary.availableCash ?? 0)}. Choose a lower amount.
              </DialogDescription>
              <div className="mt-6 flex flex-col gap-2">
                <Button onClick={() => setOverlay({ type: 'choose-withdrawal' })}>Choose another amount</Button>
                <Button variant="ghost" onClick={close}>Cancel</Button>
              </div>
            </>
          )}
          {overlay.type === 'bank-transfer' && (
            <>
              <DialogTitle>Bank transfer</DialogTitle>
              <DialogDescription>Confirmed deposits are added to your available cash.</DialogDescription>
              <dl className="mt-6 grid gap-3 text-sm">
                <Row label="Method" value="Bank transfer" />
                <Row label="Currency" value="GBP" />
              </dl>
              <p className="mt-4 text-sm text-[#67758c]">The transfer is recorded against your cash account.</p>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}

function MobileNav() {
  const { data, close, logout } = useWealth()
  const navigate = useNavigate()
  const [logoutError, setLogoutError] = useState('')
  if (!data) return null
  const links = [
    ['Portfolio', '/portfolio'],
    ['Assets', '/assets'],
    ['Investments', '/investments'],
    ['Funds', '/funds'],
    ['Transactions', '/transactions'],
    ['Documents', '/documents'],
    ['Profile', '/account'],
    ['Security', '/security'],
  ] as const
  return (
    <div className="fixed inset-0 z-50 overflow-auto bg-white p-6 lg:hidden">
      <div className="flex items-center justify-between">
        <Logo tone="blue" />
        <button type="button" className="text-sm font-medium text-[#2458dc]" onClick={close}>Close</button>
      </div>
      <p className="mt-6 text-xs tracking-[0.7px] text-[#896b24]">{membershipLabel(data.account.membership)}</p>
      <div className="mt-4 flex flex-col">
        {links.map(([label, to]) => (
          <button key={to} type="button" className="h-12 text-left text-sm" onClick={() => { close(); navigate(to) }}>{label}</button>
        ))}
        <button type="button" className="h-12 text-left text-sm" onClick={() => { void logout().then((signedOut) => { if (signedOut) { close(); navigate('/signed-out') } else setLogoutError('Unable to sign out. You are still signed in.') }) }}>Log out</button>
        {logoutError && <p className="text-sm text-[#896b24]" role="alert">{logoutError}</p>}
      </div>
    </div>
  )
}

function processingCopy(kind: 'deposit' | 'withdrawal'): string {
  return kind === 'deposit'
    ? 'Recording the deposit. It stays pending review until it is completed.'
    : 'Recording the withdrawal. It stays pending review until it is completed.'
}

function EndOtherSessions() {
  const { close } = useWealth()
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  async function endOthers() {
    setBusy(true)
    setError('')
    try {
      const result = await api.revokeOtherSessions()
      const count = result.revoked
      setNote(count === 0
        ? 'No other sessions were signed in. This device stays signed in.'
        : `Signed out ${count} other session${count === 1 ? '' : 's'}. This device stays signed in.`)
    } catch (cause) {
      const code = cause instanceof ApiError ? cause.code : undefined
      const message = cause instanceof Error ? cause.message : undefined
      setError(accountActionMessage(code, message, 'Unable to sign out other devices.'))
    } finally {
      setBusy(false)
    }
  }
  return (
    <>
      <span className="mb-4 flex size-14 items-center justify-center rounded-2xl bg-[#f5f7fb] text-[#67758c]"><FigmaIcon name="shield" /></span>
      <DialogTitle>End other sessions?</DialogTitle>
      <DialogDescription>You’ll stay signed in on this device. Other devices will need to sign in again.</DialogDescription>
      {note && <p className="mt-4 text-sm text-[#16816b]" role="status">{note}</p>}
      {error && <div className="mt-4"><AccountAlert code={undefined} message={error} /></div>}
      <div className="mt-6 flex gap-3">
        <Button variant="outline" className="flex-1" onClick={close}>{note ? 'Done' : 'Cancel'}</Button>
        {!note && <Button className="flex-1" disabled={busy} onClick={() => void endOthers()}>{busy ? 'Signing out…' : 'End other sessions'}</Button>}
      </div>
    </>
  )
}

function pendingResult(status: string): boolean {
  return /pending/i.test(status)
}

function StatementDownload() {
  const wealth = useWealth()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)
  async function download() {
    setBusy(true)
    setError('')
    setDone(false)
    try {
      await api.downloadPdf('/statements/latest', 'statement.pdf')
      setDone(true)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to download this statement.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <>
      <DialogTitle>Download statement</DialogTitle>
      <DialogDescription>Download the latest statement prepared from this account.</DialogDescription>
      <p className="mt-4 text-sm text-[#67758c]">The file is a PDF of the balances and ledger recorded on your account.</p>
      {done && <p className="mt-3 text-sm text-[#16816b]" role="status">The statement downloaded.</p>}
      {error && <p className="mt-3 text-sm text-[#896b24]" role="alert">{error}</p>}
      <div className="mt-6 flex gap-3">
        <Button disabled={busy} onClick={() => void download()}>{busy ? 'Preparing…' : 'Download PDF'}</Button>
        <Button variant="ghost" onClick={wealth.close}>Cancel</Button>
      </div>
    </>
  )
}

function DocumentPdf({ slug, title }: { slug: string; title: string }) {
  const { close } = useWealth()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)
  async function download() {
    setBusy(true)
    setError('')
    setDone(false)
    try {
      await api.downloadPdf(`/documents/${encodeURIComponent(slug)}/pdf`, `${slug}.pdf`)
      setDone(true)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to download this document.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="mt-6 flex flex-col gap-3">
      {done && <p className="text-sm text-[#16816b]" role="status">{title} downloaded.</p>}
      {error && <p className="text-sm text-[#896b24]" role="alert">{error}</p>}
      <div className="flex gap-3">
        <Button disabled={busy} onClick={() => void download()}>{busy ? 'Preparing…' : 'Download PDF'}</Button>
        <Button variant="ghost" onClick={close}>Close</Button>
      </div>
    </div>
  )
}

function AllocationDetail() {
  const { data, overlay, close } = useWealth()
  const slice = data?.portfolio.allocation.find((item) => overlay.type === 'allocation' && item.key === overlay.key)
  if (!slice) return null
  return (
    <>
      <DialogTitle>{slice.label}</DialogTitle>
      <DialogDescription>Your share of the portfolio at a glance.</DialogDescription>
      <p className="mt-6 font-display text-[32px] leading-[45px]">{money(slice.value)}</p>
      <dl className="mt-4 grid gap-3 text-sm">
        <Row label="Portfolio share" value={`${slice.share.toFixed(1)}%`} />
        <Row label={slice.detailLabel} value={money(slice.detailValue)} />
      </dl>
      <p className="mt-4 text-xs text-[#67758c]">Recorded portfolio · GBP</p>
      <Button className="mt-5" variant="ghost" onClick={close}>Done</Button>
    </>
  )
}

function TransactionDetail() {
  const { data, overlay, close } = useWealth()
  const row = data?.transactions.find((item) => overlay.type === 'transaction' && item.reference === overlay.reference)
  if (!row) {
    return (
      <>
        <DialogTitle>Transaction unavailable</DialogTitle>
        <DialogDescription>This transaction is no longer on the current list.</DialogDescription>
        <Button className="mt-5" variant="ghost" onClick={close}>Done</Button>
      </>
    )
  }
  return (
    <>
      <DialogTitle>{row.title}</DialogTitle>
      <DialogDescription>{row.dateLabel}</DialogDescription>
      <p className={`mt-4 font-display text-[32px] leading-[45px] ${row.amount >= 0 ? 'text-[#16816b]' : ''}`}>{money(row.amount, true)}</p>
      <dl className="mt-4 grid gap-3 text-sm">
        <Row label="Status" value={row.status} />
        <Row label="Account" value={row.account} />
      </dl>
    </>
  )
}

function PerformanceDetail() {
  const { data } = useWealth()
  const points = data?.portfolio.performance['6M'] ?? []
  return (
    <>
      <DialogTitle>Portfolio performance</DialogTitle>
      <DialogDescription>Portfolio value from the balances recorded on your account.</DialogDescription>
      <dl className="mt-6 grid gap-3 text-sm">
        {points.map((point) => (
          <Row key={point.label} label={point.label} value={money(point.value)} />
        ))}
      </dl>
    </>
  )
}

function AmountPicker({ kind }: { kind: 'deposit' | 'withdrawal' }) {
  const wealth = useWealth()
  const cash = wealth.data?.portfolio.summary.availableCash ?? 0
  const options = positiveAmounts(kind === 'deposit' ? [1000, 5000, 10000] : [1000, 2500, cash])
  return (
    <>
      <DialogTitle>Choose an amount</DialogTitle>
      <DialogDescription>
        {kind === 'deposit' ? 'Select an amount to add to your cash account.' : `Available cash: ${money(cash)}. Select an amount to continue.`}
      </DialogDescription>
      <div className="mt-6 flex flex-col gap-3">
        {options.map((amount) => (
          <Button
            key={amount}
            variant="outline"
            onClick={() => {
              if (kind === 'deposit') {
                wealth.setDepositAmount(amount)
                wealth.setOverlay({ type: 'review-deposit' })
              } else {
                wealth.setWithdrawAmount(amount)
                wealth.setOverlay({ type: 'review-withdrawal' })
              }
            }}
          >
            {money(amount)}{kind === 'withdrawal' && amount === cash ? ' · Full balance' : ''}
          </Button>
        ))}
        <Button variant="ghost" onClick={wealth.close}>Cancel</Button>
      </div>
    </>
  )
}

function ChoiceList({
  title,
  body,
  options,
  selected,
  onSelect,
}: {
  title: string
  body: string
  options: string[]
  selected: string
  onSelect: (value: string) => void
}) {
  const { close } = useWealth()
  return (
    <>
      <DialogTitle>{title}</DialogTitle>
      <DialogDescription>{body}</DialogDescription>
      <div className="mt-6 flex flex-col gap-2">
        {options.map((option) => (
          <Button key={option} variant={option === selected ? 'default' : 'outline'} onClick={() => { onSelect(option); close() }}>{option}</Button>
        ))}
      </div>
    </>
  )
}

function Review({ kind }: { kind: 'deposit' | 'withdrawal' }) {
  const wealth = useWealth()
  const amount = kind === 'deposit' ? wealth.depositAmount : wealth.withdrawAmount
  const mask = wealth.data?.portfolio.cashAccount.mask || '••••'
  return (
    <>
      <p className="text-[11px] font-medium tracking-wide text-[#67758c]">STEP 2 · REVIEW REQUEST</p>
      <DialogTitle className="mt-3">{kind === 'deposit' ? 'Review deposit' : 'Review withdrawal'}</DialogTitle>
      <DialogDescription>Confirm the amount, account, and method. The record stays pending review until it is completed.</DialogDescription>
      <dl className="mt-6 grid gap-3 rounded-xl bg-[#f5f7fb] p-4 text-sm">
        <Row label="Amount" value={money(amount)} />
        <Row label="Account" value={`Cash · ${mask}`} />
        <Row label="Method" value="Bank transfer" />
        <Row label="Status" value="Pending review" />
      </dl>
      {wealth.actionError && <div className="mt-4"><AccountAlert message={wealth.actionError} /></div>}
      <Button className="mt-5 w-full" disabled={wealth.busy || amount < 0.01} onClick={() => void (kind === 'deposit' ? wealth.submitDeposit() : wealth.submitWithdrawal())}>
        {wealth.busy ? 'Sending…' : kind === 'deposit' ? 'Confirm deposit' : 'Confirm withdrawal'}
      </Button>
      <button type="button" className="mt-3 w-full text-center text-sm font-medium text-[#2458dc]" onClick={() => wealth.setOverlay({ type: 'none' })}>Back to details</button>
    </>
  )
}

function Success({ title, body, rows }: { title: string; body: string; rows: [string, string][] }) {
  const { close } = useWealth()
  return (
    <>
      <span className="mb-5 flex size-12 items-center justify-center rounded-2xl bg-[#eaf7f1] text-[#16816b]"><FigmaIcon name="check" /></span>
      <DialogTitle>{title}</DialogTitle>
      <DialogDescription>{body}</DialogDescription>
      <dl className="mt-6 grid gap-3 text-sm">
        {rows.map(([label, value]) => (
          <Row key={label} label={label} value={value} />
        ))}
      </dl>
      <Button className="mt-6 w-full" onClick={close}>Done</Button>
    </>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <dt className="text-[#67758c]">{label}</dt>
      <dd className="text-right font-medium">{value}</dd>
    </div>
  )
}
