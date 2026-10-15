import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { showExpiredLinkChrome } from '@/lib/expired-link-chrome'
import { AccessChecking, ExpiredLinkPage } from '@/pages/ExpiredLinkPage'
import { api } from '@/lib/api'
import { POST_CONSUME_PATH } from '@/lib/portal'

type AccessWindow = Window & { __citiAccessToken?: string }

let handoff = ''
const consumeTasks = new Map<string, Promise<boolean>>()

function peekStash(): string {
  return (window as AccessWindow).__citiAccessToken || ''
}

function claimToken(param: string | undefined): string {
  const holder = window as AccessWindow
  const stashed = holder.__citiAccessToken || ''
  if (holder.__citiAccessToken) delete holder.__citiAccessToken
  const token = (param || stashed || handoff).trim()
  if (token) handoff = token
  return token
}

function clearHandoff() {
  handoff = ''
}

function ensureNoReferrer() {
  const existing = document.querySelector('meta[name="referrer"]')
  if (existing) {
    existing.setAttribute('content', 'no-referrer')
    return
  }
  const meta = document.createElement('meta')
  meta.setAttribute('name', 'referrer')
  meta.setAttribute('content', 'no-referrer')
  document.head.appendChild(meta)
}

function consumeOnce(token: string): Promise<boolean> {
  const existing = consumeTasks.get(token)
  if (existing) return existing
  const task = api.consumeMagicLink(token)
    .then((body) => body.ok === true)
    .catch(() => false)
  consumeTasks.set(token, task)
  void task.finally(() => {
    consumeTasks.delete(token)
  })
  return task
}

export function MagicLinkPage() {
  const { token: param = '' } = useParams()
  const [phase, setPhase] = useState<'checking' | 'form'>(() => (param || peekStash() || handoff ? 'checking' : 'form'))

  ensureNoReferrer()

  useEffect(() => {
    ensureNoReferrer()
    const token = claimToken(param)
    if (param) window.history.replaceState(window.history.state, '', '/fsb')
    if (!token) return
    let live = true
    void consumeOnce(token).then((ok) => {
      clearHandoff()
      if (!live) return
      if (ok) {
        window.location.replace(POST_CONSUME_PATH)
        return
      }
      if (param) {
        window.location.replace('/fsb')
        return
      }
      setPhase('form')
    })
    return () => { live = false }
  }, [param])

  if (phase === 'checking') return <AccessChecking label="Checking your access link…" />
  showExpiredLinkChrome()
  return <ExpiredLinkPage />
}
