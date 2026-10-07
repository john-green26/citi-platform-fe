import { useEffect, useState, type ReactNode } from 'react'
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { FigmaIcon, type FigmaIconName } from '@/components/FigmaIcon'
import { Logo } from '@/components/Logo'
import { ApiError, api } from '@/lib/api'
import { INACTIVE_ACCOUNT, isTotpCode, passwordIssue, RATE_LIMIT, resetTokenFromSearch, returnPath, SIGN_IN_LIMIT, signInFailure } from '@/lib/portal'
import { useWealth } from '@/wealth-context'

export function LoginPage({ workspace = 'client' }: { workspace?: 'client' | 'manager' }) {
  const { auth, data, reload, error } = useWealth()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [formError, setFormError] = useState('')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const inactive = sessionStorage.getItem('citi-inactive-message') || ''

  if (auth === 'loading') return <StatusScreen label="Checking your session…" />
  if (auth === 'ready') return <Navigate to={data?.session.role === 'ADMIN' ? '/admin' : '/'} replace />

  async function submit() {
    setBusy(true)
    setFormError('')
    try {
      const session = await api.login(email.trim(), password)
      const from = (location.state as { from?: string } | null)?.from
      if (!session.signedIn && session.mfaRequired) {
        sessionStorage.setItem('citi-mfa-challenge', session.challenge)
        navigate(workspace === 'manager' ? '/admin/verify-identity' : '/verify-identity', { state: { from } })
        return
      }
      if (!session.signedIn) {
        setFormError('Enter the 6-digit code from your authenticator app.')
        return
      }
      sessionStorage.removeItem('citi-inactive-message')
      sessionStorage.removeItem('citi-mfa-challenge')
      sessionStorage.setItem('citi-had-session', '1')
      sessionStorage.setItem('citi-workspace', session.role === 'ADMIN' ? 'admin' : 'client')
      await reload()
      navigate(returnPath(session.role, from))
    } catch (cause) {
      setFormError(cause instanceof ApiError ? cause.message : 'Unable to sign in.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex min-h-svh min-w-0 flex-col bg-white px-6 py-6 lg:px-8 lg:py-8">
      <header className="flex h-[45px] shrink-0 items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Logo tone="blue" />
          <div className="hidden w-[230px] lg:block">
            <p className="text-sm leading-5 font-medium text-[#101b3e]">Citi Prime Brokerage</p>
            <p className="text-xs leading-[17px] text-[#67758c]">{workspace === 'manager' ? 'Manager workspace' : 'Client portal'}</p>
          </div>
        </div>
        <Link to={workspace === 'manager' ? '/admin/sign-in-help' : '/sign-in-help'} className="flex h-11 items-center text-sm font-medium text-[#2458dc]">Need help?</Link>
      </header>
      <div className="mt-6 flex min-h-0 min-w-0 flex-1 items-stretch gap-6 lg:gap-10">
        <aside className="hidden min-h-full w-full max-w-[552px] shrink flex-col gap-8 rounded-2xl bg-[#101b3e] p-10 lg:flex">
          <p className="text-[11px] leading-[15px] font-medium text-[#a6bef7]">CITI PRIME BROKERAGE</p>
          <h1 className="font-display text-[32px] leading-[45px] font-semibold text-white">
            {workspace === 'manager' ? <>Operations.<br />Under control.</> : <>Your portfolio.<br />One clear view.</>}
          </h1>
          <p className="max-w-[440px] text-sm leading-5 text-[#a6bef7]">{workspace === 'manager' ? 'A focused workspace for client oversight, investment operations and reviews.' : 'A considered space to manage your accounts and stay close to your investments.'}</p>
          <div className="flex w-full flex-col gap-6">
            {workspace === 'manager' ? (
              <>
                <Capability icon="chart" title="Know your clients" body="KYC, documents and account information." />
                <Capability icon="bank" title="Review with clarity" body="Allocations, transfers and approval history." />
                <Capability icon="file" title="Keep the team aligned" body="Permissions, reports and operational alerts." />
              </>
            ) : (
              <>
                <Capability icon="chart" title="See the bigger picture" body="Portfolio performance, growth and account activity." />
                <Capability icon="bank" title="Move with confidence" body="Manage funding, bank details and withdrawals." />
                <Capability icon="file" title="Keep everything together" body="Account documents and details, in one place." />
              </>
            )}
          </div>
          <div className="min-h-4 flex-1" />
          <p className="flex items-center gap-3 text-xs leading-[17px] text-[#a6bef7]">
            <FigmaIcon name="shield" />
            {workspace === 'manager' ? 'Manager workspace · Design concept' : 'Client portal · Design concept'}
          </p>
        </aside>
        <div className="flex min-w-0 flex-1 items-center justify-center">
          <form className="flex w-full max-w-[420px] flex-col gap-6" onSubmit={(event) => { event.preventDefault(); void submit() }}>
            <div className="flex flex-col gap-3">
              <h2 className="font-display text-[32px] leading-[45px] font-semibold text-[#101b3e]">{workspace === 'manager' ? 'Manager sign in' : 'Welcome back'}</h2>
              <p className="text-sm leading-5 text-[#67758c]">{workspace === 'manager' ? 'Sign in to manage clients and operations.' : 'Sign in to your client portal.'}</p>
            </div>
            <div className="flex flex-col gap-5">
              <label className="flex flex-col gap-2 text-sm leading-5 font-medium text-[#1b2846]">
                Email address
                <span className="flex h-[52px] items-center gap-3 rounded-lg border border-[#e3e8f0] px-4 font-normal focus-within:border-[#2458dc]">
                  <FigmaIcon name="mail" className="text-[#67758c]" />
                  <input className="w-full text-sm outline-none" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
                </span>
              </label>
              <div className="flex flex-col gap-2 text-sm leading-5 font-medium text-[#1b2846]">
                <label htmlFor="password">Password</label>
                <span className="flex h-[52px] items-center gap-3 rounded-lg border border-[#e3e8f0] p-3 font-normal focus-within:border-[#2458dc]">
                  <FigmaIcon name="lockAuth" className="text-[#67758c]" />
                  <input id="password" className="w-full text-sm outline-none" type={show ? 'text' : 'password'} autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required />
                  <button type="button" className="flex h-11 w-[70px] shrink-0 items-center gap-1.5 text-xs leading-[17px] text-[#2458dc]" onClick={() => setShow((value) => !value)}>
                    <FigmaIcon name="eye" />
                    {show ? 'Hide' : 'Show'}
                  </button>
                </span>
              </div>
              <Link to={workspace === 'manager' ? '/admin/forgot-password' : '/forgot-password'} className="flex h-11 items-center text-sm font-medium text-[#2458dc]">Forgot password?</Link>
            </div>
            {(formError || inactive || (auth === 'error' && error)) && (
              <p className="rounded-lg border border-[#f3e7c3] bg-[#fbf4de] px-4 py-3 text-sm leading-5 text-[#896b24]" role="alert">
                {formError ? signInFailure(formError) : (inactive || error)}
              </p>
            )}
            {note && <p className="text-sm leading-5 text-[#67758c]">{note}</p>}
            <button type="submit" className="flex h-[52px] items-center justify-center rounded-lg bg-[#2458dc] text-sm font-medium text-white disabled:opacity-50" disabled={busy}>
              {busy ? 'Signing in…' : formError && formError !== SIGN_IN_LIMIT && formError !== RATE_LIMIT && formError !== INACTIVE_ACCOUNT ? 'Try again' : 'Sign in'}
            </button>
            {workspace === 'client' && (
              <div className="flex flex-col gap-1">
                <p className="text-sm leading-5 text-[#67758c]">First time here?</p>
                <button type="button" className="h-11 text-left text-sm font-medium text-[#2458dc]" onClick={() => setNote('Client accounts are opened by your administrator. Ask your account team to activate access.')}>
                  Activate your access
                </button>
              </div>
            )}
          </form>
        </div>
      </div>
      <footer className="mt-6 flex h-[17px] shrink-0 flex-col justify-center text-xs leading-[17px] text-[#67758c] lg:flex-row lg:items-center lg:justify-between">
        <p>© 2026 Citi Prime Brokerage</p>
        <p>Concept · Sample data</p>
      </footer>
    </div>
  )
}

function Capability({ icon, title, body }: { icon: 'chart' | 'bank' | 'file'; title: string; body: string }) {
  return (
    <div className="flex gap-4">
      <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#2458dc] text-white">
        <FigmaIcon name={icon} />
      </span>
      <div>
        <p className="text-base leading-[22px] font-semibold text-white">{title}</p>
        <p className="mt-2 text-sm leading-5 text-[#a6bef7]">{body}</p>
      </div>
    </div>
  )
}

export function EmailVerificationPage() {
  const [params] = useSearchParams()
  const token = params.get('token')?.trim() ?? ''
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const [confirmed, setConfirmed] = useState('')
  const [busy, setBusy] = useState(false)
  async function confirm() {
    if (!token) return
    setBusy(true)
    setError('')
    try {
      const result = await api.confirmEmail(token)
      setConfirmed(result.email)
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'Unable to confirm this email.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="flex min-h-svh min-w-0 flex-col bg-white px-6 py-6 lg:px-8 lg:py-8">
      <header className="flex h-[45px] shrink-0 items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Logo tone="blue" />
          <div className="hidden w-[230px] lg:block">
            <p className="text-sm leading-5 font-medium text-[#101b3e]">Citi Prime Brokerage</p>
            <p className="text-xs leading-[17px] text-[#67758c]">Client portal</p>
          </div>
        </div>
        <button type="button" className="h-11 text-sm font-medium text-[#2458dc]" onClick={() => setNote('Your account team can help you confirm this email. This portal does not send verification codes.')}>Need help?</button>
      </header>
      <div className="mt-6 flex min-h-0 min-w-0 flex-1 items-stretch gap-6 lg:gap-10">
        <aside className="hidden min-h-full w-full max-w-[552px] shrink flex-col gap-8 rounded-2xl bg-[#101b3e] p-10 lg:flex">
          <p className="text-[11px] leading-[15px] font-medium text-[#a6bef7]">CITI PRIME BROKERAGE</p>
          <h1 className="font-display text-[32px] leading-[45px] font-semibold text-white">Your portfolio.<br />One clear view.</h1>
          <p className="max-w-[440px] text-sm leading-5 text-[#a6bef7]">A considered space to manage your accounts and stay close to your investments.</p>
          <div className="flex w-full flex-col gap-6">
            <Capability icon="chart" title="See the bigger picture" body="Portfolio performance, growth and account activity." />
            <Capability icon="bank" title="Move with confidence" body="Manage funding, bank details and withdrawals." />
            <Capability icon="file" title="Keep everything together" body="Account documents and details, in one place." />
          </div>
          <div className="min-h-4 flex-1" />
          <p className="flex items-center gap-3 text-xs leading-[17px] text-[#a6bef7]"><FigmaIcon name="shield" />Client portal · Design concept</p>
        </aside>
        <div className="flex min-w-0 flex-1 items-center justify-center">
          <form className="flex w-full max-w-[420px] flex-col gap-6" onSubmit={(event) => { event.preventDefault(); void confirm() }}>
            <Link to="/login" className="text-sm font-medium text-[#2458dc]">←  Back to sign in</Link>
            <span className="flex size-14 items-center justify-center rounded-2xl bg-[#edf3ff] text-[#2458dc]"><FigmaIcon name="shield" /></span>
            <div>
              <h2 className="font-display text-[32px] leading-[45px] font-semibold text-[#101b3e]">{confirmed ? 'Email confirmed' : 'Confirm your new email'}</h2>
              <p className="mt-3 text-sm leading-5 text-[#67758c]">
                {confirmed
                  ? `${confirmed} is now the login email.`
                  : 'Your current login email stays the same until this link is confirmed.'}
              </p>
            </div>
            {note && <p className="text-sm leading-5 text-[#67758c]">{note}</p>}
            {error && <p className="text-sm leading-5 text-[#896b24]" role="alert">{error}</p>}
            {confirmed ? (
              <Link to="/login" className="flex h-[52px] items-center justify-center rounded-lg bg-[#2458dc] text-sm font-medium text-white">Back to sign in</Link>
            ) : (
              <button type="submit" className="flex h-[52px] items-center justify-center rounded-lg bg-[#2458dc] text-sm font-medium text-white disabled:opacity-50" disabled={busy || !token}>{busy ? 'Confirming…' : 'Confirm email'}</button>
            )}
            {!token && !confirmed && <p className="text-sm text-[#67758c]">Open the confirmation link from the email. This page does not change the login email on its own.</p>}
          </form>
        </div>
      </div>
      <footer className="mt-6 flex h-[17px] shrink-0 flex-col justify-center text-xs leading-[17px] text-[#67758c] lg:flex-row lg:items-center lg:justify-between">
        <p>© 2026 Citi Prime Brokerage</p>
        <p>Concept · Sample data</p>
      </footer>
    </div>
  )
}

export function VerifyIdentityPage({ workspace = 'client' }: { workspace?: 'client' | 'manager' }) {
  const navigate = useNavigate()
  const location = useLocation()
  const { reload } = useWealth()
  const [digits, setDigits] = useState(['', '', '', '', '', ''])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const challenge = sessionStorage.getItem('citi-mfa-challenge') ?? ''
  const login = workspace === 'manager' ? '/admin/login' : '/login'
  function setDigit(index: number, value: string) {
    const next = value.replace(/\D/g, '').slice(-1)
    setDigits((current) => current.map((digit, item) => (item === index ? next : digit)))
    setError('')
  }
  async function submit() {
    const code = digits.join('')
    if (!/^[0-9a-f]{64}$/.test(challenge)) {
      setError('Sign in again to get a new challenge.')
      return
    }
    if (!isTotpCode(code)) {
      setError('Enter the 6-digit code.')
      return
    }
    setBusy(true)
    setError('')
    try {
      const session = await api.loginMfa(challenge, code)
      sessionStorage.removeItem('citi-mfa-challenge')
      sessionStorage.removeItem('citi-inactive-message')
      sessionStorage.setItem('citi-had-session', '1')
      sessionStorage.setItem('citi-workspace', session.role === 'ADMIN' ? 'admin' : 'client')
      await reload()
      const from = (location.state as { from?: string } | null)?.from
      navigate(returnPath(session.role, from))
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'Unable to sign in.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <AuthFrame icon="shield" back workspace={workspace}>
      <h2 className="font-display text-[32px] leading-[45px] font-semibold text-[#101b3e]">Verify your identity</h2>
      <p className="text-sm leading-5 text-[#67758c]">Enter the 6-digit code from your authenticator app. This step lasts 5 minutes.</p>
      {error && <p className="rounded-lg border border-[#f3e7c3] bg-[#fbf4de] p-4 text-sm leading-5 text-[#896b24]" role="alert">{error}</p>}
      <form className="flex flex-col gap-6" onSubmit={(event) => { event.preventDefault(); void submit() }}>
        <div>
          <p className="text-sm font-medium text-[#1b2846]">6-digit verification code</p>
          <div className="mt-2 grid grid-cols-6 gap-2">
            {digits.map((digit, index) => (
              <input key={index} inputMode="numeric" maxLength={1} value={digit} aria-label={`Digit ${index + 1}`} className={`h-[60px] rounded-lg border text-center font-display text-xl outline-none ${error ? 'border-[#e8303b]' : 'border-[#e3e8f0] focus:border-[#2458dc]'}`} onChange={(event) => setDigit(index, event.target.value)} />
            ))}
          </div>
        </div>
        <button type="submit" className="flex h-[52px] items-center justify-center rounded-lg bg-[#2458dc] text-sm font-medium text-white disabled:opacity-50" disabled={busy}>{busy ? 'Checking…' : error ? 'Try again' : 'Verify and sign in'}</button>
      </form>
      <Link to={login} className="flex h-11 items-center text-sm font-medium text-[#2458dc]">Sign in again</Link>
    </AuthFrame>
  )
}

export function ForgotPasswordPage({ workspace = 'client' }: { workspace?: 'client' | 'manager' }) {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [minutes, setMinutes] = useState(30)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const login = workspace === 'manager' ? '/admin/login' : '/login'
  async function submit() {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Enter the email address on your account.')
      return
    }
    setBusy(true)
    setError('')
    try {
      const result = await api.forgotPassword(email.trim())
      setMinutes(result.expiresInMinutes ?? 30)
      setSent(true)
    } catch (cause) {
      setSent(false)
      setError(cause instanceof ApiError ? cause.message : 'Unable to reach the account service. No reset link was sent.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <AuthFrame icon="mail" back workspace={workspace}>
      <h2 className="font-display text-[32px] leading-[45px] font-semibold text-[#101b3e]">{sent ? 'Check your email' : 'Reset your password'}</h2>
      {sent ? (
        <>
          <p className="text-sm leading-5 text-[#67758c]" role="status">If {email.trim()} is on an account, a reset link is on its way. The link works once and expires in {minutes} minutes. The same reply is shown when the address is not on an account.</p>
          <Link to={login} className="flex h-[52px] items-center justify-center rounded-lg bg-[#2458dc] text-sm font-medium text-white">Back to sign in</Link>
        </>
      ) : (
        <form className="flex flex-col gap-5" onSubmit={(event) => { event.preventDefault(); submit() }}>
          <label className="flex flex-col gap-2 text-sm leading-5 font-medium text-[#1b2846]">
            Email address
            <input className="h-[52px] rounded-lg border border-[#e3e8f0] px-4 text-sm font-normal outline-none focus:border-[#2458dc]" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
          </label>
          {error && <p className="text-sm text-[#896b24]" role="alert">{error}</p>}
          <button type="submit" className="flex h-[52px] items-center justify-center rounded-lg bg-[#2458dc] text-sm font-medium text-white disabled:opacity-50" disabled={busy}>{busy ? 'Sending…' : 'Send reset link'}</button>
        </form>
      )}
    </AuthFrame>
  )
}

export function CheckEmailPage({ workspace = 'client' }: { workspace?: 'client' | 'manager' }) {
  const forgot = workspace === 'manager' ? '/admin/forgot-password' : '/forgot-password'
  return (
    <AuthFrame icon="mail" back workspace={workspace}>
      <h2 className="font-display text-[32px] leading-[45px] font-semibold text-[#101b3e]">Check your email</h2>
      <p className="text-sm leading-5 text-[#67758c]">If the address is on an account, the reset link is in that inbox. It works once.</p>
      <Link to={workspace === 'manager' ? '/admin/login' : '/login'} className="flex h-[52px] items-center justify-center rounded-lg bg-[#2458dc] text-sm font-medium text-white">Back to sign in</Link>
      <Link to={forgot} className="flex h-11 items-center text-sm font-medium text-[#2458dc]">Try another email</Link>
    </AuthFrame>
  )
}

export function ResetLinkExpiredPage({ workspace = 'client' }: { workspace?: 'client' | 'manager' }) {
  const forgot = workspace === 'manager' ? '/admin/forgot-password' : '/forgot-password'
  return (
    <AuthFrame icon="clock20" back workspace={workspace}>
      <h2 className="font-display text-[32px] leading-[45px] font-semibold text-[#101b3e]">This link has expired</h2>
      <p className="text-sm leading-5 text-[#67758c]">Password reset links work once. Request a new link to choose another password.</p>
      <Link to={forgot} className="flex h-[52px] items-center justify-center rounded-lg bg-[#2458dc] text-sm font-medium text-white">Request a new link</Link>
    </AuthFrame>
  )
}

export function ResetPasswordPage({ workspace = 'client' }: { workspace?: 'client' | 'manager' }) {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const { logout } = useWealth()
  const token = resetTokenFromSearch(`?${params.toString()}`)
  const expired = workspace === 'manager' ? '/admin/reset-link-expired' : '/reset-link-expired'
  const done = workspace === 'manager' ? '/admin/password-updated' : '/password-updated'
  const [phase, setPhase] = useState<'loading' | 'ready' | 'invalid'>(token ? 'loading' : 'invalid')
  const [email, setEmail] = useState('')
  const [mfaRequired, setMfaRequired] = useState(false)
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [code, setCode] = useState('')
  const [error, setError] = useState(token ? '' : 'This reset link is not valid.')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!token) return
    let live = true
    api.validateReset(token)
      .then((check) => {
        if (!live) return
        setEmail(check.email)
        setMfaRequired(check.mfaRequired)
        setPhase('ready')
      })
      .catch((cause: unknown) => {
        if (!live) return
        const status = cause instanceof ApiError ? cause.status : 0
        if (status === 410) {
          navigate(expired, { replace: true })
          return
        }
        setError(cause instanceof ApiError ? cause.message : 'This reset link is not valid.')
        setPhase('invalid')
      })
    return () => { live = false }
  }, [token, expired, navigate])

  async function submit() {
    const issue = passwordIssue(password, confirm)
    if (issue) {
      setError(issue)
      return
    }
    if (mfaRequired && !isTotpCode(code)) {
      setError('Enter the 6-digit code from your authenticator app.')
      return
    }
    setBusy(true)
    setError('')
    try {
      await api.resetPassword({ token, password, confirm, code: mfaRequired ? code : undefined })
      sessionStorage.setItem('citi-password-updated', '1')
      const signedOut = await logout()
      if (!signedOut) await logout()
      navigate(done)
    } catch (cause) {
      const status = cause instanceof ApiError ? cause.status : 0
      if (status === 410) {
        navigate(expired, { replace: true })
        return
      }
      setError(cause instanceof ApiError ? cause.message : 'Unable to update the password.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthFrame icon="lockAuth" back workspace={workspace}>
      <h2 className="font-display text-[32px] leading-[45px] font-semibold text-[#101b3e]">Choose a new password</h2>
      {phase === 'loading' && <p className="text-sm leading-5 text-[#67758c]">Checking this reset link…</p>}
      {phase === 'invalid' && (
        <>
          <p className="text-sm leading-5 text-[#896b24]" role="alert">{error || 'This reset link is not valid.'}</p>
          <Link to={workspace === 'manager' ? '/admin/forgot-password' : '/forgot-password'} className="flex h-[52px] items-center justify-center rounded-lg bg-[#2458dc] text-sm font-medium text-white">Request a new link</Link>
        </>
      )}
      {phase === 'ready' && (
        <form className="flex flex-col gap-5" onSubmit={(event) => { event.preventDefault(); void submit() }}>
          <p className="text-sm leading-5 text-[#67758c]">Set a new password for {email}. This signs out every session for that account.</p>
          <label className="flex flex-col gap-2 text-sm font-medium text-[#1b2846]">
            New password
            <input className="h-[52px] rounded-lg border border-[#e3e8f0] px-4 font-normal outline-none focus:border-[#2458dc]" type="password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} required />
          </label>
          <label className="flex flex-col gap-2 text-sm font-medium text-[#1b2846]">
            Confirm password
            <input className="h-[52px] rounded-lg border border-[#e3e8f0] px-4 font-normal outline-none focus:border-[#2458dc]" type="password" autoComplete="new-password" value={confirm} onChange={(event) => setConfirm(event.target.value)} required />
          </label>
          {mfaRequired && (
            <label className="flex flex-col gap-2 text-sm font-medium text-[#1b2846]">
              Authenticator code
              <input className="h-[52px] rounded-lg border border-[#e3e8f0] px-4 font-normal outline-none focus:border-[#2458dc]" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))} />
            </label>
          )}
          {error && <p className="text-sm text-[#896b24]" role="alert">{error}</p>}
          <button type="submit" className="flex h-[52px] items-center justify-center rounded-lg bg-[#2458dc] text-sm font-medium text-white disabled:opacity-50" disabled={busy}>{busy ? 'Saving…' : 'Set new password'}</button>
        </form>
      )}
    </AuthFrame>
  )
}

function AuthFrame({ icon, back, workspace = 'client', children }: { icon: FigmaIconName; back?: boolean; workspace?: 'client' | 'manager'; children: ReactNode }) {
  const manager = workspace === 'manager'
  return (
    <div className="flex min-h-svh min-w-0 flex-col bg-white px-6 py-6 lg:px-8 lg:py-8">
      <header className="flex h-[45px] shrink-0 items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Logo tone="blue" />
          <div className="hidden w-[230px] lg:block">
            <p className="text-sm leading-5 font-medium text-[#101b3e]">Citi Prime Brokerage</p>
            <p className="text-xs leading-[17px] text-[#67758c]">{manager ? 'Manager workspace' : 'Client portal'}</p>
          </div>
        </div>
        <Link to={manager ? '/admin/sign-in-help' : '/sign-in-help'} className="flex h-11 items-center text-sm font-medium text-[#2458dc]">Need help?</Link>
      </header>
      <div className="mt-6 flex min-h-0 min-w-0 flex-1 items-stretch gap-6 lg:gap-10">
        <aside className="hidden min-h-full w-full max-w-[552px] shrink flex-col gap-8 rounded-2xl bg-[#101b3e] p-10 lg:flex">
          <p className="text-[11px] leading-[15px] font-medium text-[#a6bef7]">CITI PRIME BROKERAGE</p>
          <h1 className="font-display text-[32px] leading-[45px] font-semibold text-white">{manager ? <>Operations.<br />Under control.</> : <>Your portfolio.<br />One clear view.</>}</h1>
          <p className="max-w-[440px] text-sm leading-5 text-[#a6bef7]">{manager ? 'A focused workspace for client oversight, investment operations and reviews.' : 'A considered space to manage your accounts and stay close to your investments.'}</p>
          <div className="flex w-full flex-col gap-6">
            {manager ? (
              <>
                <Capability icon="chart" title="Know your clients" body="KYC, documents and account information." />
                <Capability icon="bank" title="Review with clarity" body="Allocations, transfers and approval history." />
                <Capability icon="file" title="Keep the team aligned" body="Permissions, reports and operational alerts." />
              </>
            ) : (
              <>
                <Capability icon="chart" title="See the bigger picture" body="Portfolio performance, growth and account activity." />
                <Capability icon="bank" title="Move with confidence" body="Manage funding, bank details and withdrawals." />
                <Capability icon="file" title="Keep everything together" body="Account documents and details, in one place." />
              </>
            )}
          </div>
          <div className="min-h-4 flex-1" />
          <p className="flex items-center gap-3 text-xs leading-[17px] text-[#a6bef7]"><FigmaIcon name="shield" />{manager ? 'Manager workspace · Design concept' : 'Client portal · Design concept'}</p>
        </aside>
        <div className="flex min-w-0 flex-1 items-center justify-center">
          <div className="flex w-full max-w-[420px] flex-col gap-6">
            {back && <Link to={manager ? '/admin/login' : '/login'} className="text-sm font-medium text-[#2458dc]">←  Back to sign in</Link>}
            <span className="flex size-14 items-center justify-center rounded-2xl bg-[#edf3ff] text-[#2458dc]"><FigmaIcon name={icon} /></span>
            {children}
          </div>
        </div>
      </div>
      <footer className="mt-6 flex h-[17px] shrink-0 flex-col justify-center text-xs leading-[17px] text-[#67758c] lg:flex-row lg:items-center lg:justify-between">
        <p>© 2026 Citi Prime Brokerage</p>
        <p>Concept · Sample data</p>
      </footer>
    </div>
  )
}

export function SignInHelpPage({ workspace = 'client' }: { workspace?: 'client' | 'manager' }) {
  const [note, setNote] = useState('')
  const manager = workspace === 'manager'
  return (
    <div className="flex min-h-svh min-w-0 flex-col bg-white px-6 py-6 lg:px-8 lg:py-8">
      <header className="flex h-[45px] shrink-0 items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Logo tone="blue" />
          <div className="hidden w-[230px] lg:block">
            <p className="text-sm leading-5 font-medium text-[#101b3e]">Citi Prime Brokerage</p>
            <p className="text-xs leading-[17px] text-[#67758c]">{manager ? 'Manager workspace' : 'Client portal'}</p>
          </div>
        </div>
        <p className="text-sm font-medium text-[#67758c]">Support</p>
      </header>
      <div className="mt-6 flex min-h-0 min-w-0 flex-1 items-stretch gap-6 lg:gap-10">
        <aside className="hidden min-h-full w-full max-w-[552px] shrink flex-col gap-8 rounded-2xl bg-[#101b3e] p-10 lg:flex">
          <p className="text-[11px] leading-[15px] font-medium text-[#a6bef7]">CITI PRIME BROKERAGE</p>
          <h1 className="font-display text-[32px] leading-[45px] font-semibold text-white">{manager ? <>Operations.<br />Under control.</> : <>Your portfolio.<br />One clear view.</>}</h1>
          <p className="max-w-[440px] text-sm leading-5 text-[#a6bef7]">{manager ? 'A focused workspace for client oversight, investment operations and reviews.' : 'A considered space to manage your accounts and stay close to your investments.'}</p>
          <div className="flex w-full flex-col gap-6">
            {manager ? (
              <>
                <Capability icon="chart" title="Know your clients" body="KYC, documents and account information." />
                <Capability icon="bank" title="Review with clarity" body="Allocations, transfers and approval history." />
                <Capability icon="file" title="Keep the team aligned" body="Permissions, reports and operational alerts." />
              </>
            ) : (
              <>
                <Capability icon="chart" title="See the bigger picture" body="Portfolio performance, growth and account activity." />
                <Capability icon="bank" title="Move with confidence" body="Manage funding, bank details and withdrawals." />
                <Capability icon="file" title="Keep everything together" body="Account documents and details, in one place." />
              </>
            )}
          </div>
          <div className="min-h-4 flex-1" />
          <p className="flex items-center gap-3 text-xs leading-[17px] text-[#a6bef7]"><FigmaIcon name="shield" />{manager ? 'Manager workspace · Design concept' : 'Client portal · Design concept'}</p>
        </aside>
        <div className="flex min-w-0 flex-1 items-center justify-center">
          <div className="flex w-full max-w-[420px] flex-col gap-6">
            <Link to={manager ? '/admin/login' : '/login'} className="text-sm font-medium text-[#2458dc]">←  Back to sign in</Link>
            <span className="flex size-14 items-center justify-center rounded-2xl bg-[#edf3ff] text-[#2458dc]"><FigmaIcon name="help" /></span>
            <div>
              <h2 className="font-display text-[32px] leading-[45px] font-semibold text-[#101b3e]">Let’s get you back in</h2>
              <p className="mt-3 text-sm leading-5 text-[#67758c]">Choose what you need help with.</p>
            </div>
            <div className="flex flex-col gap-4">
              <Link to={manager ? '/admin/forgot-password' : '/forgot-password'} className="flex h-[52px] items-center justify-center rounded-lg border border-[#e3e8f0] bg-white text-sm font-medium text-[#2458dc]">Reset your password</Link>
              <button type="button" className="flex h-[52px] items-center justify-center rounded-lg border border-[#e3e8f0] bg-white text-sm font-medium text-[#2458dc]" onClick={() => setNote(manager ? 'Staff accounts are created by an administrator. There is no public registration.' : 'Client accounts are opened by your administrator. Ask your account team to activate access.')}>Activate your access</button>
            </div>
            {note && <p className="text-sm leading-5 text-[#67758c]">{note}</p>}
            <div className="rounded-xl bg-[#f5f7fb] p-5">
              <p className="text-base leading-[22px] font-semibold text-[#101b3e]">Still need help?</p>
              <p className="mt-3 text-sm leading-5 text-[#67758c]">Contact your account manager using the details in your welcome email. Never share your password or verification code.</p>
            </div>
          </div>
        </div>
      </div>
      <footer className="mt-6 flex h-[17px] shrink-0 flex-col justify-center text-xs leading-[17px] text-[#67758c] lg:flex-row lg:items-center lg:justify-between">
        <p>© 2026 Citi Prime Brokerage</p>
        <p>Concept · Sample data</p>
      </footer>
    </div>
  )
}

export function PortalStatusPage({ title, body, action, to, icon = 'clock20', iconWell = 'bg-[#edf3ff]', workspace = 'client' }: { title: string; body: string; action: string; to: string; icon?: FigmaIconName; iconWell?: string; workspace?: 'client' | 'manager' }) {
  const [note, setNote] = useState('')
  const manager = workspace === 'manager'
  useEffect(() => {
    sessionStorage.removeItem('citi-after-sign-out')
  }, [])
  return (
    <div className="flex min-h-svh min-w-0 flex-col bg-white px-6 py-6 lg:px-8 lg:py-8">
      <header className="flex h-[45px] shrink-0 items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Logo tone="blue" />
          <div className="hidden w-[230px] lg:block">
            <p className="text-sm leading-5 font-medium text-[#101b3e]">Citi Prime Brokerage</p>
            <p className="text-xs leading-[17px] text-[#67758c]">{manager ? 'Manager workspace' : 'Client portal'}</p>
          </div>
        </div>
        <button type="button" className="h-11 text-sm font-medium text-[#2458dc]" onClick={() => setNote(manager ? 'Staff accounts are created by an administrator. There is no public reset.' : 'Your account team can help you sign in. Client accounts are opened by an administrator.')}>
          Need help?
        </button>
      </header>
      <div className="mt-6 flex min-h-0 min-w-0 flex-1 items-stretch gap-6 lg:gap-10">
        <aside className="hidden min-h-full w-full max-w-[552px] shrink flex-col gap-8 rounded-2xl bg-[#101b3e] p-10 lg:flex">
          <p className="text-[11px] leading-[15px] font-medium text-[#a6bef7]">CITI PRIME BROKERAGE</p>
          <h1 className="font-display text-[32px] leading-[45px] font-semibold text-white">{manager ? <>Operations.<br />Under control.</> : <>Your portfolio.<br />One clear view.</>}</h1>
          <p className="max-w-[440px] text-sm leading-5 text-[#a6bef7]">{manager ? 'A focused workspace for client oversight, investment operations and reviews.' : 'A considered space to manage your accounts and stay close to your investments.'}</p>
          <div className="flex w-full flex-col gap-6">
            {manager ? (
              <>
                <Capability icon="chart" title="Know your clients" body="KYC, documents and account information." />
                <Capability icon="bank" title="Review with clarity" body="Allocations, transfers and approval history." />
                <Capability icon="file" title="Keep the team aligned" body="Permissions, reports and operational alerts." />
              </>
            ) : (
              <>
                <Capability icon="chart" title="See the bigger picture" body="Portfolio performance, growth and account activity." />
                <Capability icon="bank" title="Move with confidence" body="Manage funding, bank details and withdrawals." />
                <Capability icon="file" title="Keep everything together" body="Account documents and details, in one place." />
              </>
            )}
          </div>
          <div className="min-h-4 flex-1" />
          <p className="flex items-center gap-3 text-xs leading-[17px] text-[#a6bef7]"><FigmaIcon name="shield" />{manager ? 'Manager workspace · Design concept' : 'Client portal · Design concept'}</p>
        </aside>
        <div className="flex min-w-0 flex-1 items-center justify-center">
          <div className="flex w-full max-w-[420px] flex-col gap-6">
            <span className={`flex size-14 items-center justify-center rounded-2xl ${iconWell.includes('text-') ? '' : 'text-[#2458dc]'} ${iconWell}`}><FigmaIcon name={icon} /></span>
            <div>
              <h2 className="font-display text-[32px] leading-[45px] font-semibold text-[#101b3e]">{title}</h2>
              <p className="mt-3 text-sm leading-5 text-[#67758c]">{body}</p>
            </div>
            {note && <p className="text-sm leading-5 text-[#67758c]">{note}</p>}
            <Link to={to} className="flex h-[52px] items-center justify-center rounded-lg bg-[#2458dc] text-sm font-medium text-white">{action}</Link>
          </div>
        </div>
      </div>
      <footer className="mt-6 flex h-[17px] shrink-0 flex-col justify-center text-xs leading-[17px] text-[#67758c] lg:flex-row lg:items-center lg:justify-between">
        <p>© 2026 Citi Prime Brokerage</p>
        <p>Concept · Sample data</p>
      </footer>
    </div>
  )
}

function StatusScreen({ label }: { label: string }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-white px-6">
      <p className="text-sm text-[#67758c]">{label}</p>
    </div>
  )
}
