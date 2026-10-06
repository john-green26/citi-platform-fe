import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { api, ApiError, type Account, type Banking, type Bootstrap, type DocumentDetail, type FundingResult } from '@/lib/api'

export type Overlay =
  | { type: 'none' }
  | { type: 'search' }
  | { type: 'notifications' }
  | { type: 'account-menu' }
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

type WealthValue = {
  data: Bootstrap | null
  auth: AuthState
  loading: boolean
  error: string
  overlay: Overlay
  setOverlay: (overlay: Overlay) => void
  close: () => void
  reload: () => Promise<void>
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

const WealthContext = createContext<WealthValue | null>(null)

export function WealthProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<Bootstrap | null>(null)
  const [auth, setAuth] = useState<AuthState>('loading')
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

  const reload = useCallback(async () => {
    setError('')
    try {
      const next = await api.bootstrap()
      setData(next)
      setDraft(next.account)
      setBankDraft(next.banking)
      setAuth('ready')
    } catch (cause) {
      const status = cause instanceof ApiError ? cause.status : 0
      if (status === 401) {
        setData(null)
        setDraft(null)
        setBankDraft(null)
        setAuth('anonymous')
        setError('')
      } else {
        setError(cause instanceof Error ? cause.message : 'Unable to load your account.')
        setAuth((current) => (current === 'ready' ? 'ready' : 'error'))
      }
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void reload()
  }, [reload])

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

  const value = useMemo<WealthValue>(() => ({
    data,
    auth,
    loading,
    error,
    overlay,
    setOverlay,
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
    openDocument: async (slug) => {
      setBusy(true)
      setActionError('')
      try {
        const detail = await api.document(slug)
        setDocument(detail)
        setOverlay({ type: 'document', slug })
      } catch (cause) {
        setActionError(cause instanceof Error ? cause.message : 'Unable to open the document.')
      } finally {
        setBusy(false)
      }
    },
    saveProfile: async () => {
      if (!draft) return
      setBusy(true)
      setActionError('')
      try {
        const result = await api.updateAccount(draft)
        setOverlay({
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
        setOverlay({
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
      if (data?.session.role !== 'ADMIN') {
        setActionError('Your account team records deposits. Client accounts cannot submit them.')
        setOverlay({ type: 'review-deposit' })
        return
      }
      setOverlay({ type: 'processing', kind: 'deposit' })
      setBusy(true)
      setActionError('')
      try {
        const result = await api.deposit(depositAmount)
        setOverlay({ type: 'deposit-success', result })
        await reload()
      } catch (cause) {
        setActionError(fundingError(cause, 'Unable to submit the deposit.'))
        setOverlay({ type: 'review-deposit' })
      } finally {
        setBusy(false)
      }
    },
    submitWithdrawal: async () => {
      if (data?.session.role !== 'ADMIN') {
        setActionError('Your account team records withdrawals. Client accounts cannot submit them.')
        setOverlay({ type: 'review-withdrawal' })
        return
      }
      setOverlay({ type: 'processing', kind: 'withdrawal' })
      setBusy(true)
      setActionError('')
      try {
        const result = await api.withdraw(withdrawAmount)
        setOverlay({ type: 'withdrawal-success', result })
        await reload()
      } catch (cause) {
        const code = cause instanceof ApiError ? cause.code : undefined
        setActionError(fundingError(cause, 'Unable to submit the withdrawal.'))
        setOverlay(code === 'INSUFFICIENT_CASH' ? { type: 'insufficient' } : { type: 'review-withdrawal' })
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
      try {
        await api.logout()
      } catch (cause) {
        const status = cause instanceof ApiError ? cause.status : 0
        if (status !== 401) return false
      }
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
  }), [actionError, auth, bankDraft, busy, data, depositAmount, document, draft, error, loading, overlay, reload, withdrawAmount])

  return <WealthContext.Provider value={value}>{children}</WealthContext.Provider>
}

function fundingError(cause: unknown, fallback: string) {
  if (cause instanceof ApiError && cause.status === 403) return 'Your account team records this transfer. Client accounts cannot submit it.'
  return cause instanceof Error ? cause.message : fallback
}

export function useWealth() {
  const value = useContext(WealthContext)
  if (!value) throw new Error('useWealth must be used within WealthProvider')
  return value
}
