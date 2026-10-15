import { ApiError, noteInactiveAccount, type DocumentSummary, type KycOverview, type MfaStatus } from '@/lib/api'
import { buildListQuery, httpFailureMessage, isHttpSuccess, LIST_LIMIT, readList, type ListShape } from '@/lib/portal'

export type Page<T> = { items: T[]; page: number; pageSize: number; total: number }

export type KycSubmission = {
  slug: string
  title: string
  subtitle: string
  category: string
  period: string
}

export type ClientRow = {
  accountId: string
  role: 'CLIENT' | 'ADMIN'
  displayName: string
  firstName: string
  lastName: string
  email: string
  status: string
  availableCash: number
  dateOfBirth?: string
  summary: { currentBalance: number; activelyInvested: number; availableCash: number; growthToDate: number }
}

export type AdminTransaction = {
  transactionId: string
  reference: string
  clientId: string
  clientName: string
  type: string
  amount: number
  currency: string
  status: string
  description: string
  notes: string
  dateLabel: string
  createdBy: string
  updatedBy: string
}

export type AdminInvestment = {
  investmentId: string
  key?: string
  clientId: string
  name: string
  description: string
  type: string
  amount: number
  units: number
  status: string
  currency: string
  investmentDate: string
  maturityDate: string
}

export type Bond = {
  bondId: string
  name: string
  code: string
  issuer: string
  description: string
  faceValue: number
  minimumInvestment: number
  couponRate: number
  status: string
  currency: string
  totalAvailableUnits: number
  remainingUnits: number
  issueDate: string
  maturityDate: string
}

export type Stock = {
  stockId: string
  symbol: string
  companyName: string
  description: string
  exchange: string
  sector: string
  currentPrice: number
  currency: string
  status: string
  availableQuantity: number
}

export type Holding = {
  holdingId: string
  clientId: string
  bondId?: string
  stockId?: string
  units: number
  amount: number
  status: string
}

export type Summary = {
  totalClients: number
  totalAssets: number
  totalInvestments: number
  totalTransactions: number
  pendingTransactions: number
  activeBonds: number
  activeStocks: number
  portfolioSummary: { availableCash: number; activelyInvested: number; currentBalance: number }
  recentTransactions: AdminTransaction[]
  recentClients: ClientRow[]
  recentInvestments: AdminInvestment[]
  pendingActions: AdminTransaction[]
  activity: { label: string; value: number }[]
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${apiBase()}${path}`, {
    ...init,
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
  })
  const body = (await response.json().catch(() => ({}))) as { message?: string | string[] }
  if (!isHttpSuccess(response.status)) {
    const message = Array.isArray(body.message) ? body.message.join(' ') : body.message
    noteInactiveAccount(response.status, message)
    throw new ApiError(httpFailureMessage(response.status, message), response.status)
  }
  return body as T
}

export type Listed<T> = {
  items: T[]
  total: number | null
  shape: ListShape
  limit: number
  skip: number
}

async function listed<T>(path: string, extra: string, skip: number, shape: ListShape): Promise<Listed<T>> {
  const query = buildListQuery({ extra, limit: LIST_LIMIT, skip, shape })
  const body = await request<unknown>(`${path}?${query}`)
  const list = readList<T>(body)
  return { items: list.items, total: list.total, shape: list.shape, limit: LIST_LIMIT, skip: Math.max(0, skip) }
}

export const adminApi = {
  summary: () => request<Summary>('/admin/summary'),
  reports: () => request<Summary & { byType: { type: string; count: number; amount: number }[]; audits: AuditRow[] }>('/admin/reports'),
  settings: () => request<ClientRow>('/admin/settings'),
  admins: async () => {
    const body = await request<unknown>('/admins')
    if (!Array.isArray(body)) throw new ApiError('Unable to load administrators.', 200)
    return body.map((row) => asAdminAccount(row))
  },
  clients: (q = '') => request<Page<ClientRow>>(`/clients?limit=50${q ? `&q=${encodeURIComponent(q)}` : ''}`),
  client: (id: string) => request<{ client: ClientRow; investments: AdminInvestment[]; transactions: AdminTransaction[]; bonds: Holding[]; stocks: Holding[]; submissions: KycSubmission[] }>(`/clients/${encodeURIComponent(id)}`),
  setClientStatus: (id: string, status: 'Active' | 'Suspended') =>
    request<ClientRow>(`/clients/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify({ status }) }),
  setAdminPassword: (id: string, body: { password: string; currentPassword: string }) =>
    request<{ status: string }>(`/admins/${encodeURIComponent(id)}/password`, { method: 'POST', body: JSON.stringify(body) }),
  createClient: (body: { name: string; email: string; temporaryPassword: string }) =>
    request<ClientRow & { emailSent?: boolean }>('/clients', { method: 'POST', body: JSON.stringify(body) }),
  resendInvitation: (id: string) =>
    request<{ ok?: boolean }>(`/clients/${encodeURIComponent(id)}/invitation`, {
      method: 'POST',
      body: JSON.stringify({}),
    }),
  transactions: (query = '', skip = 0, shape: ListShape = 'array') => listed<AdminTransaction>('/transactions', query, skip, shape),
  createTransaction: (body: Record<string, unknown>) =>
    request<AdminTransaction>('/transactions', { method: 'POST', body: JSON.stringify(body) }),
  updateTransaction: (id: string, body: { status: string; clientId: string }) => {
    const params = new URLSearchParams({ clientId: body.clientId })
    return request<AdminTransaction>(`/transactions/${encodeURIComponent(id)}?${params.toString()}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    })
  },
  investments: (query = '', skip = 0, shape: ListShape = 'array') => listed<AdminInvestment>('/investments', query, skip, shape),
  investment: (id: string) => request<AdminInvestment>(`/investments/${encodeURIComponent(id)}`),
  createInvestment: (body: Record<string, unknown>) =>
    request<AdminInvestment>('/investments', { method: 'POST', body: JSON.stringify(body) }),
  updateInvestment: (id: string, body: Record<string, unknown>) =>
    request<AdminInvestment>(`/investments/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(body) }),
  bonds: () => request<Page<Bond> & { holdings: Holding[] }>('/bonds?limit=50'),
  createBond: (body: Record<string, unknown>) => request<Bond>('/bonds', { method: 'POST', body: JSON.stringify(body) }),
  updateBond: (id: string, body: Record<string, unknown>) =>
    request<Bond>(`/bonds/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  stocks: () => request<Page<Stock> & { holdings: Holding[] }>('/stocks?limit=50'),
  createStock: (body: Record<string, unknown>) => request<Stock>('/stocks', { method: 'POST', body: JSON.stringify(body) }),
  updateStock: (id: string, body: Record<string, unknown>) =>
    request<Stock>(`/stocks/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  audits: () => request<Page<AuditRow>>('/audit-logs?limit=50'),
  clientKyc: (id: string) => request<KycOverview>(`/clients/${encodeURIComponent(id)}/kyc`),
  kycDecision: (id: string, body: { decision: 'APPROVED' | 'REJECTED'; reason?: string }) =>
    request<{ status: string; reference: string; kyc: KycOverview }>(`/clients/${encodeURIComponent(id)}/kyc/decision`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  clientDocuments: (id: string) => request<DocumentSummary[]>(`/clients/${encodeURIComponent(id)}/documents`),
  resetClientMfa: (id: string) => request<MfaStatus>(`/clients/${encodeURIComponent(id)}/mfa/reset`, { method: 'POST', body: JSON.stringify({}) }),
}

export type AuditRow = {
  id: string
  actorId: string
  action: string
  entityType: string
  entityId: string
  previousValue: Record<string, unknown> | null
  newValue: Record<string, unknown> | null
  timestamp: string
  description: string
}

function asAdminAccount(row: unknown): ClientRow {
  const record = row && typeof row === 'object' ? row as Partial<ClientRow> & { name?: string } : {}
  const displayName = record.displayName || record.name || [record.firstName, record.lastName].filter(Boolean).join(' ')
  return {
    accountId: record.accountId ?? '',
    role: 'ADMIN',
    displayName,
    firstName: record.firstName ?? displayName,
    lastName: record.lastName ?? '',
    email: record.email ?? '',
    status: record.status ?? '',
    availableCash: record.availableCash ?? 0,
    summary: record.summary ?? { currentBalance: 0, activelyInvested: 0, availableCash: 0, growthToDate: 0 },
  }
}

function apiBase(): string {
  const configured = import.meta.env.VITE_API_URL as string | undefined
  const fallback = `http://${window.location.hostname}:4318/api`
  if (!configured) return fallback
  try {
    const url = new URL(configured)
    if (url.hostname === '127.0.0.1' || url.hostname === 'localhost') url.hostname = window.location.hostname
    return url.toString().replace(/\/$/, '')
  } catch {
    return fallback
  }
}
