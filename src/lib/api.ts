import { asHeldBond, asHeldStock, asInvestment, attachmentFilename, buildListQuery, httpFailureMessage, INACTIVE_ACCOUNT, isHttpSuccess, isPdfPayload, LIST_LIMIT, readList, sessionAccess, type InvestmentRecord, type ListShape, type ProductActivityLine, type ProductHoldingLine } from '@/lib/portal'

export function noteInactiveAccount(status: number, message: string | undefined): void {
  if (status !== 401 || message !== INACTIVE_ACCOUNT) return
  try {
    sessionStorage.setItem('citi-inactive-message', INACTIVE_ACCOUNT)
  } catch {
    /* storage can be unavailable */
  }
  window.dispatchEvent(new Event('citi-inactive'))
}

export type Summary = {
  currentBalance: number
  activelyInvested: number
  growthToDate: number
  projectedReturns: number
  availableCash: number
}

export type Account = {
  accountId: string
  title: string
  firstName: string
  lastName: string
  displayName: string
  shortName: string
  initials: string
  email: string
  pendingEmail?: string
  homePhone: string
  mobilePhone: string
  countryCode: string
  houseNumber: string
  street: string
  town: string
  postcode: string
  country: string
  membership: string
  accountType: string
  baseCurrency: string
  status: string
  role: 'CLIENT' | 'ADMIN'
  dateOfBirth: string
  summary: Summary
  titles: string[]
  countries: string[]
  currencies: string[]
}

export type Banking = {
  bankName: string
  accountHolder: string
  accountNumberMasked: string
  sortCodeMasked: string
  currency: string
  currencies: string[]
}

export type Investment = {
  key: string
  name: string
  category: string
  mask: string
  accountLabel: string
  invested: number
  currentValue: number
  weight: number
  portfolioShare: number
  bucket: string
  profit: number
  profitLabel: string
  status: string
  holdings?: ProductHoldingLine[]
  activity?: ProductActivityLine[]
  holdingTotal?: number
}

export type Point = { label: string; value: number }

export type Allocation = {
  key: string
  label: string
  value: number
  share: number
  color: string
  detailLabel: string
  detailValue: number
}

export type Portfolio = {
  summary: Summary
  investments: Investment[]
  allocation: Allocation[]
  allocationScope?: string
  performance: Record<'1M' | '6M' | 'YTD', Point[]>
  cashAccount: { label: string; mask: string; availableCash: number }
}

export type Transaction = {
  reference: string
  title: string
  account: string
  investment: string
  dateLabel: string
  status: string
  amount: number
  method: string
  icon: string
  recent: boolean
  deposit: boolean
  funding: boolean
}

export type DocumentSummary = {
  slug: string
  title: string
  subtitle: string
  category: string
}

export type DocumentDetail = DocumentSummary & {
  eyebrow: string
  period: string
  holderLabel: string
  holder: string
  membershipLabel: string
  membership: string
  currentBalance: number
  activelyInvested: number
  growthToDate: number
  disclaimer: string
}

export type Notifications = {
  unread: number
  emptyCopy: string
  items: { key: string; title: string; body: string; read: boolean; href: string }[]
}

export type MfaStatus = {
  enrolled: boolean
  enforced: boolean
  available: boolean
  pending?: boolean
  method?: 'totp'
  reason: string
}

export type MfaEnrolment = MfaStatus & {
  issuer: string
  account: string
  secret: string
  otpauth: string
  digits: number
  period: number
}

export type LoginResult =
  | { signedIn: true; role: 'CLIENT' | 'ADMIN'; mfaRequired?: false }
  | { signedIn: false; mfaRequired: true; method?: string; challenge: string; message?: string }

export type ResetCheck = {
  valid: true
  email: string
  expiresAt: string
  mfaRequired: boolean
}

export type KycDocument = {
  documentId: string
  kind: string
  kindLabel: string
  fileName: string
  mimeType: string
  size: number
  status: string
  reason: string
  uploadedAt: string
  decidedAt: string
  href: string
}

export type KycOverview = {
  status: string
  decidedAt: string
  reason: string
  submittedAt: string
  documentCount: number
  pendingCount: number
  requirements: { key: string; label: string; status: string }[]
  documents: KycDocument[]
}

export type FundingRequest = {
  reference: string
  type: string
  title: string
  amount: number
  direction: string
  investment: string
  status: string
  note: string
  dateLabel: string
}

export function unreachableServiceMessage(cause: unknown): string {
  const detail = cause instanceof Error ? cause.message : 'request failed'
  return `Unable to reach the account service at ${apiBase()} (${detail}).`
}

export type Bootstrap = {
  session: { signedIn: boolean; recognized?: boolean; passwordUpdated: boolean; role: 'CLIENT' | 'ADMIN'; mfa?: MfaStatus }
  account: Account
  banking: Banking
  portfolio: Portfolio
  transactions: Transaction[]
  documents: DocumentSummary[]
  notifications: Notifications
}

export type FundingResult = {
  status: string
  reference: string
  amount: number
  method: string
  account: string
  cashAfter: number
  destination?: string
  message?: string
}

export class ApiError extends Error {
  status: number
  code?: string
  availableCash?: number
  recognized?: boolean

  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

export function apiBase(): string {
  const configured = import.meta.env.VITE_API_URL as string | undefined
  if (import.meta.env.DEV && !configured) return '/api'
  const fallback = `http://${window.location.hostname}:4318/api`
  if (!configured) return fallback
  try {
    const url = new URL(configured)
    if (url.hostname === '127.0.0.1' || url.hostname === 'localhost') {
      url.hostname = window.location.hostname
    }
    return url.toString().replace(/\/$/, '')
  } catch {
    return fallback
  }
}

async function request<T>(path: string, init?: RequestInit, kind: 'sign-in' | 'general' = 'general'): Promise<T> {
  const response = await fetch(`${apiBase()}${path}`, {
    ...init,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  })
  const body = (await response.json().catch(() => ({}))) as {
    message?: string | string[]
    code?: string
    availableCash?: number
    recognized?: boolean
    session?: { signedIn?: boolean; recognized?: boolean }
  }
  if (!isHttpSuccess(response.status)) {
    const message = Array.isArray(body.message) ? body.message.join(' ') : body.message
    noteInactiveAccount(response.status, message)
    const error = new ApiError(httpFailureMessage(response.status, message, kind), response.status)
    error.code = body.code
    error.availableCash = body.availableCash
    error.recognized = sessionAccess(body).recognized
    throw error
  }
  return body as T
}

export type RecordList<T> = {
  items: T[]
  total: number | null
  shape: ListShape
  limit: number
  skip: number
}

async function loadList<T>(path: string, extra: string, skip: number, shape: ListShape, map: (row: unknown) => T | null): Promise<RecordList<T>> {
  const query = buildListQuery({ extra, limit: LIST_LIMIT, skip, shape })
  const body = await request<unknown>(`${path}?${query}`)
  const list = readList<unknown>(body)
  return {
    items: list.items.map(map).filter((row): row is T => row != null),
    total: list.total,
    shape: list.shape,
    limit: LIST_LIMIT,
    skip: Math.max(0, skip),
  }
}

async function readFailure(response: Response, kind: 'sign-in' | 'general' = 'general'): Promise<never> {
  const body = (await response.json().catch(() => ({}))) as {
    message?: string | string[]
    code?: string
    availableCash?: number
    recognized?: boolean
    session?: { signedIn?: boolean; recognized?: boolean }
  }
  const message = Array.isArray(body.message) ? body.message.join(' ') : body.message
  noteInactiveAccount(response.status, message)
  const error = new ApiError(httpFailureMessage(response.status, message, kind), response.status)
  error.code = body.code
  error.availableCash = body.availableCash
  error.recognized = sessionAccess(body).recognized
  throw error
}

function saveBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  URL.revokeObjectURL(url)
}

async function download(path: string, fallbackName: string, expectPdf: boolean): Promise<void> {
  const response = await fetch(`${apiBase()}${path}`, { credentials: 'include' })
  if (!isHttpSuccess(response.status)) await readFailure(response)
  const bytes = new Uint8Array(await response.arrayBuffer())
  const type = response.headers.get('content-type') ?? ''
  if (expectPdf && !isPdfPayload(type, bytes)) {
    throw new ApiError('The account service did not return a PDF.', response.status)
  }
  const filename = attachmentFilename(response.headers.get('content-disposition'), fallbackName)
  saveBlob(new Blob([bytes], { type: type || (expectPdf ? 'application/pdf' : 'application/octet-stream') }), filename)
}

export const api = {
  login: (email: string, password: string) =>
    request<LoginResult>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }, 'sign-in'),
  loginMfa: (challenge: string, code: string) =>
    request<{ signedIn: boolean; role: 'CLIENT' | 'ADMIN' }>('/auth/login/mfa', {
      method: 'POST',
      body: JSON.stringify({ challenge, code }),
    }, 'sign-in'),
  validateReset: (token: string) => request<ResetCheck>(`/auth/reset-password/${encodeURIComponent(token)}`),
  resetPassword: (body: { token: string; password: string; confirm: string; code?: string }) =>
    request<{ status: string }>('/auth/reset-password', { method: 'POST', body: JSON.stringify(body) }),
  enrollMfa: () => request<MfaEnrolment>('/auth/mfa/enroll', { method: 'POST', body: JSON.stringify({}) }),
  verifyMfa: (code: string) => request<MfaStatus>('/auth/mfa/verify', { method: 'POST', body: JSON.stringify({ code }) }),
  disableMfa: (password: string, code: string) =>
    request<MfaStatus>('/auth/mfa/disable', { method: 'POST', body: JSON.stringify({ password, code }) }),
  kyc: () => request<KycOverview>('/kyc'),
  uploadKyc: async (kind: string, file: File) => {
    const body = new FormData()
    body.set('kind', kind)
    body.set('file', file)
    const response = await fetch(`${apiBase()}/kyc/documents`, { method: 'POST', credentials: 'include', body })
    if (!isHttpSuccess(response.status)) await readFailure(response)
    return response.json() as Promise<{ status: string; reference: string; document: KycDocument; kyc: KycOverview }>
  },
  downloadPdf: (path: string, fallbackName: string) => download(path, fallbackName, true),
  downloadAttachment: (path: string, fallbackName: string) => download(path, fallbackName, false),
  fundingRequests: () => request<FundingRequest[]>('/funding/requests'),
  requestFunding: (type: 'DEPOSIT' | 'WITHDRAWAL', amount: number) =>
    request<FundingResult>('/funding/requests', { method: 'POST', body: JSON.stringify({ type, amount }) }),
  requestAllocation: (key: string, amount: number, direction: 'in' | 'out') =>
    request<FundingResult>('/allocations/requests', { method: 'POST', body: JSON.stringify({ key, amount, direction }) }),
  cancelFundingRequest: (reference: string) =>
    request<{ status: string; reference: string }>(`/funding/requests/${encodeURIComponent(reference)}/cancel`, { method: 'POST', body: JSON.stringify({}) }),
  investments: (skip = 0, shape: ListShape = 'array') =>
    loadList<InvestmentRecord>('/investments', '', skip, shape, asInvestment),
  investment: async (id: string) => {
    const body = await request<unknown>(`/investments/${encodeURIComponent(id)}`)
    const row = asInvestment(body)
    if (!row) throw new ApiError('Investment not found', 404)
    return row
  },
  bondHolding: async (id: string) => {
    const body = await request<unknown>(`/bonds/${encodeURIComponent(id)}`)
    const row = asHeldBond(body)
    return row ? { ...row, id } : null
  },
  stockHolding: async (id: string) => {
    const body = await request<unknown>(`/stocks/${encodeURIComponent(id)}`)
    const row = asHeldStock(body)
    return row ? { ...row, id } : null
  },
  transactions: (skip = 0, shape: ListShape = 'array') =>
    loadList<Transaction>('/transactions', '', skip, shape, (row) => (row && typeof row === 'object' ? row as Transaction : null)),
  transaction: (reference: string) => request<Transaction>(`/transactions/${encodeURIComponent(reference)}`),
  bootstrap: () => request<Bootstrap>('/bootstrap'),
  forgotPassword: (email: string) =>
    request<{ sent: boolean; expiresInMinutes?: number }>('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    }),
  consumeMagicLink: (token: string) =>
    request<{ ok: true; role: 'CLIENT' | 'ADMIN' }>('/auth/magic/consume', {
      method: 'POST',
      body: JSON.stringify({ token }),
      referrerPolicy: 'no-referrer',
    }),
  requestMagicLink: (email: string) =>
    request<{ found: boolean }>('/auth/magic/request', {
      method: 'POST',
      body: JSON.stringify({ email }),
      referrerPolicy: 'no-referrer',
    }),
  mfaStatus: () => request<MfaStatus>('/auth/mfa'),
  updateAccount: (body: Partial<Account>) =>
    request<{ status: string; reference: string; emailStatus?: 'unchanged' | 'verification-sent'; account: Account }>('/account', {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),
  confirmEmail: (token: string) =>
    request<{ status: string; email: string }>('/auth/email/confirm', {
      method: 'POST',
      body: JSON.stringify({ token }),
    }),
  revokeOtherSessions: () =>
    request<{ revoked: number }>('/auth/sessions/revoke-others', {
      method: 'POST',
      body: JSON.stringify({}),
    }),
  updateBanking: (body: Partial<Banking>) =>
    request<{ status: string; reference: string; banking: Banking }>('/banking', {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),
  deposit: (amount: number) =>
    request<FundingResult>('/funding/deposits', { method: 'POST', body: JSON.stringify({ amount }) }),
  withdraw: (amount: number) =>
    request<FundingResult>('/funding/withdrawals', { method: 'POST', body: JSON.stringify({ amount }) }),
  document: (slug: string) => request<DocumentDetail>(`/documents/${slug}`),
  readNotifications: () => request<Notifications>('/notifications/read', { method: 'POST' }),
  transfer: (key: string, amount: number, direction: 'in' | 'out') =>
    request<FundingResult>(`/investments/${key}/transfers`, {
      method: 'POST',
      body: JSON.stringify({ amount, direction }),
    }),
  password: (password: string, confirm: string) =>
    request<{ status: string; reference: string }>('/security/password', {
      method: 'POST',
      body: JSON.stringify({ password, confirm }),
    }),
  logout: () => request<{ signedIn: boolean }>('/auth/logout', { method: 'POST' }),
}
