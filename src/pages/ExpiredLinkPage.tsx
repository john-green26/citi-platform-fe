import { useEffect, useLayoutEffect, useState, type ReactNode } from 'react'
import { api } from '@/lib/api'
import { holdExpiredLinkChrome, paintExpiredLinkChromeIfHeld, showExpiredLinkChrome } from '@/lib/expired-link-chrome'
import { ACCESS_LINK_EXPIRED, accessLinkRequestResult, EXPIRED_LINK_TITLE } from '@/lib/portal'

function useExpiredLinkChrome() {
  showExpiredLinkChrome()
  useLayoutEffect(() => holdExpiredLinkChrome(), [])
  useEffect(() => {
    const release = holdExpiredLinkChrome()
    const frame = requestAnimationFrame(() => paintExpiredLinkChromeIfHeld())
    return () => {
      cancelAnimationFrame(frame)
      release()
    }
  }, [])
}

function WhitePage({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-svh bg-white px-6 py-16 text-[#111]">
      <div className="mx-auto w-full max-w-md">
        {children}
      </div>
    </div>
  )
}

export function AccessChecking({ label }: { label: string }) {
  return (
    <WhitePage>
      <p className="text-sm leading-6">{label}</p>
    </WhitePage>
  )
}

export function ExpiredLinkPage() {
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState('')
  useExpiredLinkChrome()

  async function requestLink() {
    const address = email.trim()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) {
      setError('Enter an email address.')
      return
    }
    setBusy(true)
    setError('')
    try {
      const response = await api.requestMagicLink(address)
      setResult(accessLinkRequestResult(response.found === true, address))
    } catch {
      setResult('')
      setError('Unable to reach the account service. Try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <WhitePage>
      <title>{EXPIRED_LINK_TITLE}</title>
      <h1 className="text-2xl font-semibold">Expired Link</h1>
      <p className="mt-3 text-sm leading-6">{ACCESS_LINK_EXPIRED}</p>
      {result ? (
        <p className="mt-6 text-sm leading-6" role="status">{result}</p>
      ) : (
        <form className="mt-6 flex flex-col gap-4" onSubmit={(event) => { event.preventDefault(); void requestLink() }}>
          <label className="flex flex-col gap-2 text-sm font-medium">
            Email address
            <input className="h-11 rounded border border-[#ccc] px-3 font-normal" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
          </label>
          {error && <p className="text-sm" role="alert">{error}</p>}
          <button type="submit" className="h-11 rounded bg-[#111] text-sm font-medium text-white disabled:opacity-50" disabled={busy}>Next</button>
        </form>
      )}
    </WhitePage>
  )
}
