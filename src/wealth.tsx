import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { WealthContext } from '@/wealth-context'
import { api, ApiError, unreachableServiceMessage, type Account, type Banking, type Bootstrap, type DocumentDetail, type FundingResult } from '@/lib/api'
import { sessionAccess } from '@/lib/portal'

export type Overlay =
  | { type: 'none' }
  | { type: 'search' }
  | { type: 'notifications' }
  | { type: 'logout' }
  | { type: 'mobile-nav' }
  | { type: 'allocation'; key: string }
  | { type: 'transaction'; reference: string }
  | { type: 'performance' }
  | { type: 'document'; slug: string }
  | { type: 'choose-deposit' }
  | { type: 'choose-withdrawal' }
  | { type: 'cash-account' }
  | { type: 'title' }
  | { type: 'country' }
  | { type: 'currency' }
  | { type: 'review-deposit' }
  | { type: 'review-withdrawal' }
  | { type: 'processing'; kind: 'deposit' | 'withdrawal' }
  | { type: 'deposit-success'; result: FundingResult }
  | { type: 'withdrawal-success'; result: FundingResult }
  | { type: 'saved'; title: string; body: string; reference: string }
  | { type: 'insufficient' }
  | { type: 'bank-transfer' }
  | { type: 'export' }
  | { type: 'upload' }
  | { type: 'sessions' }

export type AuthState = 'loading' | 'anonymous' | 'ready' | 'error'

export type SessionCheck =
  | { status: 'ready'; signedIn: boolean; role: 'CLIENT' | 'ADMIN'; recognized: boolean }
  | { status: 'anonymous'; recognized: boolean }
  | { status: 'error' }
  | { status: 'stale' }

export type WealthValue = {
  data: Bootstrap | null
  auth: AuthState
  recognized: boolean
  loading: boolean
  error: string
  overlay: Overlay
  setOverlay: (overlay: Overlay) => void
  restoreFocus: () => void
  close: () => void
  reload: () => Promise<SessionCheck>
  depositAmount: number
  withdrawAmount: number
  setDepositAmount: (amount: number) => void
  setWithdrawAmount: (amount: number) => void
  draft: Account | null
  setDraft: (account: Account) => void
  bankDraft: Banking | null
  setBankDraft: (banking: Banking) => void
  document: DocumentDetail | null
  openDocument: (slug: string) => Promise<void>
  saveProfile: () => Promise<void>
  saveBanking: () => Promise<void>
  submitDeposit: () => Promise<void>
  submitWithdrawal: () => Promise<void>
  markRead: () => Promise<void>
  logout: () => Promise<boolean>
  busy: boolean
  actionError: string
}

export function WealthProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<Bootstrap | null>(null)
  const [auth, setAuth] = useState<AuthState>('loading')
  const [recognized, setRecognized] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [overlay, setOverlay] = useState<Overlay>({ type: 'none' })
  const [depositAmount, setDepositAmount] = useState(0)
  const [withdrawAmount, setWithdrawAmount] = useState(0)
  const [draft, setDraft] = useState<Account | null>(null)
  const [bankDraft, setBankDraft] = useState<Banking | null>(null)
  const [document, setDocument] = useState<DocumentDetail | null>(null)
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState('')
  const focusTrigger = useRef<HTMLElement | null>(null)
  const bootstrapSeq = useRef(0)

  const rememberTrigger = useCallback(() => {
    if (focusTrigger.current) return
    const active = globalThis.document.activeElement
    if (active instanceof HTMLElement && active !== globalThis.document.body) focusTrigger.current = active
  }, [])

  const openOverlay = useCallback((next: Overlay) => {
    if (next.type !== 'none') rememberTrigger()
    setOverlay(next)
  }, [rememberTrigger])

  const restoreFocus = useCallback(() => {
    const target = focusTrigger.current
    focusTrigger.current = null
    target?.focus()
  }, [])

  const reload = useCallback(async (): Promise<SessionCheck> => {
    const seq = ++bootstrapSeq.current
    try {
      const next = await api.bootstrap()
      if (seq !== bootstrapSeq.current) return { status: 'stale' }
      const access = sessionAccess(next)
      if (!access.signedIn) {
        setError('')
        setData(null)
        setDraft(null)
        setBankDraft(null)
        setAuth('anonymous')
        setRecognized(access.recognized)
        return { status: 'anonymous', recognized: access.recognized }
      }
      setError('')
      setData(next)
      setDraft(next.account)
      setBankDraft(next.banking)
      setAuth('ready')
      setRecognized(access.recognized)
      return { status: 'ready', signedIn: true, role: next.session.role, recognized: access.recognized }
    } catch (cause) {
      if (seq !== bootstrapSeq.current) return { status: 'stale' }
      const status = cause instanceof ApiError ? cause.status : 0
      if (status === 401) {
        const browserRecognized = cause instanceof ApiError && cause.recognized === true
        setData(null)
        setDraft(null)
        setBankDraft(null)
        setAuth('anonymous')
        setError('')
        setRecognized(browserRecognized)
        return { status: 'anonymous', recognized: browserRecognized }
      }
      setError(cause instanceof ApiError ? cause.message : unreachableServiceMessage(cause))
      setAuth((current) => (current === 'ready' ? 'ready' : 'error'))
      return { status: 'error' }
    } finally {
      if (seq === bootstrapSeq.current) setLoading(false)
    }
  }, [])

  useEffect(() => {
    const seq = ++bootstrapSeq.current
    let live = true
    void api.bootstrap()
      .then((next) => {
        if (!live || seq !== bootstrapSeq.current) return
        const access = sessionAccess(next)
        if (!access.signedIn) {
          setError('')
          setData(null)
          setDraft(null)
          setBankDraft(null)
          setAuth('anonymous')
          setRecognized(access.recognized)
          setLoading(false)
          return
        }
        setError('')
        setData(next)
        setDraft(next.account)
        setBankDraft(next.banking)
        setAuth('ready')
        setRecognized(access.recognized)
        setLoading(false)
      })
      .catch((cause: unknown) => {
        if (!live || seq !== bootstrapSeq.current) return
        const status = cause instanceof ApiError ? cause.status : 0
        if (status === 401) {
          setData(null)
          setDraft(null)
          setBankDraft(null)
          setAuth('anonymous')
          setError('')
          setRecognized(cause instanceof ApiError && cause.recognized === true)
        } else {
          setError(cause instanceof ApiError ? cause.message : unreachableServiceMessage(cause))
          setAuth('error')
        }
        setLoading(false)
      })
    return () => { live = false }
  }, [])

  useEffect(() => {
    const onInactive = () => {
      setData(null)
      setDraft(null)
      setBankDraft(null)
      setAuth('anonymous')
      setError('')
      setOverlay({ type: 'none' })
      setActionError('')
    }
    window.addEventListener('citi-inactive', onInactive)
    return () => window.removeEventListener('citi-inactive', onInactive)
  }, [])

  const close = () => setOverlay({ type: 'none' })

  const openDocument = useCallback(async (slug: string) => {
    rememberTrigger()
    setBusy(true)
    setActionError('')
    try {
      const detail = await api.document(slug)
      setDocument(detail)
      openOverlay({ type: 'document', slug })
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : 'Unable to open the document.')
    } finally {
      setBusy(false)
    }
  }, [openOverlay, rememberTrigger])

  const value = useMemo<WealthValue>(() => ({
    data,
    auth,
    recognized,
    loading,
    error,
    overlay,
    setOverlay: openOverlay,
    restoreFocus,
    close,
    reload,
    depositAmount,
    withdrawAmount,
    setDepositAmount,
    setWithdrawAmount,
    draft,
    setDraft,
    bankDraft,
    setBankDraft,
    document,
    busy,
    actionError,
    openDocument,
    saveProfile: async () => {
      if (!draft) return
      setBusy(true)
      setActionError('')
      try {
        const { email: _loginEmail, ...profile } = draft
        void _loginEmail
        const result = await api.updateAccount(profile)
        openOverlay({
          type: 'saved',
          title: 'Changes saved',
          body: 'Your updated details are saved on your account.',
          reference: result.reference,
        })
        await reload()
      } catch (cause) {
        setActionError(cause instanceof Error ? cause.message : 'Unable to save changes.')
      } finally {
        setBusy(false)
      }
    },
    saveBanking: async () => {
      if (!bankDraft) return
      setBusy(true)
      setActionError('')
      try {
        const result = await api.updateBanking(bankDraft)
        openOverlay({
          type: 'saved',
          title: 'Banking details saved',
          body: 'Your linked account details have been saved.',
          reference: result.reference,
        })
        await reload()
      } catch (cause) {
        setActionError(cause instanceof Error ? cause.message : 'Unable to save banking details.')
      } finally {
        setBusy(false)
      }
    },
    submitDeposit: async () => {
      if (data?.session.role !== 'ADMIN') return
      openOverlay({ type: 'processing', kind: 'deposit' })
      setBusy(true)
      setActionError('')
      try {
        const result = await api.deposit(depositAmount)
        openOverlay({ type: 'deposit-success', result })
        await reload()
      } catch (cause) {
        setActionError(fundingError(cause, 'Unable to submit the deposit.'))
        openOverlay({ type: 'review-deposit' })
      } finally {
        setBusy(false)
      }
    },
    submitWithdrawal: async () => {
      if (data?.session.role !== 'ADMIN') return
      openOverlay({ type: 'processing', kind: 'withdrawal' })
      setBusy(true)
      setActionError('')
      try {
        const result = await api.withdraw(withdrawAmount)
        openOverlay({ type: 'withdrawal-success', result })
        await reload()
      } catch (cause) {
        const code = cause instanceof ApiError ? cause.code : undefined
        setActionError(fundingError(cause, 'Unable to submit the withdrawal.'))
        openOverlay(code === 'INSUFFICIENT_CASH' ? { type: 'insufficient' } : { type: 'review-withdrawal' })
      } finally {
        setBusy(false)
      }
    },
    markRead: async () => {
      setActionError('')
      try {
        const notifications = await api.readNotifications()
        setData((current) => (current ? { ...current, notifications } : current))
      } catch (cause) {
        setActionError(cause instanceof Error ? cause.message : 'Unable to update notifications.')
      }
    },
    logout: async () => {
      const to = data?.session.role === 'ADMIN' ? '/admin/signed-out' : '/signed-out'
      try {
        await api.logout()
      } catch (cause) {
        const status = cause instanceof ApiError ? cause.status : 0
        if (status !== 401) return false
      }
      sessionStorage.setItem('citi-after-sign-out', to)
      sessionStorage.removeItem('citi-had-session')
      sessionStorage.removeItem('citi-workspace')
      setData(null)
      setDraft(null)
      setBankDraft(null)
      setAuth('anonymous')
      setOverlay({ type: 'none' })
      setActionError('')
      return true
    },
  }), [actionError, auth, bankDraft, busy, data, depositAmount, document, draft, error, loading, openDocument, openOverlay, overlay, recognized, reload, restoreFocus, withdrawAmount])

  return <WealthContext.Provider value={value}>{children}</WealthContext.Provider>
}

function fundingError(cause: unknown, fallback: string) {
  return cause instanceof Error ? cause.message : fallback
}
