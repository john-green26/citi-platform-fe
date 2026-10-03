import { useMemo, useState, type ReactNode } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Logo } from '@/components/Logo'
import { Button } from '@/components/ui/button'
import { ApiError, api } from '@/lib/api'
import { useWealth } from '@/wealth'

export function LoginPage() {
  const { auth, reload, error } = useWealth()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)

  if (auth === 'loading') return <StatusScreen label="Checking your session…" />
  if (auth === 'ready') return <Navigate to="/" replace />

  async function submit() {
    setBusy(true)
    setFormError('')
    try {
      await api.login(email.trim(), password)
      await reload()
      const from = (location.state as { from?: string } | null)?.from
      navigate(from && from !== '/login' && from !== '/register' ? from : '/')
    } catch (cause) {
      setFormError(cause instanceof ApiError ? cause.message : 'Unable to sign in.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthLayout
      eyebrow="WELCOME BACK"
      title="Sign in to your account."
      body="Your portfolio, cash, and activity are available only after you sign in."
      points={[
        ['Your own records', 'Balances belong to the account you open. Nothing is shared.'],
        ['Protected sign-in', 'Your password is checked against a stored hash.'],
        ['Pick up where you left off', 'Deposits and withdrawals stay on your account.'],
      ]}
    >
      <form className="w-full max-w-[488px]" onSubmit={(event) => { event.preventDefault(); void submit() }}>
        <span className="inline-flex h-6 items-center rounded-lg bg-[#edf3ff] px-2 text-[11px] font-medium text-[#2458dc]">SIGN IN</span>
        <h2 className="mt-4 font-display text-[32px] leading-[45px]">Welcome back</h2>
        <p className="mt-2 text-sm text-[#67758c]">Use the email and password for your Citi Prime Brokerage account.</p>
        <label className="mt-6 flex flex-col gap-2 text-sm font-medium">
          Email
          <input className="h-12 rounded-lg border border-[#e3e8f0] px-3 font-normal outline-none focus:border-[#2458dc]" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
        </label>
        <SecretField label="Password" value={password} shown={show} autoComplete="current-password" onToggle={() => setShow((value) => !value)} onChange={setPassword} />
        {(formError || error) && <p className="mt-3 text-sm text-[#896b24]">{formError || error}</p>}
        <Button className="mt-6 w-full" disabled={busy}>Sign in</Button>
        <p className="mt-4 text-sm text-[#67758c]">
          New to Citi Prime Brokerage? <Link className="font-medium text-[#2458dc]" to="/register">Create an account</Link>
        </p>
      </form>
    </AuthLayout>
  )
}

export function RegisterPage() {
  const { auth, reload } = useWealth()
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [show, setShow] = useState(false)
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)
  const strength = useMemo(() => strengthOf(password), [password])

  if (auth === 'loading') return <StatusScreen label="Checking your session…" />
  if (auth === 'ready') return <Navigate to="/" replace />

  async function submit() {
    if (password !== confirm) {
      setFormError('Enter the same password in both fields.')
      return
    }
    setBusy(true)
    setFormError('')
    try {
      await api.register(name.trim(), email.trim(), password)
      await reload()
      navigate('/')
    } catch (cause) {
      setFormError(cause instanceof ApiError ? cause.message : 'Unable to create the account.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthLayout
      eyebrow="OPEN AN ACCOUNT"
      title="Start with a clear balance."
      body="A new account opens with no cash and no holdings. You add funds when you are ready."
      points={[
        ['Your name and email', 'We use them to recognise this account.'],
        ['A password only you know', 'It is stored as a hash, never as the password itself.'],
        ['An empty portfolio', 'You start with no cash and no holdings.'],
      ]}
    >
      <form className="w-full max-w-[488px]" onSubmit={(event) => { event.preventDefault(); void submit() }}>
        <span className="inline-flex h-6 items-center rounded-lg bg-[#edf3ff] px-2 text-[11px] font-medium text-[#2458dc]">CREATE ACCOUNT</span>
        <h2 className="mt-4 font-display text-[32px] leading-[45px]">Register</h2>
        <p className="mt-2 text-sm text-[#67758c]">Open a personal account in your own name.</p>
        <label className="mt-6 flex flex-col gap-2 text-sm font-medium">
          Full name
          <input className="h-12 rounded-lg border border-[#e3e8f0] px-3 font-normal outline-none focus:border-[#2458dc]" autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} required />
        </label>
        <label className="mt-4 flex flex-col gap-2 text-sm font-medium">
          Email
          <input className="h-12 rounded-lg border border-[#e3e8f0] px-3 font-normal outline-none focus:border-[#2458dc]" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
        </label>
        <SecretField label="Password" value={password} shown={show} autoComplete="new-password" onToggle={() => setShow((value) => !value)} onChange={setPassword} />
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
        <SecretField label="Confirm password" value={confirm} shown={show} autoComplete="new-password" onToggle={() => setShow((value) => !value)} onChange={setConfirm} />
        {formError && <p className="mt-3 text-sm text-[#896b24]">{formError}</p>}
        <Button className="mt-6 w-full" disabled={busy}>Create account</Button>
        <p className="mt-4 text-sm text-[#67758c]">
          Already registered? <Link className="font-medium text-[#2458dc]" to="/login">Sign in</Link>
        </p>
      </form>
    </AuthLayout>
  )
}

function AuthLayout({
  eyebrow,
  title,
  body,
  points,
  children,
}: {
  eyebrow: string
  title: string
  body: string
  points: [string, string][]
  children: ReactNode
}) {
  return (
    <div className="min-h-screen bg-[#f5f7fb] lg:grid lg:grid-cols-[minmax(280px,584px)_1fr]">
      <aside className="flex flex-col bg-[#101b3e] px-8 py-10 text-white lg:px-16 lg:py-16">
        <Logo tone="white" />
        <p className="mt-8 text-xs tracking-[0.7px] text-[#fbf4de]">GOLD ACCOUNT</p>
        <span className="mt-16 inline-flex h-6 w-fit items-center rounded-lg bg-[#2458dc] px-2 text-[11px] font-medium">{eyebrow}</span>
        <h1 className="mt-6 font-display text-[32px] leading-[45px]">{title}</h1>
        <p className="mt-4 max-w-md text-sm text-[#a6bef7]">{body}</p>
        <div className="mt-8 h-px bg-white/20" />
        <ul className="mt-6 space-y-5 text-sm">
          {points.map(([heading, copy]) => (
            <li key={heading}>
              <p className="font-medium">{heading}</p>
              <p className="text-xs text-[#a6bef7]">{copy}</p>
            </li>
          ))}
        </ul>
      </aside>
      <main className="flex items-center justify-center bg-white px-6 py-12">{children}</main>
    </div>
  )
}

function SecretField({
  label,
  value,
  shown,
  autoComplete,
  onChange,
  onToggle,
}: {
  label: string
  value: string
  shown: boolean
  autoComplete: string
  onChange: (value: string) => void
  onToggle: () => void
}) {
  const id = label.toLowerCase().replace(/[^a-z]+/g, '-')
  return (
    <div className="mt-4 flex flex-col gap-2 text-sm font-medium">
      <label htmlFor={id}>{label}</label>
      <span className="flex h-12 items-center gap-2 rounded-lg border border-[#e3e8f0] px-3 font-normal">
        <input id={id} className="w-full outline-none" type={shown ? 'text' : 'password'} value={value} autoComplete={autoComplete} onChange={(event) => onChange(event.target.value)} required />
        <button type="button" className="text-xs text-[#2458dc]" onClick={onToggle}>{shown ? 'Hide' : 'Show'}</button>
      </span>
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

function StatusScreen({ label }: { label: string }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#f5f7fb] px-6">
      <p className="text-sm text-[#67758c]">{label}</p>
    </div>
  )
}
