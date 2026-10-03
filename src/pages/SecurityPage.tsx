import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Logo } from '@/components/Logo'
import { Button } from '@/components/ui/button'
import { api } from '@/lib/api'
import { useWealth } from '@/wealth'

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

export function SecurityPage() {
  const navigate = useNavigate()
  const { setOverlay } = useWealth()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [show, setShow] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const strength = useMemo(() => strengthOf(password), [password])

  async function submit() {
    setBusy(true)
    setError('')
    try {
      const result = await api.password(password, confirm)
      setPassword('')
      setConfirm('')
      setOverlay({
        type: 'saved',
        title: 'Password updated',
        body: 'Your security preferences have been updated in this prototype.',
        reference: result.reference,
      })
    } catch (cause) {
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
        <p className="mt-auto pt-10 text-xs text-[#a6bef7]">Design concept · No credentials are collected</p>
      </aside>
      <main className="flex items-center justify-center bg-white px-6 py-12">
        <form className="w-full max-w-[488px]" onSubmit={(event) => { event.preventDefault(); void submit() }}>
          <span className="inline-flex h-6 items-center rounded-lg bg-[#edf3ff] px-2 text-[11px] font-medium text-[#2458dc]">STEP 1 OF 1</span>
          <h2 className="mt-4 font-display text-[32px] leading-[45px]">Set your password</h2>
          <p className="mt-2 text-sm text-[#67758c]">Create a new password for your online banking account.</p>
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
          <Button className="mt-6 w-full" disabled={busy}>Set new password</Button>
          <Button type="button" variant="ghost" className="mt-2 w-full" onClick={() => navigate('/account')}>Back to account</Button>
          <Button type="button" variant="ghost" className="w-full" onClick={() => navigate('/')}>Skip setting new password</Button>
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

export function SignedOutPage() {
  const navigate = useNavigate()
  const { resume, error } = useWealth()
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#f5f7fb] px-6">
      <div className="w-full max-w-[520px] rounded-xl bg-white p-8">
        <Logo />
        <h1 className="mt-8 font-display text-[32px] leading-[45px]">You’re logged out</h1>
        <p className="mt-3 text-sm text-[#67758c]">Your session has ended in this prototype.</p>
        {error && <p className="mt-3 text-sm text-[#896b24]">{error}</p>}
        <Button className="mt-6 w-full" onClick={() => void resume().then(() => navigate('/'))}>Return to dashboard preview</Button>
      </div>
    </div>
  )
}
