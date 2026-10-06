import { useState, type ReactNode } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { FigmaIcon, type FigmaIconName } from '@/components/FigmaIcon'
import { Logo } from '@/components/Logo'
import { ApiError, api } from '@/lib/api'
import { INACTIVE_ACCOUNT, returnPath, SIGN_IN_LIMIT, signInFailure } from '@/lib/portal'
import { useWealth } from '@/wealth'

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
      sessionStorage.removeItem('citi-inactive-message')
      sessionStorage.setItem('citi-had-session', '1')
      sessionStorage.setItem('citi-workspace', session.role === 'ADMIN' ? 'admin' : 'client')
      await reload()
      const from = (location.state as { from?: string } | null)?.from
      navigate(returnPath(session.role, from))
    } catch (cause) {
      setFormError(cause instanceof ApiError ? cause.message : 'Unable to sign in.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex min-h-screen flex-col gap-6 bg-white p-6 lg:p-8">
      <header className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Logo tone="blue" />
          <div className="hidden w-[230px] lg:block">
            <p className="text-sm leading-5 font-medium text-[#101b3e]">Citi Prime Brokerage</p>
            <p className="text-xs leading-[17px] text-[#67758c]">{workspace === 'manager' ? 'Manager workspace' : 'Client portal'}</p>
          </div>
        </div>
        <Link to={workspace === 'manager' ? '/admin/sign-in-help' : '/sign-in-help'} className="flex h-11 items-center text-sm font-medium text-[#2458dc]">Need help?</Link>
      </header>
      <div className="flex flex-1 items-center gap-10">
        <aside className="hidden h-full w-[552px] shrink-0 flex-col gap-8 rounded-2xl bg-[#101b3e] p-10 lg:flex">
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
        <div className="flex h-full w-full flex-1 items-center justify-center lg:w-[784px] lg:flex-none">
          <form className="flex w-full max-w-[420px] flex-col gap-6" onSubmit={(event) => { event.preventDefault(); void submit() }}>
            <div className="flex flex-col gap-3">
              <h2 className="font-display text-[32px] leading-[45px] font-semibold text-[#101b3e]">Welcome back</h2>
              <p className="text-sm leading-5 text-[#67758c]">{workspace === 'manager' ? 'Sign in to the manager workspace.' : 'Sign in to your client portal.'}</p>
            </div>
            <div className="flex flex-col gap-5">
              <label className="flex flex-col gap-2 text-sm leading-5 font-medium text-[#1b2846]">
                Email address
                <span className="flex h-[52px] items-center gap-3 rounded-lg border border-[#e3e8f0] px-4 font-normal focus-within:border-[#2458dc]">
                  <FigmaIcon name="mail" />
                  <input className="w-full text-sm outline-none" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
                </span>
              </label>
              <div className="flex flex-col gap-2 text-sm leading-5 font-medium text-[#1b2846]">
                <label htmlFor="password">Password</label>
                <span className="flex h-[52px] items-center gap-3 rounded-lg border border-[#e3e8f0] p-3 font-normal focus-within:border-[#2458dc]">
                  <FigmaIcon name="lockAuth" />
                  <input id="password" className="w-full text-sm outline-none" type={show ? 'text' : 'password'} autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required />
                  <button type="button" className="flex h-11 w-[70px] shrink-0 items-center gap-1.5 text-xs leading-[17px] text-[#2458dc]" onClick={() => setShow((value) => !value)}>
                    <FigmaIcon name="eye" />
                    {show ? 'Hide' : 'Show'}
                  </button>
                </span>
              </div>
              <Link to={workspace === 'manager' ? '/admin/check-email' : '/check-email'} className="flex h-11 items-center text-sm font-medium text-[#2458dc]">Forgot password?</Link>
            </div>
            {(formError || inactive || error) && (
              <p className="rounded-lg border border-[#f3e7c3] bg-[#fbf4de] px-4 py-3 text-sm leading-5 text-[#896b24]" role="alert">
                {formError ? signInFailure(formError) : (inactive || error)}
              </p>
            )}
            {note && <p className="text-sm leading-5 text-[#67758c]">{note}</p>}
            <button type="submit" className="flex h-[52px] items-center justify-center rounded-lg bg-[#2458dc] text-sm font-medium text-white disabled:opacity-50" disabled={busy}>
              {busy ? 'Signing in…' : formError && formError !== SIGN_IN_LIMIT && formError !== INACTIVE_ACCOUNT ? 'Try again' : 'Sign in'}
            </button>
            <div className="flex flex-col gap-1">
              <p className="text-sm leading-5 text-[#67758c]">First time here?</p>
              <button type="button" className="h-11 text-left text-sm font-medium text-[#2458dc]" onClick={() => setNote(workspace === 'manager' ? 'Staff accounts are created by an administrator. There is no public registration.' : 'Client accounts are opened by your administrator. Ask your account team to activate access.')}>
                Activate your access
              </button>
            </div>
          </form>
        </div>
      </div>
      <footer className="flex flex-col gap-2 text-xs leading-[17px] text-[#67758c] lg:flex-row lg:items-start lg:justify-between">
        <p>© 2026 Citi Prime Brokerage</p>
        <p>Concept · Sample data</p>
      </footer>
    </div>
  )
}

function Capability({ icon, title, body }: { icon: 'chart' | 'bank' | 'file'; title: string; body: string }) {
  return (
    <div className="flex gap-4">
      <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#2458dc]">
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
  const { data } = useWealth()
  const [digits, setDigits] = useState(['', '', '', '', '', ''])
  const [note, setNote] = useState('')
  const email = data?.account.email || 'your email address'
  function setDigit(index: number, value: string) {
    const next = value.replace(/\D/g, '').slice(-1)
    setDigits((current) => current.map((digit, item) => (item === index ? next : digit)))
  }
  return (
    <div className="flex min-h-screen flex-col gap-6 bg-white p-6 lg:p-8">
      <header className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Logo tone="blue" />
          <div className="hidden w-[230px] lg:block">
            <p className="text-sm leading-5 font-medium text-[#101b3e]">Citi Prime Brokerage</p>
            <p className="text-xs leading-[17px] text-[#67758c]">Client portal</p>
          </div>
        </div>
        <button type="button" className="h-11 text-sm font-medium text-[#2458dc]" onClick={() => setNote('Your account team can help you confirm this email. This portal does not send verification codes.')}>Need help?</button>
      </header>
      <div className="flex flex-1 items-center gap-10">
        <aside className="hidden min-h-[520px] w-[552px] shrink-0 flex-col gap-8 rounded-2xl bg-[#101b3e] p-10 lg:flex">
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
        <div className="flex flex-1 items-center justify-center">
          <form className="flex w-full max-w-[420px] flex-col gap-6" onSubmit={(event) => { event.preventDefault(); setNote('Email codes are not issued by this portal. Your account team confirms the address on your profile.') }}>
            <Link to="/login" className="text-sm font-medium text-[#2458dc]">←  Back to sign in</Link>
            <span className="flex size-14 items-center justify-center rounded-2xl bg-[#edf3ff]"><FigmaIcon name="shield" /></span>
            <div>
              <h2 className="font-display text-[32px] leading-[45px] font-semibold text-[#101b3e]">Verify your email</h2>
              <p className="mt-3 text-sm leading-5 text-[#67758c]">Confirm your email address with the code sent to {email}.</p>
            </div>
            <div>
              <p className="text-sm font-medium">6-digit verification code</p>
              <div className="mt-2 grid grid-cols-6 gap-2">
                {digits.map((digit, index) => (
                  <input key={index} inputMode="numeric" maxLength={1} value={digit} aria-label={`Digit ${index + 1}`} className="h-[60px] rounded-lg border border-[#e3e8f0] text-center font-display text-xl outline-none focus:border-[#2458dc]" onChange={(event) => setDigit(index, event.target.value)} />
                ))}
              </div>
              <p className="mt-2 text-xs text-[#67758c]">The code is valid for 10 minutes.</p>
            </div>
            {note && <p className="text-sm leading-5 text-[#67758c]">{note}</p>}
            <button type="submit" className="flex h-[52px] items-center justify-center rounded-lg bg-[#2458dc] text-sm font-medium text-white">Verify email</button>
            <div>
              <p className="text-xs text-[#67758c]">Didn’t receive it? Check your spam folder.</p>
              <button type="button" className="h-11 text-sm font-medium text-[#2458dc]" onClick={() => setNote('A new code cannot be sent from this portal. Ask your account team if the address needs confirming.')}>Send a new code</button>
            </div>
          </form>
        </div>
      </div>
      <footer className="flex flex-col gap-2 text-xs leading-[17px] text-[#67758c] lg:flex-row lg:justify-between">
        <p>© 2026 Citi Prime Brokerage</p>
        <p>Concept · Sample data</p>
      </footer>
    </div>
  )
}

export function VerifyIdentityPage({ workspace = 'client' }: { workspace?: 'client' | 'manager' }) {
  const [digits, setDigits] = useState(['', '', '', '', '', ''])
  const [banner, setBanner] = useState<'error' | 'sent' | ''>('')
  function setDigit(index: number, value: string) {
    const next = value.replace(/\D/g, '').slice(-1)
    setDigits((current) => current.map((digit, item) => (item === index ? next : digit)))
    setBanner('')
  }
  return (
    <AuthFrame icon="shield" back workspace={workspace}>
      <h2 className="font-display text-[32px] leading-[45px] font-semibold text-[#101b3e]">Verify your identity</h2>
      <p className="text-sm leading-5 text-[#67758c]">Enter the code sent to the address on your {workspace === 'manager' ? 'staff account' : 'account'}. This portal does not issue verification codes.</p>
      {banner === 'error' && <p className="rounded-lg border border-[#e3e8f0] bg-[#f5f7fb] p-4 text-sm leading-5 text-[#1b2846]">This code is incorrect or has expired. Try again or request a new code.</p>}
      {banner === 'sent' && <p className="rounded-lg bg-[#eaf7f1] p-4 text-sm leading-5 text-[#16816b]">A new code has not been sent. Ask your account team if this address needs confirming.</p>}
      <form className="flex flex-col gap-6" onSubmit={(event) => { event.preventDefault(); setBanner('error') }}>
        <div>
          <p className="text-sm font-medium text-[#1b2846]">6-digit verification code</p>
          <div className="mt-2 grid grid-cols-6 gap-2">
            {digits.map((digit, index) => (
              <input key={index} inputMode="numeric" maxLength={1} value={digit} aria-label={`Digit ${index + 1}`} className={`h-[60px] rounded-lg border text-center font-display text-xl outline-none ${banner === 'error' ? 'border-[#e8303b]' : 'border-[#e3e8f0] focus:border-[#2458dc]'}`} onChange={(event) => setDigit(index, event.target.value)} />
            ))}
          </div>
          <p className="mt-2 text-xs text-[#67758c]">The code is valid for 10 minutes.</p>
        </div>
        <button type="submit" className="flex h-[52px] items-center justify-center rounded-lg bg-[#2458dc] text-sm font-medium text-white">{banner === 'error' ? 'Try again' : 'Verify and sign in'}</button>
      </form>
      <div>
        <p className="text-xs text-[#67758c]">Didn’t receive it? Check your spam folder.</p>
        <button type="button" className="h-11 text-sm font-medium text-[#2458dc]" onClick={() => setBanner('sent')}>Send a new code</button>
      </div>
    </AuthFrame>
  )
}

export function CheckEmailPage({ workspace = 'client' }: { workspace?: 'client' | 'manager' }) {
  const [note, setNote] = useState('')
  return (
    <AuthFrame icon="mail" back workspace={workspace}>
      <h2 className="font-display text-[32px] leading-[45px] font-semibold text-[#101b3e]">Check your email</h2>
      <p className="text-sm leading-5 text-[#67758c]">Password resets are handled by your account team. This portal does not email a reset link.</p>
      <p className="text-sm leading-5 text-[#1b2846]">Open the link in your email to choose a new password. The link is valid for 30 minutes.</p>
      <button type="button" className="flex h-[52px] items-center justify-center rounded-lg bg-[#2458dc] text-sm font-medium text-white" onClick={() => setNote('There is no reset email to open. Ask your account team to set a new password.')}>Open reset email</button>
      <Link to={workspace === 'manager' ? '/admin/login' : '/login'} className="flex h-[52px] items-center justify-center rounded-lg border border-[#e3e8f0] text-sm font-medium text-[#2458dc]">Back to sign in</Link>
      {note && <p className="text-sm leading-5 text-[#67758c]">{note}</p>}
      <div>
        <p className="text-xs text-[#67758c]">No email yet? Check your spam folder.</p>
        <Link to={workspace === 'manager' ? '/admin/sign-in-help' : '/sign-in-help'} className="flex h-11 items-center text-sm font-medium text-[#2458dc]">Try another email</Link>
      </div>
    </AuthFrame>
  )
}

export function ResetLinkExpiredPage({ workspace = 'client' }: { workspace?: 'client' | 'manager' }) {
  const [note, setNote] = useState('')
  return (
    <AuthFrame icon="clock20" back workspace={workspace}>
      <h2 className="font-display text-[32px] leading-[45px] font-semibold text-[#101b3e]">This link has expired</h2>
      <p className="text-sm leading-5 text-[#67758c]">Password reset links work once and expire after 30 minutes. This portal does not issue a new link.</p>
      <button type="button" className="flex h-[52px] items-center justify-center rounded-lg bg-[#2458dc] text-sm font-medium text-white" onClick={() => setNote('Ask your account team for a new password. There is no public reset.')}>Request a new link</button>
      {note && <p className="text-sm leading-5 text-[#67758c]">{note}</p>}
    </AuthFrame>
  )
}

function AuthFrame({ icon, back, workspace = 'client', children }: { icon: FigmaIconName; back?: boolean; workspace?: 'client' | 'manager'; children: ReactNode }) {
  const manager = workspace === 'manager'
  return (
    <div className="flex min-h-screen flex-col gap-6 bg-white p-6 lg:p-8">
      <header className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Logo tone="blue" />
          <div className="hidden w-[230px] lg:block">
            <p className="text-sm leading-5 font-medium text-[#101b3e]">Citi Prime Brokerage</p>
            <p className="text-xs leading-[17px] text-[#67758c]">{manager ? 'Manager workspace' : 'Client portal'}</p>
          </div>
        </div>
        <Link to={manager ? '/admin/sign-in-help' : '/sign-in-help'} className="flex h-11 items-center text-sm font-medium text-[#2458dc]">Need help?</Link>
      </header>
      <div className="flex flex-1 items-center gap-10">
        <aside className="hidden min-h-[520px] w-[552px] shrink-0 flex-col gap-8 rounded-2xl bg-[#101b3e] p-10 lg:flex">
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
        <div className="flex flex-1 items-center justify-center">
          <div className="flex w-full max-w-[420px] flex-col gap-6">
            {back && <Link to={manager ? '/admin/login' : '/login'} className="text-sm font-medium text-[#2458dc]">←  Back to sign in</Link>}
            <span className="flex size-14 items-center justify-center rounded-2xl bg-[#edf3ff]"><FigmaIcon name={icon} /></span>
            {children}
          </div>
        </div>
      </div>
      <footer className="flex flex-col gap-2 text-xs leading-[17px] text-[#67758c] lg:flex-row lg:justify-between">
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
    <div className="flex min-h-screen flex-col gap-6 bg-white p-6 lg:p-8">
      <header className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Logo tone="blue" />
          <div className="hidden w-[230px] lg:block">
            <p className="text-sm leading-5 font-medium text-[#101b3e]">Citi Prime Brokerage</p>
            <p className="text-xs leading-[17px] text-[#67758c]">{manager ? 'Manager workspace' : 'Client portal'}</p>
          </div>
        </div>
        <p className="text-sm font-medium text-[#67758c]">Support</p>
      </header>
      <div className="flex flex-1 items-center gap-10">
        <aside className="hidden min-h-[520px] w-[552px] shrink-0 flex-col gap-8 rounded-2xl bg-[#101b3e] p-10 lg:flex">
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
        <div className="flex flex-1 items-center justify-center">
          <div className="flex w-full max-w-[420px] flex-col gap-6">
            <Link to={manager ? '/admin/login' : '/login'} className="text-sm font-medium text-[#2458dc]">←  Back to sign in</Link>
            <span className="flex size-14 items-center justify-center rounded-2xl bg-[#edf3ff]"><FigmaIcon name="help" /></span>
            <div>
              <h2 className="font-display text-[32px] leading-[45px] font-semibold text-[#101b3e]">Let’s get you back in</h2>
              <p className="mt-3 text-sm leading-5 text-[#67758c]">Choose what you need help with.</p>
            </div>
            <div className="flex flex-col gap-4">
              <button type="button" className="flex h-[52px] items-center justify-center rounded-lg border border-[#e3e8f0] bg-white text-sm font-medium text-[#2458dc]" onClick={() => setNote('Password resets are handled by your account team. There is no public reset on this portal.')}>Reset your password</button>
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
      <footer className="flex flex-col gap-2 text-xs leading-[17px] text-[#67758c] lg:flex-row lg:justify-between">
        <p>© 2026 Citi Prime Brokerage</p>
        <p>Concept · Sample data</p>
      </footer>
    </div>
  )
}

export function PortalStatusPage({ title, body, action, to, icon = 'clock20', iconWell = 'bg-[#edf3ff]', workspace = 'client' }: { title: string; body: string; action: string; to: string; icon?: FigmaIconName; iconWell?: string; workspace?: 'client' | 'manager' }) {
  const [note, setNote] = useState('')
  const manager = workspace === 'manager'
  return (
    <div className="flex min-h-screen flex-col gap-6 bg-white p-6 lg:p-8">
      <header className="flex items-center justify-between gap-4">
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
      <div className="flex flex-1 items-center gap-10">
        <aside className="hidden h-full min-h-[520px] w-[552px] shrink-0 flex-col gap-8 rounded-2xl bg-[#101b3e] p-10 lg:flex">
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
        <div className="flex flex-1 items-center justify-center">
          <div className="flex w-full max-w-[420px] flex-col gap-6">
            <span className={`flex size-14 items-center justify-center rounded-2xl ${iconWell}`}><FigmaIcon name={icon} /></span>
            <div>
              <h2 className="font-display text-[32px] leading-[45px] font-semibold text-[#101b3e]">{title}</h2>
              <p className="mt-3 text-sm leading-5 text-[#67758c]">{body}</p>
            </div>
            {note && <p className="text-sm leading-5 text-[#67758c]">{note}</p>}
            <Link to={to} className="flex h-[52px] items-center justify-center rounded-lg bg-[#2458dc] text-sm font-medium text-white">{action}</Link>
          </div>
        </div>
      </div>
      <footer className="flex flex-col gap-2 text-xs leading-[17px] text-[#67758c] lg:flex-row lg:justify-between">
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
