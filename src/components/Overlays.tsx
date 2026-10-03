import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { Logo } from '@/components/Logo'
import { money } from '@/lib/format'
import { useWealth } from '@/wealth'

const quickLinks = [
  ['Portfolio overview', '/'],
  ['Trading account', '/investments/trading'],
  ['Bond investments', '/investments/bonds'],
  ['Deposit accounts', '/investments/deposits'],
  ['Funding activity', '/funding'],
  ['Documents', '/documents'],
  ['Banking details', '/banking'],
] as const

export function Overlays() {
  const navigate = useNavigate()
  const wealth = useWealth()
  const { overlay, setOverlay, close, data, document } = wealth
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
                  <button key={item.key} type="button" className={`rounded-xl border border-[#e3e8f0] p-4 text-left ${item.read ? 'opacity-70' : 'bg-[#f5f7fb]'}`} onClick={() => { close(); navigate(item.href) }}>
                    <p className="text-sm font-medium">{item.title}</p>
                    <p className="mt-2 text-sm text-[#67758c]">{item.body}</p>
                  </button>
                ))}
              </div>
              <div className="mt-5 flex flex-col gap-2">
                <Button variant="outline" onClick={() => void wealth.markRead()}>Mark all as read</Button>
                <Button variant="ghost" onClick={close}>Done</Button>
              </div>
            </>
          )}
          {overlay.type === 'account-menu' && data && (
            <>
              <DialogTitle>{data.account.shortName}</DialogTitle>
              <DialogDescription>Gold account · {data.account.accountId}</DialogDescription>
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
              <DialogTitle>Log out of your account?</DialogTitle>
              <DialogDescription>You can return to the dashboard in this design preview.</DialogDescription>
              <div className="mt-6 flex gap-3">
                <Button onClick={() => void wealth.logout().then(() => navigate('/signed-out'))}>Log out</Button>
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
              <DialogDescription>This sample account is available for funding requests.</DialogDescription>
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
                {overlay.kind === 'deposit' ? 'Preparing your deposit request for review.' : 'Preparing your withdrawal request for review.'}
              </DialogDescription>
              <p className="mt-6 text-sm text-[#67758c]">Please wait a moment…</p>
            </>
          )}
          {overlay.type === 'deposit-success' && (
            <Success
              title="Deposit request received"
              body="Your account manager will review this request. Watch your email for the next update."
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
              title="Withdrawal request received"
              body="Your account manager will review this request. Watch your email for the next update."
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
              <DialogDescription>Your request will be reviewed by your account manager.</DialogDescription>
              <dl className="mt-6 grid gap-3 text-sm">
                <Row label="Method" value="Bank transfer" />
                <Row label="Currency" value="GBP" />
              </dl>
              <p className="mt-4 text-sm text-[#67758c]">Watch your email for your account manager’s response.</p>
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
  if (!data) return null
  const links = [
    ['Portfolio overview', '/'],
    ['Trading', '/investments/trading'],
    ['Bonds', '/investments/bonds'],
    ['Deposit accounts', '/investments/deposits'],
    ['Funding', '/funding'],
    ['Add funds', '/add-funds'],
    ['Withdraw funds', '/withdraw'],
    ['Account details', '/account'],
    ['Documents', '/documents'],
    ['Banking details', '/banking'],
    ['Change password', '/security'],
  ] as const
  return (
    <div className="fixed inset-0 z-50 overflow-auto bg-white p-6 lg:hidden">
      <div className="flex items-center justify-between">
        <Logo />
        <button type="button" className="text-sm text-[#2458dc]" onClick={close}>Close</button>
      </div>
      <div className="mt-8 flex items-center gap-3">
        <span className="flex size-11 items-center justify-center rounded-2xl bg-[#f5f7fb] text-sm">{data.account.initials}</span>
        <div>
          <p className="font-medium">{data.account.shortName}</p>
          <p className="text-xs text-[#67758c]">Personal account · {data.portfolio.cashAccount.mask}</p>
        </div>
      </div>
      <p className="mt-3 text-xs tracking-[0.7px] text-[#896b24]">GOLD ACCOUNT</p>
      <p className="mt-1 text-xs text-[#67758c]">{data.account.email}</p>
      <div className="mt-6 flex flex-col">
        {links.map(([label, to]) => (
          <button key={to} type="button" className="h-12 text-left text-sm" onClick={() => { close(); navigate(to) }}>{label}</button>
        ))}
        <button type="button" className="h-12 text-left text-sm" onClick={() => { close(); void logout().then(() => navigate('/signed-out')) }}>Logout</button>
      </div>
      <p className="mt-6 text-xs text-[#67758c]">Design concept · Sample account</p>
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
      <p className="mt-4 text-xs text-[#67758c]">Illustrative portfolio · GBP</p>
      <Button className="mt-5" variant="ghost" onClick={close}>Done</Button>
    </>
  )
}

function TransactionDetail() {
  const { data, overlay } = useWealth()
  const row = data?.transactions.find((item) => overlay.type === 'transaction' && item.reference === overlay.reference)
  if (!row) return null
  return (
    <>
      <DialogTitle>{row.title}</DialogTitle>
      <DialogDescription>{row.dateLabel}</DialogDescription>
      <p className={`mt-4 font-display text-[32px] leading-[45px] ${row.amount >= 0 ? 'text-[#16816b]' : ''}`}>{money(row.amount, true)}</p>
      <dl className="mt-4 grid gap-3 text-sm">
        <Row label="Status" value={row.status} />
        <Row label="Account" value={row.account === 'Cash account' ? 'Cash · •••• 1052' : row.account} />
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
      <DialogDescription>Portfolio value at each period end. Sample data.</DialogDescription>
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
  const options = kind === 'deposit'
    ? [1000, 5000, 10000]
    : [1000, 2500, cash]
  return (
    <>
      <DialogTitle>Choose an amount</DialogTitle>
      <DialogDescription>
        {kind === 'deposit' ? 'Select an amount to preview the deposit flow.' : `Available cash: ${money(cash)}. Select an amount to continue.`}
      </DialogDescription>
      <div className="mt-6 flex flex-col gap-3">
        {options.map((amount) => (
          <Button
            key={amount}
            variant="outline"
            onClick={() => {
              if (kind === 'deposit') wealth.setDepositAmount(amount)
              else wealth.setWithdrawAmount(amount)
              wealth.close()
            }}
          >
            {money(amount)}{kind === 'withdrawal' && amount === cash ? ' · Full balance' : ''}
          </Button>
        ))}
        {kind === 'withdrawal' && (
          <Button variant="outline" onClick={() => { wealth.setWithdrawAmount(10000); wealth.setOverlay({ type: 'insufficient' }) }}>
            £10,000.00 · Preview validation
          </Button>
        )}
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
  return (
    <>
      <p className="text-[11px] font-medium text-[#2458dc]">STEP 2 · REVIEW REQUEST</p>
      <DialogTitle className="mt-3">{kind === 'deposit' ? 'Review deposit' : 'Review withdrawal'}</DialogTitle>
      <DialogDescription>Check the details before confirming your request.</DialogDescription>
      <dl className="mt-6 grid gap-3 text-sm">
        <Row label="Amount" value={money(amount)} />
        <Row label="Account" value="Cash · •••• 1052" />
        <Row label={kind === 'deposit' ? 'Method' : 'Destination'} value={kind === 'deposit' ? 'Bank transfer' : `Linked bank · ${wealth.data?.banking.accountNumberMasked}`} />
        <Row label="Status after submission" value="Awaiting review" />
        <Row label="Cash after completion" value={money(after)} />
      </dl>
      <p className="mt-4 text-xs text-[#67758c]">This is a design preview. No money will be moved.</p>
      {wealth.actionError && <p className="mt-3 text-sm text-[#896b24]">{wealth.actionError}</p>}
      <Button className="mt-5 w-full" disabled={wealth.busy} onClick={() => void (kind === 'deposit' ? wealth.submitDeposit() : wealth.submitWithdrawal())}>
        Confirm request
      </Button>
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
      <p className="mt-4 text-xs text-[#67758c]">Prototype confirmation · No live account changes</p>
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
