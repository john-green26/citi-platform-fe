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
  illustrative: number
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
  session: { signedIn: boolean; passwordUpdated: boolean }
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

const API = import.meta.env.VITE_API_URL ?? 'http://127.0.0.1:4318/api'

export class ApiError extends Error {
  code?: string
  availableCash?: number
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API}${path}`, {
    ...init,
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
    const error = new ApiError(message || 'Something went wrong. Please try again.')
    error.code = body.code
    error.availableCash = body.availableCash
    throw error
  }
  return body as T
}

export const api = {
  bootstrap: (scenario: 'funded' | 'empty') =>
    request<Bootstrap>(`/bootstrap?scenario=${scenario}`),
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
  password: (password: string, confirm: string) =>
    request<{ status: string; reference: string; note: string }>('/security/password', {
      method: 'POST',
      body: JSON.stringify({ password, confirm }),
    }),
  logout: () => request<{ signedIn: boolean }>('/session/logout', { method: 'POST' }),
  resume: () => request<{ signedIn: boolean }>('/session/resume', { method: 'POST' }),
}
