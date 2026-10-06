import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { FigmaIcon } from '@/components/FigmaIcon'
import { Logo } from '@/components/Logo'
import { Shell } from '@/components/Shell'
import { Button } from '@/components/ui/button'
import { api } from '@/lib/api'
import { useWealth } from '@/wealth'

type SecurityPrefs = { twoStep: boolean; alerts: boolean }

function loadSecurity(): SecurityPrefs {
  try {
    const raw = localStorage.getItem('citi-security')
    return raw ? { ...{ twoStep: true, alerts: true }, ...JSON.parse(raw) as SecurityPrefs } : { twoStep: true, alerts: true }
  } catch {
    return { twoStep: true, alerts: true }
  }
}

export function SecurityPage() {
  const { data, setOverlay } = useWealth()
  const [prefs, setPrefs] = useState<SecurityPrefs>(loadSecurity)
  if (!data) return null
  const phone = data.account.mobilePhone ? `Mobile ending ${data.account.mobilePhone.slice(-4)}` : 'Not recorded'
  function save() {
    localStorage.setItem('citi-security', JSON.stringify(prefs))
    setOverlay({ type: 'saved', title: 'Security preferences saved', body: 'Your sign-in preferences are saved on this device.', reference: 'SEC-LOCAL' })
  }
  return (
    <Shell crumb="Security" title="Security" subtitle="Manage your password, verification and signed-in devices." actions={<Link to="/security/password" className="inline-flex h-11 items-center rounded-lg bg-[#2458dc] px-4 text-sm font-medium text-white">Change password</Link>}>
      <section className="rounded-xl border border-[#e3e8f0] bg-white p-6">
        <h2 className="font-display text-xl">Account protection</h2>
        <dl className="mt-4">
          <Row label="Password" value="Last updated on this account" />
          <Row label="Two-step verification" value={prefs.twoStep ? 'On this device' : 'Off on this device'} />
          <Row label="Verified email" value={data.account.email} />
          <Row label="Recovery contact" value={phone} />
        </dl>
      </section>
      <section className="mt-6 rounded-xl border border-[#e3e8f0] bg-white p-6">
        <h2 className="font-display text-xl">Sign-in protection</h2>
        <Preference title="Two-step verification" body="Saved on this device only. Sign-in still uses your email and password." on={prefs.twoStep} onToggle={() => setPrefs((current) => ({ ...current, twoStep: !current.twoStep }))} />
        <Preference title="Sign-in alerts" body="Email me when a new device signs in." on={prefs.alerts} onToggle={() => setPrefs((current) => ({ ...current, alerts: !current.alerts }))} />
        <button type="button" className="mt-2 inline-flex h-11 items-center rounded-lg bg-[#2458dc] px-4 text-sm font-medium text-white" onClick={save}>Save security preferences</button>
      </section>
      <section className="mt-6 overflow-x-auto rounded-xl border border-[#e3e8f0] bg-white p-6">
        <h2 className="font-display text-xl">Active sessions</h2>
        <div className="mt-4 min-w-[640px]">
          <div className="grid grid-cols-4 bg-[#f5f7fb] text-[11px] font-medium text-[#67758c]">
            {['DEVICE', 'LOCATION', 'LAST ACTIVE', 'STATUS'].map((label) => <span key={label} className="px-3 py-2">{label}</span>)}
          </div>
          <div className="grid grid-cols-4 items-center border-b border-[#e3e8f0] py-4 text-xs">
            <span className="px-3">This browser</span>
            <span className="px-3 text-[#67758c]">Current location</span>
            <span className="px-3">Now</span>
            <span className="px-3">Current session</span>
          </div>
        </div>
      </section>
      <section className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#e3e8f0] bg-white p-6">
        <div>
          <h2 className="text-base font-semibold">Account access</h2>
          <p className="mt-2 text-sm text-[#67758c]">Sign out from your other devices if you no longer use them.</p>
        </div>
        <button type="button" className="inline-flex h-11 items-center rounded-lg border border-[#e3e8f0] bg-white px-4 text-sm font-medium text-[#2458dc]" onClick={() => setOverlay({ type: 'sessions' })}>Sign out other devices</button>
      </section>
    </Shell>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-[#e3e8f0] py-3 text-sm last:border-0">
      <dt className="text-[#67758c]">{label}</dt>
      <dd className="text-right font-medium">{value}</dd>
    </div>
  )
}

function Preference({ title, body, on, onToggle }: { title: string; body: string; on: boolean; onToggle: () => void }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-[#e3e8f0] py-4">
      <div>
        <p className="text-sm font-medium">{title}</p>
        <p className="mt-1 text-sm text-[#67758c]">{body}</p>
      </div>
      <button type="button" aria-pressed={on} aria-label={title} onClick={onToggle}>
        <FigmaIcon name={on ? 'toggleOn' : 'toggleOff'} />
      </button>
    </div>
  )
}

function strengthOf(password: string) {
  const checks = {
    length: password.length >= 8,
    upper: /[A-Z]/.test(password),
    lower: /[a-z]/.test(password),
    symbol: /[0-9]|[^A-Za-z0-9]/.test(password),
  }
  const score = Object.values(checks).filter(Boolean).length
  const label = score === 0 ? 'Empty' : score <= 2 ? 'Weak' : score === 3 ? 'Fair' : 'Strong'
  return { checks, score, label }
}

export function PasswordPage() {
  const navigate = useNavigate()
  const { logout } = useWealth()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [show, setShow] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const strength = useMemo(() => strengthOf(password), [password])

  async function submit() {
    if (!strength.checks.length || !strength.checks.upper || !strength.checks.lower || !strength.checks.symbol) {
      setError('Your password should include 8+ characters, an uppercase letter, a lowercase letter, and a number or symbol.')
      return
    }
    if (password !== confirm) {
      setError('Enter the same password in both fields.')
      return
    }
    setBusy(true)
    setError('')
    try {
      await api.password(password, confirm)
      sessionStorage.setItem('citi-password-updated', '1')
      const signedOut = await logout()
      if (!signedOut) {
        sessionStorage.removeItem('citi-password-updated')
        setError('Your password was updated, but this browser is still signed in. Log out, then sign in with the new password.')
        return
      }
      setPassword('')
      setConfirm('')
      navigate('/password-updated')
    } catch (cause) {
      sessionStorage.removeItem('citi-password-updated')
      setError(cause instanceof Error ? cause.message : 'Unable to update the password.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#f5f7fb] lg:grid lg:grid-cols-[minmax(280px,584px)_1fr]">
      <aside className="flex flex-col bg-[#101b3e] px-8 py-10 text-white lg:px-16 lg:py-16">
        <Logo tone="white" />
        <p className="mt-8 text-xs tracking-[0.7px] text-[#fbf4de]">GOLD ACCOUNT</p>
        <span className="mt-16 inline-flex h-6 w-fit items-center rounded-lg bg-[#2458dc] px-2 text-[11px] font-medium">ACCOUNT SECURITY</span>
        <h1 className="mt-6 font-display text-[32px] leading-[45px]">A strong foundation for your account.</h1>
        <p className="mt-4 max-w-md text-sm text-[#a6bef7]">Set a password that is unique to you. Keep control of how you access your account.</p>
        <div className="mt-8 h-px bg-white/20" />
        <ul className="mt-6 space-y-5 text-sm">
          <li><p className="font-medium">Make it unique</p><p className="text-xs text-[#a6bef7]">Use a password you don’t use elsewhere.</p></li>
          <li><p className="font-medium">Add another layer</p><p className="text-xs text-[#a6bef7]">Review additional security options in your account.</p></li>
          <li><p className="font-medium">Keep it private</p><p className="text-xs text-[#a6bef7]">Never share your password with anyone.</p></li>
        </ul>
        <p className="mt-auto pt-10 text-xs text-[#a6bef7]">Your password is stored as a hash.</p>
      </aside>
      <main className="flex items-center justify-center bg-white px-6 py-12">
        <form className="w-full max-w-[488px]" onSubmit={(event) => { event.preventDefault(); void submit() }}>
          <span className="inline-flex h-6 items-center rounded-lg bg-[#edf3ff] px-2 text-[11px] font-medium text-[#2458dc]">STEP 1 OF 1</span>
          <h2 className="mt-4 font-display text-[32px] leading-[45px]">Change your password</h2>
          <p className="mt-2 text-sm text-[#67758c]">Choose a new password for this account. It replaces the one you signed in with.</p>
          <PasswordField label="Password" value={password} shown={show} onToggle={() => setShow((value) => !value)} onChange={setPassword} />
          <div className="mt-4">
            <div className="grid grid-cols-4 gap-2">
              {[0, 1, 2, 3].map((index) => (
                <span key={index} className={`h-1 rounded-full ${index < strength.score ? 'bg-[#16816b]' : 'bg-[#e3e8f0]'}`} />
              ))}
            </div>
            <div className="mt-2 flex justify-between text-xs text-[#67758c]">
              <span>Password strength</span>
              <span className={strength.label === 'Strong' ? 'text-[#16816b]' : ''}>{strength.label}</span>
            </div>
          </div>
          <div className="mt-4 text-sm">
            <p className="font-medium">Your password should include:</p>
            <ul className="mt-2 space-y-1 text-xs text-[#67758c]">
              <li>{strength.checks.length ? '✓' : '○'} 8+ characters</li>
              <li>{strength.checks.upper ? '✓' : '○'} Uppercase letter</li>
              <li>{strength.checks.lower ? '✓' : '○'} Lowercase letter</li>
              <li>{strength.checks.symbol ? '✓' : '○'} Number or symbol</li>
            </ul>
          </div>
          <PasswordField label="Confirm new password" value={confirm} shown={show} onToggle={() => setShow((value) => !value)} onChange={setConfirm} />
          {error && <p className="mt-3 text-sm text-[#896b24]">{error}</p>}
          <Button className="mt-6 w-full" disabled={busy}>{busy ? 'Saving…' : 'Set new password'}</Button>
          <Button type="button" variant="ghost" className="mt-2 w-full" onClick={() => navigate('/account')}>Back to account</Button>
        </form>
      </main>
    </div>
  )
}

function PasswordField({
  label,
  value,
  shown,
  onChange,
  onToggle,
}: {
  label: string
  value: string
  shown: boolean
  onChange: (value: string) => void
  onToggle: () => void
}) {
  const id = label.toLowerCase().replace(/[^a-z]+/g, '-')
  return (
    <div className="mt-6 flex flex-col gap-2 text-sm font-medium">
      <label htmlFor={id}>{label}</label>
      <span className="flex h-12 items-center gap-2 rounded-lg border border-[#e3e8f0] px-3 font-normal">
        <input id={id} className="w-full outline-none" type={shown ? 'text' : 'password'} value={value} onChange={(event) => onChange(event.target.value)} autoComplete="new-password" />
        <button type="button" className="text-xs text-[#2458dc]" onClick={onToggle}>{shown ? 'Hide' : 'Show'}</button>
      </span>
    </div>
  )
}
