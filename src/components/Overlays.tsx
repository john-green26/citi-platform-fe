import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { FigmaIcon } from '@/components/FigmaIcon'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { Logo } from '@/components/Logo'
import { money } from '@/lib/format'
import { internalPath, membershipLabel, positiveAmounts } from '@/lib/portal'
import { useWealth } from '@/wealth'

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
        <DialogContent className={overlay.type === 'document' ? 'w-[min(620px,calc(100%-32px))]' : undefined}>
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
                <Button variant="outline" onClick={() => void wealth.markRead()}>Mark all as read</Button>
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
                  ['Banking details', '/banking'],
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
          {overlay.type === 'sessions' && (
            <>
              <DialogTitle>Sign out other devices</DialogTitle>
              <DialogDescription>Only this browser session is recorded for your account.</DialogDescription>
              <p className="mt-4 text-sm text-[#67758c]">Other devices are not stored on this portal, so there is nothing else to sign out. You can still log out of this browser.</p>
              <div className="mt-6 flex gap-3">
                <Button onClick={() => void signOut('/signed-out')}>Log out this browser</Button>
                {logoutError && <p className="text-sm text-[#896b24]" role="alert">{logoutError}</p>}
                <Button variant="ghost" onClick={close}>Cancel</Button>
              </div>
            </>
          )}
          {overlay.type === 'export' && (
            <>
              <DialogTitle>Export statement</DialogTitle>
              <DialogDescription>Statements are prepared as account documents.</DialogDescription>
              <p className="mt-4 text-sm text-[#67758c]">Open Documents to download the latest statement prepared for this account.</p>
              <div className="mt-6 flex gap-3">
                <Button onClick={() => { close(); navigate('/documents') }}>View documents</Button>
                <Button variant="ghost" onClick={close}>Cancel</Button>
              </div>
            </>
          )}
          {overlay.type === 'upload' && (
            <>
              <DialogTitle>Upload document</DialogTitle>
              <DialogDescription>Identity documents are recorded by your account team.</DialogDescription>
              <p className="mt-4 text-sm text-[#67758c]">This portal does not accept a file upload. Ask your account team to add the document, then review it under Documents.</p>
              <div className="mt-6 flex gap-3">
                <Button onClick={() => { close(); navigate('/documents') }}>View documents</Button>
                <Button variant="ghost" onClick={close}>Cancel</Button>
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
                {overlay.kind === 'deposit' ? 'Adding the amount to your available cash.' : 'Taking the amount from your available cash.'}
              </DialogDescription>
              <p className="mt-6 text-sm text-[#67758c]">Please wait a moment…</p>
            </>
          )}
          {overlay.type === 'deposit-success' && (
            <Success
              title="Deposit complete"
              body="The amount has been added to your available cash."
              rows={[
                ['Status', overlay.result.status],
                ['Reference', overlay.result.reference],
                ['Amount', money(overlay.result.amount)],
                ['Method', overlay.result.method],
              ]}
            />
          )}
          {overlay.type === 'withdrawal-success' && (
            <Success
              title="Withdrawal complete"
              body="The amount has been taken from your available cash."
              rows={[
                ['Status', overlay.result.status],
                ['Reference', overlay.result.reference],
                ['Amount', money(overlay.result.amount)],
                ['Method', overlay.result.method],
              ]}
            />
          )}
          {overlay.type === 'saved' && (
            <Success title={overlay.title} body={overlay.body} rows={[['Status', 'Updated'], ['Reference', overlay.reference]]} />
          )}
          {overlay.type === 'insufficient' && (
            <>
              <DialogTitle>Amount exceeds available cash</DialogTitle>
              <DialogDescription>
                You have {money(data?.portfolio.summary.availableCash ?? 0)} available. Choose a lower amount or use your full balance.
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
    ['Dashboard', '/'],
    ['Portfolio', '/portfolio'],
    ['Assets', '/assets'],
    ['Investments', '/investments'],
    ['Funds', '/funds'],
    ['Transactions', '/transactions'],
    ['KYC', '/kyc'],
    ['Documents', '/documents'],
    ['Notifications', '/notifications'],
    ['Profile', '/account'],
    ['Security', '/security'],
    ['Settings', '/settings'],
  ] as const
  return (
    <div className="fixed inset-0 z-50 overflow-auto bg-white p-6 lg:hidden">
      <div className="flex items-center justify-between">
        <Logo tone="blue" />
        <button type="button" className="text-sm text-[#2458dc]" onClick={close}>Close</button>
      </div>
      <div className="mt-8 flex items-center gap-3">
        <span className="flex size-11 items-center justify-center rounded-2xl bg-[#f5f7fb] text-sm">{data.account.initials}</span>
        <div>
          <p className="font-medium">{data.account.shortName}</p>
          <p className="text-xs text-[#67758c]">Personal account · {data.portfolio.cashAccount.mask}</p>
        </div>
      </div>
      <p className="mt-3 text-xs tracking-[0.7px] text-[#896b24]">{membershipLabel(data.account.membership)}</p>
      <p className="mt-1 text-xs text-[#67758c]">{data.account.email}</p>
      <div className="mt-6 flex flex-col">
        {links.map(([label, to]) => (
          <button key={to} type="button" className="h-12 text-left text-sm" onClick={() => { close(); navigate(to) }}>{label}</button>
        ))}
        <button type="button" className="h-12 text-left text-sm" onClick={() => { void logout().then((signedOut) => { if (signedOut) { close(); navigate('/signed-out') } else setLogoutError('Unable to sign out. You are still signed in.') }) }}>Log out</button>
        {logoutError && <p className="text-sm text-[#896b24]" role="alert">{logoutError}</p>}
      </div>
      <Button variant="outline" className="mt-4 w-full" onClick={close}>Close menu</Button>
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
  const cash = wealth.data?.portfolio.summary.availableCash ?? 0
  const amount = kind === 'deposit' ? wealth.depositAmount : wealth.withdrawAmount
  const after = kind === 'deposit' ? cash + amount : cash - amount
  const canSubmit = wealth.data?.session.role === 'ADMIN'
  return (
    <>
      <p className="text-[11px] font-medium text-[#2458dc]">STEP 2 · REVIEW REQUEST</p>
      <DialogTitle className="mt-3">{kind === 'deposit' ? 'Review deposit' : 'Review withdrawal'}</DialogTitle>
      <DialogDescription>{canSubmit ? 'Check the details before confirming your request.' : 'Your account team records this transfer.'}</DialogDescription>
      <dl className="mt-6 grid gap-3 text-sm">
        <Row label="Amount" value={money(amount)} />
        <Row label="Account" value={wealth.data?.portfolio.cashAccount.label ?? 'Cash account'} />
        <Row label={kind === 'deposit' ? 'Method' : 'Destination'} value={kind === 'deposit' ? 'Bank transfer' : `Linked bank · ${wealth.data?.banking.accountNumberMasked || 'not added yet'}`} />
        {canSubmit && <Row label="Status after confirmation" value="Completed" />}
        {canSubmit && <Row label="Cash after completion" value={money(after)} />}
      </dl>
      {canSubmit && <p className="mt-4 text-xs text-[#67758c]">Your available cash updates as soon as you confirm.</p>}
      {wealth.actionError && <p className="mt-3 text-sm text-[#896b24]" role="alert">{wealth.actionError}</p>}
      {canSubmit ? (
        <Button className="mt-5 w-full" disabled={wealth.busy || amount < 0.01} onClick={() => void (kind === 'deposit' ? wealth.submitDeposit() : wealth.submitWithdrawal())}>
          {wealth.busy ? 'Sending…' : 'Confirm request'}
        </Button>
      ) : (
        <p className="mt-5 text-sm text-[#67758c]">Your account team records this transfer. Client accounts cannot submit it.</p>
      )}
    </>
  )
}

function Success({ title, body, rows }: { title: string; body: string; rows: [string, string][] }) {
  const { close } = useWealth()
  return (
    <>
      <DialogTitle>{title}</DialogTitle>
      <DialogDescription>{body}</DialogDescription>
      <dl className="mt-6 grid gap-3 text-sm">
        {rows.map(([label, value]) => (
          <Row key={label} label={label} value={value} />
        ))}
      </dl>
      <p className="mt-4 text-xs text-[#67758c]">Saved to your account.</p>
      <Button className="mt-5" onClick={close}>Done</Button>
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
