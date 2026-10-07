import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Shell } from '@/components/Shell'
import { Button } from '@/components/ui/button'
import { Field, Input } from '@/components/ui/input'
import { SummaryStrip } from '@/pages/OverviewPage'
import { api, ApiError } from '@/lib/api'
import { accountActionMessage, profileLimits } from '@/lib/portal'
import { useWealth } from '@/wealth-context'

const tabs = [
  { to: '/account', label: 'Account details' },
  { to: '/security/password', label: 'Change password' },
  { to: '/documents', label: 'Documents' },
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
        <form className="rounded-xl border border-[#e3e8f0] bg-white p-5 sm:p-8" onSubmit={(event) => { event.preventDefault(); void saveProfile() }}>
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
          <div className="mt-4 rounded-xl border border-[#e3e8f0] bg-[#f5f7fb] p-4">
            <p className="text-sm font-medium">Login email</p>
            <p className="mt-1 text-sm">{data.account.email}</p>
            <p className="mt-2 text-xs text-[#67758c]">Saving personal information does not change this address.</p>
          </div>
          <EmailChange current={data.account.email} pending={data.account.pendingEmail} />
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
            <dl className="mt-5 grid gap-4 text-sm">
              <Info label="Account type" value={data.account.accountType} />
              <Info label="Account number" value={data.account.accountId} />
              <Info label="Base currency" value={data.account.baseCurrency} />
              <Info label="Account status" value={data.account.status} />
            </dl>
          </section>
          <section className="rounded-xl bg-[#101b3e] p-6 text-white">
            <h2 className="font-display text-xl">Your security, in your control</h2>
            <p className="mt-2 text-sm leading-5 text-[#a6bef7]">Review your password and account access settings.</p>
            <button type="button" className="mt-4 inline-flex h-11 items-center text-sm font-medium text-white" onClick={() => navigate('/security')}>Manage security</button>
          </section>
        </aside>
      </div>
    </Shell>
  )
}

export function DocumentsPage() {
  const { data, openDocument, actionError, busy } = useWealth()
  const [pdfError, setPdfError] = useState('')
  const [pdfBusy, setPdfBusy] = useState('')
  const [pdfDone, setPdfDone] = useState('')
  if (!data) return null
  async function download(slug: string, title: string) {
    setPdfBusy(slug)
    setPdfError('')
    setPdfDone('')
    try {
      await api.downloadPdf(`/documents/${encodeURIComponent(slug)}/pdf`, `${slug}.pdf`)
      setPdfDone(`${title} downloaded.`)
    } catch (cause) {
      setPdfError(cause instanceof Error ? cause.message : 'Unable to download this PDF.')
    } finally {
      setPdfBusy('')
    }
  }
  return (
    <Shell crumb="Documents" title="Documents" subtitle="Manage the documents associated with your account.">
      <SummaryStrip summary={data.account.summary} />
      <AccountTabs current="/documents" />
      <section className="mt-6 rounded-xl border border-[#e3e8f0] bg-white p-5 sm:p-8">
        <h2 className="font-display text-xl">Your documents</h2>
        <p className="text-sm text-[#67758c]">Statements and account documents in one place</p>
        <div className="mt-4 flex items-center justify-between">
          <p className="text-xs tracking-wide text-[#67758c]">Account documents</p>
          <span className="rounded-lg bg-[#f5f7fb] px-2 py-1 text-[11px] font-medium text-[#67758c]">On your account</span>
        </div>
        <div className="mt-3 divide-y divide-[#e3e8f0]">
          {data.documents.length === 0 && <p className="py-6 text-sm">No data to display</p>}
          {data.documents.map((item) => (
            <div key={item.slug} className="flex w-full flex-col gap-3 py-4 text-left sm:flex-row sm:items-center sm:justify-between sm:gap-4">
              <span>
                <span className="block text-sm font-medium">{item.title}</span>
                <span className="text-xs text-[#67758c]">{item.subtitle}</span>
              </span>
              <span className="flex flex-wrap items-center gap-3">
                <span className="rounded-lg bg-[#edf3ff] px-2 py-1 text-[11px] text-[#2458dc]">{item.category}</span>
                <button type="button" className="text-sm font-medium text-[#2458dc] disabled:opacity-50" disabled={pdfBusy === item.slug} onClick={() => void download(item.slug, item.title)}>{pdfBusy === item.slug ? 'Preparing…' : 'Download PDF'}</button>
                <button type="button" className="text-sm font-medium text-[#2458dc] disabled:opacity-60" disabled={busy} onClick={() => void openDocument(item.slug)}>View document</button>
              </span>
            </div>
          ))}
        </div>
        {busy && <p className="mt-3 text-sm text-[#67758c]">Opening document…</p>}
        {pdfDone && <p className="mt-3 text-sm text-[#16816b]" role="status">{pdfDone}</p>}
        {(pdfError || actionError) && <p className="mt-3 text-sm text-[#896b24]" role="alert">{pdfError || actionError}</p>}
        <p className="mt-4 text-xs text-[#67758c]">Documents are prepared from your account records.</p>
      </section>
    </Shell>
  )
}

function EmailChange({ current, pending }: { current: string; pending?: string }) {
  const { reload } = useWealth()
  const [next, setNext] = useState('')
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function submit() {
    const email = next.trim()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('Enter a valid email address.')
      setNotice('')
      return
    }
    if (email.toLowerCase() === current.toLowerCase()) {
      setError('That is already the login email. It stays in place until you confirm a different address.')
      setNotice('')
      return
    }
    setBusy(true)
    setError('')
    setNotice('')
    try {
      const result = await api.updateAccount({ email })
      setNext('')
      const pendingEmail = result.account.pendingEmail || email
      setNotice(result.emailStatus === 'verification-sent'
        ? `${result.reference} Confirm ${pendingEmail} from the email we send. You keep signing in with ${result.account.email || current} until that link is confirmed.`
        : result.reference)
      await reload()
    } catch (cause) {
      const code = cause instanceof ApiError ? cause.code : undefined
      const message = cause instanceof Error ? cause.message : undefined
      setError(accountActionMessage(code, message, 'Unable to start email verification.'))
    } finally {
      setBusy(false)
    }
  }
  return (
    <form className="mt-4 rounded-xl border border-[#e3e8f0] p-4" onSubmit={(event) => { event.preventDefault(); void submit() }}>
      <Field label="New email address">
        <Input type="email" value={next} maxLength={profileLimits.email} autoComplete="email" onChange={(event) => setNext(event.target.value)} />
      </Field>
      <p className="mt-2 text-xs text-[#67758c]">Submit the new address, then confirm it from the email. Your current login email stays until that link is confirmed.</p>
      {pending && <p className="mt-3 text-sm text-[#896b24]" role="status">Pending verification for {pending}. You still sign in with {current}.</p>}
      {notice && <p className="mt-3 text-sm text-[#16816b]" role="status">{notice}</p>}
      {error && <p className="mt-3 text-sm text-[#896b24]" role="alert">{error}</p>}
      <Button className="mt-4" type="submit" disabled={busy}>{busy ? 'Sending…' : 'Send verification email'}</Button>
    </form>
  )
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-[#67758c]">{label}</dt>
      <dd className="mt-1 font-medium text-[#101b3e]">{value}</dd>
    </div>
  )
}
