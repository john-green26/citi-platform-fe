import { INACTIVE_ACCOUNT } from '@/lib/portal'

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
  profit: number
  profitLabel: string
  status: string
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

export type Bootstrap = {
  session: { signedIn: boolean; passwordUpdated: boolean; role: 'CLIENT' | 'ADMIN' }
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
}

export class ApiError extends Error {
  status: number
  code?: string
  availableCash?: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

function apiBase(): string {
  const configured = import.meta.env.VITE_API_URL as string | undefined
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

async function request<T>(path: string, init?: RequestInit): Promise<T> {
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
  }
  if (!response.ok) {
    const message = Array.isArray(body.message) ? body.message.join(' ') : body.message
    noteInactiveAccount(response.status, message)
    const error = new ApiError(message || 'Something went wrong. Please try again.', response.status)
    error.code = body.code
    error.availableCash = body.availableCash
    throw error
  }
  return body as T
}

export const api = {
  login: (email: string, password: string) =>
    request<{ signedIn: boolean; role: 'CLIENT' | 'ADMIN' }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  bootstrap: () => request<Bootstrap>('/bootstrap'),
  updateAccount: (body: Partial<Account>) =>
    request<{ status: string; reference: string; account: Account }>('/account', {
      method: 'PATCH',
      body: JSON.stringify(body),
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
