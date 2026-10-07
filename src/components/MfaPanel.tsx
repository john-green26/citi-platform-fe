import { useEffect, useRef, useState } from 'react'
import QRCode from 'qrcode'
import { ApiError, api, type MfaEnrolment, type MfaStatus } from '@/lib/api'
import { isTotpCode } from '@/lib/portal'
import { useWealth } from '@/wealth-context'

const QR_SIZE = 220

function EnrolmentQr({ value }: { value: string }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    const node = canvas.current
    if (!node || !value) return
    let live = true
    QRCode.toCanvas(node, value, { width: QR_SIZE, margin: 1, errorCorrectionLevel: 'M' })
      .catch(() => { if (live) setFailed(true) })
    return () => { live = false }
  }, [value])
  if (failed) return <p className="text-sm text-[#67758c]">The setup code could not be drawn. Enter the secret in your authenticator app.</p>
  return (
    <canvas
      ref={canvas}
      width={QR_SIZE}
      height={QR_SIZE}
      className="size-[220px] rounded-lg border border-[#e3e8f0] bg-white"
      role="img"
      aria-label="Authenticator setup code"
    />
  )
}

export function MfaPanel() {
  const { reload } = useWealth()
  const [status, setStatus] = useState<MfaStatus | null>(null)
  const [enrolment, setEnrolment] = useState<MfaEnrolment | null>(null)
  const [code, setCode] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    let live = true
    api.mfaStatus()
      .then((next) => { if (live) setStatus(next) })
      .catch((cause: unknown) => { if (live) setError(cause instanceof ApiError ? cause.message : 'Unable to load two-step verification.') })
      .finally(() => { if (live) setLoading(false) })
    return () => { live = false }
  }, [])

  async function enroll() {
    setBusy(true)
    setError('')
    setSuccess('')
    try {
      const next = await api.enrollMfa()
      setEnrolment(next)
      setStatus(next)
      setCode('')
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'Unable to start authenticator setup.')
    } finally {
      setBusy(false)
    }
  }

  async function verify() {
    if (!isTotpCode(code)) {
      setError('Enter the 6-digit code from your authenticator app.')
      return
    }
    setBusy(true)
    setError('')
    setSuccess('')
    try {
      const next = await api.verifyMfa(code)
      setStatus(next)
      setEnrolment(null)
      setCode('')
      setSuccess('Authenticator is on. The next sign-in asks for a code.')
      await reload()
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'Unable to confirm the code.')
    } finally {
      setBusy(false)
    }
  }

  async function disable() {
    if (!password) {
      setError('Enter your password.')
      return
    }
    if (!isTotpCode(code)) {
      setError('Enter the 6-digit code from your authenticator app.')
      return
    }
    setBusy(true)
    setError('')
    setSuccess('')
    try {
      const next = await api.disableMfa(password, code)
      setStatus(next)
      setCode('')
      setPassword('')
      setSuccess('Authenticator is off.')
      await reload()
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'Unable to turn off the authenticator.')
    } finally {
      setBusy(false)
    }
  }

  const enrolled = Boolean(status?.enrolled)
  return (
    <section className="mt-6 rounded-xl border border-[#e3e8f0] bg-white p-6">
      <h2 className="font-display text-xl">Authenticator app</h2>
      {loading && <p className="mt-2 text-sm text-[#67758c]">Loading two-step verification…</p>}
      {!loading && (
        <p className="mt-2 text-sm text-[#67758c]">{status?.reason ?? 'Add an authenticator app to ask for a 6-digit code at sign-in.'}</p>
      )}
      <p className="mt-3 text-sm font-medium">{enrolled ? 'On' : status?.pending ? 'Waiting for a code' : 'Off'}</p>
      {success && <p className="mt-3 text-sm text-[#16816b]" role="status">{success}</p>}
      {error && <p className="mt-3 text-sm text-[#896b24]" role="alert">{error}</p>}
      {!loading && !enrolled && !enrolment && (
        <button type="button" className="mt-4 inline-flex h-11 items-center rounded-lg bg-[#2458dc] px-4 text-sm font-medium text-white disabled:opacity-50" disabled={busy} onClick={() => void enroll()}>
          {busy ? 'Starting…' : status?.pending ? 'Show a new setup code' : 'Set up authenticator'}
        </button>
      )}
      {enrolment && !enrolled && (
        <form className="mt-4 grid max-w-xl gap-3" onSubmit={(event) => { event.preventDefault(); void verify() }}>
          <p className="text-sm text-[#67758c]">Add this account in your authenticator app, then enter the current 6-digit code. Sign-in does not change until the code is confirmed.</p>
          <p className="text-sm"><span className="text-[#67758c]">Account</span> {enrolment.account}</p>
          <p className="break-all text-sm"><span className="text-[#67758c]">Secret</span> {enrolment.secret}</p>
          <p className="break-all text-xs text-[#67758c]">{enrolment.otpauth}</p>
          <EnrolmentQr value={enrolment.otpauth} />
          <label className="text-sm font-medium">
            6-digit code
            <input className="mt-2 h-12 w-full rounded-lg border border-[#e3e8f0] px-3 font-normal outline-none focus:border-[#2458dc]" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))} />
          </label>
          <button type="submit" className="inline-flex h-11 w-fit items-center rounded-lg bg-[#2458dc] px-4 text-sm font-medium text-white disabled:opacity-50" disabled={busy}>
            {busy ? 'Checking…' : 'Confirm code'}
          </button>
        </form>
      )}
      {enrolled && (
        <form className="mt-4 grid max-w-xl gap-3" onSubmit={(event) => { event.preventDefault(); void disable() }}>
          <p className="text-sm text-[#67758c]">Turning this off needs your password and a current code.</p>
          <label className="text-sm font-medium">
            Password
            <input className="mt-2 h-12 w-full rounded-lg border border-[#e3e8f0] px-3 font-normal outline-none focus:border-[#2458dc]" type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} />
          </label>
          <label className="text-sm font-medium">
            6-digit code
            <input className="mt-2 h-12 w-full rounded-lg border border-[#e3e8f0] px-3 font-normal outline-none focus:border-[#2458dc]" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))} />
          </label>
          <button type="submit" className="inline-flex h-11 w-fit items-center rounded-lg border border-[#e3e8f0] px-4 text-sm font-medium text-[#2458dc] disabled:opacity-50" disabled={busy}>
            {busy ? 'Turning off…' : 'Turn off authenticator'}
          </button>
        </form>
      )}
    </section>
  )
}
