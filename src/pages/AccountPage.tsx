import { Link, useNavigate } from 'react-router-dom'
import { Shell } from '@/components/Shell'
import { Button } from '@/components/ui/button'
import { Field, Input } from '@/components/ui/input'
import { SummaryStrip } from '@/pages/OverviewPage'
import { bankingLimits, profileLimits } from '@/lib/portal'
import { useWealth } from '@/wealth'

const tabs = [
  { to: '/account', label: 'Account details' },
  { to: '/security/password', label: 'Change password' },
  { to: '/documents', label: 'Documents' },
  { to: '/banking', label: 'Banking details' },
]

export function AccountTabs({ current }: { current: string }) {
  return (
    <div className="mt-8 flex flex-wrap gap-2">
      {tabs.map((tab) => (
        <Link key={tab.to} to={tab.to} className={`rounded-lg px-4 py-2 text-sm ${current === tab.to ? 'bg-[#edf3ff] text-[#2458dc]' : 'text-[#67758c]'}`}>
          {tab.label}
        </Link>
      ))}
    </div>
  )
}

export function AccountPage() {
  const { data, draft, setDraft, setOverlay, saveProfile, busy, actionError } = useWealth()
  const navigate = useNavigate()
  if (!data || !draft) return null
  const set = (key: keyof typeof draft, value: string) => setDraft({ ...draft, [key]: value })
  return (
    <Shell crumb="Account details" title="Account details" subtitle="Keep your personal information and preferences up to date.">
      <SummaryStrip summary={data.account.summary} />
      <AccountTabs current="/account" />
      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.7fr)_340px]">
        <form className="rounded-xl border border-[#e3e8f0] bg-white p-8" onSubmit={(event) => { event.preventDefault(); void saveProfile() }}>
          <h2 className="font-display text-xl">Account information</h2>
          <p className="mt-1 text-sm text-[#67758c]">Manage your personal and contact details.</p>
          <div className="mt-6 grid gap-4 sm:grid-cols-[140px_1fr_1fr]">
            <Field label="Title">
              <button type="button" className="flex h-12 items-center justify-between rounded-lg border border-[#e3e8f0] px-3 text-left text-sm font-normal" onClick={() => setOverlay({ type: 'title' })}>
                {draft.title || 'Select title'}
              </button>
            </Field>
            <Field label="First name"><Input value={draft.firstName} maxLength={profileLimits.firstName} onChange={(event) => set('firstName', event.target.value)} /></Field>
            <Field label="Last name"><Input value={draft.lastName} maxLength={profileLimits.lastName} onChange={(event) => set('lastName', event.target.value)} /></Field>
          </div>
          <Field label="Email address" className="mt-4"><Input type="email" value={draft.email} maxLength={profileLimits.email} onChange={(event) => set('email', event.target.value)} /></Field>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Field label="Home phone">
              <div className="flex h-12 items-center rounded-lg border border-[#e3e8f0] px-3">
                <span className="mr-2 text-sm font-normal text-[#67758c]">{draft.countryCode}</span>
                <input className="w-full text-sm font-normal outline-none" value={draft.homePhone} maxLength={profileLimits.homePhone} onChange={(event) => set('homePhone', event.target.value)} />
              </div>
            </Field>
            <Field label="Mobile phone">
              <div className="flex h-12 items-center rounded-lg border border-[#e3e8f0] px-3">
                <span className="mr-2 text-sm font-normal text-[#67758c]">{draft.countryCode}</span>
                <input className="w-full text-sm font-normal outline-none" value={draft.mobilePhone} maxLength={profileLimits.mobilePhone} onChange={(event) => set('mobilePhone', event.target.value)} />
              </div>
            </Field>
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Field label="Address / house number"><Input value={draft.houseNumber} maxLength={profileLimits.houseNumber} onChange={(event) => set('houseNumber', event.target.value)} /></Field>
            <Field label="Street"><Input value={draft.street} maxLength={profileLimits.street} onChange={(event) => set('street', event.target.value)} /></Field>
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Field label="Town"><Input value={draft.town} maxLength={profileLimits.town} onChange={(event) => set('town', event.target.value)} /></Field>
            <Field label="Postcode"><Input value={draft.postcode} maxLength={profileLimits.postcode} onChange={(event) => set('postcode', event.target.value)} /></Field>
          </div>
          <Field label="Date of birth" className="mt-4">
            <Input type="date" value={draft.dateOfBirth || ''} onChange={(event) => set('dateOfBirth', event.target.value)} />
          </Field>
          <Field label="Country" className="mt-4">
            <button type="button" className="flex h-12 items-center justify-between rounded-lg border border-[#e3e8f0] px-3 text-left text-sm font-normal" onClick={() => setOverlay({ type: 'country' })}>
              {draft.country || 'Select country'}
            </button>
          </Field>
          {actionError && <p className="mt-4 text-sm text-[#896b24]" role="alert">{actionError}</p>}
          <div className="mt-6 flex gap-3">
            <Button type="submit" disabled={busy}>Save changes</Button>
            <Button type="button" variant="ghost" onClick={() => setDraft(data.account)}>Cancel</Button>
          </div>
          <p className="mt-4 text-xs text-[#67758c]">These details are saved to your account.</p>
        </form>
        <aside className="space-y-4">
          <section className="rounded-xl border border-[#e3e8f0] bg-white p-6">
            <h2 className="font-display text-xl">Your account</h2>
            <dl className="mt-4 grid gap-3 text-sm">
              <Info label="Account type" value={data.account.accountType} />
              <Info label="Account number" value={data.account.accountId} />
              <Info label="Base currency" value={data.account.baseCurrency} />
              <Info label="Account status" value={data.account.status} />
            </dl>
          </section>
          <section className="rounded-xl border border-[#e3e8f0] bg-white p-6">
            <h2 className="font-display text-xl">Your security, in your control</h2>
            <p className="mt-2 text-sm text-[#67758c]">Review your password and account access settings.</p>
            <Button className="mt-4" variant="outline" onClick={() => navigate('/security')}>Manage security</Button>
          </section>
        </aside>
      </div>
    </Shell>
  )
}

export function DocumentsPage() {
  const { data, openDocument, actionError, busy } = useWealth()
  if (!data) return null
  return (
    <Shell crumb="Documents" title="Documents" subtitle="Manage the documents associated with your account.">
      <SummaryStrip summary={data.account.summary} />
      <AccountTabs current="/documents" />
      <section className="mt-6 rounded-xl border border-[#e3e8f0] bg-white p-8">
        <h2 className="font-display text-xl">Your documents</h2>
        <p className="text-sm text-[#67758c]">Statements and account documents in one place</p>
        <div className="mt-4 flex items-center justify-between">
          <p className="text-xs tracking-wide text-[#67758c]">Account documents</p>
          <span className="rounded-lg bg-[#f5f7fb] px-2 py-1 text-[11px] font-medium text-[#67758c]">On your account</span>
        </div>
        <div className="mt-3 divide-y divide-[#e3e8f0]">
          {data.documents.length === 0 && <p className="py-6 text-sm">No data to display</p>}
          {data.documents.map((item) => (
            <button key={item.slug} type="button" className="flex w-full items-center justify-between gap-4 py-4 text-left disabled:opacity-60" disabled={busy} onClick={() => void openDocument(item.slug)}>
              <span>
                <span className="block text-sm font-medium">{item.title}</span>
                <span className="text-xs text-[#67758c]">{item.subtitle}</span>
              </span>
              <span className="flex items-center gap-3">
                <span className="rounded-lg bg-[#edf3ff] px-2 py-1 text-[11px] text-[#2458dc]">{item.category}</span>
                <span className="text-sm font-medium text-[#2458dc]">View document</span>
              </span>
            </button>
          ))}
        </div>
        {busy && <p className="mt-3 text-sm text-[#67758c]">Opening document…</p>}
        {actionError && <p className="mt-3 text-sm text-[#896b24]" role="alert">{actionError}</p>}
        <p className="mt-4 text-xs text-[#67758c]">Documents are prepared from your account records.</p>
      </section>
    </Shell>
  )
}

export function BankingPage() {
  const navigate = useNavigate()
  const { data, bankDraft, setBankDraft, setOverlay, saveBanking, busy, actionError } = useWealth()
  if (!data || !bankDraft) return null
  const set = (key: keyof typeof bankDraft, value: string) => setBankDraft({ ...bankDraft, [key]: value })
  return (
    <Shell crumb="Banking details" title="Banking details" subtitle="Manage the bank account used for your transfers.">
      <SummaryStrip summary={data.account.summary} />
      <AccountTabs current="/banking" />
      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.7fr)_340px]">
        <form className="rounded-xl border border-[#e3e8f0] bg-white p-8" onSubmit={(event) => { event.preventDefault(); void saveBanking() }}>
          <h2 className="font-display text-xl">Banking details</h2>
          <p className="text-sm text-[#67758c]">Linked account used for transfers</p>
          <Field label="Bank name" className="mt-6"><Input value={bankDraft.bankName} maxLength={bankingLimits.bankName} onChange={(event) => set('bankName', event.target.value)} /></Field>
          <Field label="Account holder" className="mt-4"><Input value={bankDraft.accountHolder} maxLength={bankingLimits.accountHolder} onChange={(event) => set('accountHolder', event.target.value)} /></Field>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Field label="Account number"><Input value={bankDraft.accountNumberMasked} maxLength={bankingLimits.accountNumberMasked} onChange={(event) => set('accountNumberMasked', event.target.value)} /></Field>
            <Field label="Sort code"><Input value={bankDraft.sortCodeMasked} maxLength={bankingLimits.sortCodeMasked} onChange={(event) => set('sortCodeMasked', event.target.value)} /></Field>
          </div>
          <Field label="Account currency" className="mt-4">
            <button type="button" className="flex h-12 items-center justify-between rounded-lg border border-[#e3e8f0] px-3 text-left text-sm font-normal" onClick={() => setOverlay({ type: 'currency' })}>
              {bankDraft.currency}
            </button>
          </Field>
          {actionError && <p className="mt-4 text-sm text-[#896b24]" role="alert">{actionError}</p>}
          <div className="mt-6 flex gap-3">
            <Button type="submit" disabled={busy}>Save banking details</Button>
            <Button type="button" variant="ghost" onClick={() => setBankDraft(data.banking)}>Cancel</Button>
          </div>
        </form>
        <aside className="h-fit rounded-xl border border-[#e3e8f0] bg-white p-6">
          <h2 className="font-display text-xl">Your linked account</h2>
          <p className="mt-2 text-sm text-[#67758c]">Review these details before requesting a withdrawal.</p>
          <Button className="mt-4" variant="outline" onClick={() => navigate('/withdraw')}>Withdraw funds</Button>
        </aside>
      </div>
    </Shell>
  )
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <dt className="text-[#67758c]">{label}</dt>
      <dd>{value}</dd>
    </div>
  )
}
