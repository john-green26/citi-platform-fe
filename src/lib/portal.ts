export function isSettledStatus(status: string): boolean {
  return /^(completed|active)$/i.test(status.trim())
}

export function internalPath(href: string | undefined, fallback: string): string {
  if (!href) return fallback
  if (!href.startsWith('/') || href.startsWith('//') || href.includes('\\') || href.includes('://')) return fallback
  return href
}

export function returnPath(role: 'CLIENT' | 'ADMIN', from: string | undefined): string {
  const home = role === 'ADMIN' ? '/admin' : '/'
  if (!from || !from.startsWith('/') || from.startsWith('//') || from.includes('\\') || from.includes('://')) return home
  const adminArea = from === '/admin' || from.startsWith('/admin/')
  const publicAdmin = [
    '/admin/login',
    '/admin/signed-out',
    '/admin/forgot-password',
    '/admin/check-email',
    '/admin/sign-in-help',
    '/admin/verify-identity',
    '/admin/reset-link-expired',
    '/admin/reset-password',
    '/admin/password-updated',
  ]
  const publicClient = ['/forgot-password', '/reset-password', '/verify-identity', '/check-email', '/reset-link-expired']
  if (from === '/login' || from === '/register' || publicClient.includes(from) || publicAdmin.some((path) => from === path || from.startsWith(`${path}/`))) return home
  if (role === 'ADMIN') return adminArea ? from : home
  return adminArea ? home : from
}

export function signedOutTarget(workspace: string | null): string {
  return workspace === 'admin' ? '/admin/login' : '/login'
}

export function anonymousTarget(area: 'client' | 'admin', hadSession: boolean): string {
  if (hadSession) return '/session-expired'
  return area === 'admin' ? '/admin/login' : '/login'
}

export const INACTIVE_ACCOUNT = 'This account is not active.'
export const AMBIGUOUS_REFERENCE = 'More than one transaction uses that reference. Include the client id.'
export const SIGN_IN_LIMIT = 'Too many sign-in attempts. Try again later.'
export const RATE_LIMIT = 'Too many requests. Try again later.'
export const LIST_LIMIT = 100
export const LIST_LIMIT_MAX = 500

export const profileLimits = {
  title: 20,
  firstName: 80,
  lastName: 80,
  email: 254,
  homePhone: 40,
  mobilePhone: 40,
  countryCode: 8,
  houseNumber: 40,
  street: 120,
  town: 80,
  postcode: 16,
  country: 80,
  dateOfBirth: 40,
} as const

export const bankingLimits = {
  bankName: 120,
  accountHolder: 120,
  accountNumberMasked: 40,
  sortCodeMasked: 40,
  currency: 40,
} as const

export function positiveAmounts(values: number[]): number[] {
  const seen = new Set<number>()
  const next: number[] = []
  for (const value of values) {
    if (!(value > 0) || seen.has(value)) continue
    seen.add(value)
    next.push(value)
  }
  return next
}

export function signInFailure(message: string): string {
  if (message === 'Email or password is incorrect.') {
    return 'Email and password do not match. Check your details and try again.'
  }
  return message
}

export function transactionUpdateBody(
  status: string,
  clientId: string | undefined,
): { ok: true; body: { status: string; clientId: string } } | { ok: false; reason: string } {
  const owner = clientId?.trim() ?? ''
  if (!owner) return { ok: false, reason: AMBIGUOUS_REFERENCE }
  return { ok: true, body: { status, clientId: owner } }
}

export function transactionPath(reference: string, clientId: string): string {
  const params = new URLSearchParams()
  const owner = clientId.trim()
  if (owner) params.set('clientId', owner)
  const query = params.toString()
  return `/admin/transactions/${encodeURIComponent(reference)}${query ? `?${query}` : ''}`
}

export function quantityLabel(available: number): string {
  if (!(available > 0)) return 'None available'
  return `${available} available`
}

export function prefersReducedMotion(raw: string | null): boolean {
  if (!raw) return false
  try {
    const parsed = JSON.parse(raw) as { motion?: unknown }
    return parsed.motion === true
  } catch {
    return false
  }
}

export function applyReducedMotion(): void {
  if (typeof document === 'undefined') return
  let raw: string | null = null
  try {
    raw = localStorage.getItem('citi-settings')
  } catch {
    raw = null
  }
  document.documentElement.classList.toggle('reduce-motion', prefersReducedMotion(raw))
}

export function membershipLabel(membership: string | undefined): string {
  const tier = (membership || 'Gold').trim()
  return `${tier.toUpperCase()} ACCOUNT`
}

export type ListShape = 'array' | 'page'

export function isHttpSuccess(status: number): boolean {
  return status >= 200 && status < 300
}

export function httpFailureMessage(
  status: number,
  message: string | undefined,
  kind: 'sign-in' | 'general' = 'general',
): string {
  const text = typeof message === 'string' ? message.trim() : ''
  if (text) return text
  if (status === 429) return kind === 'sign-in' ? SIGN_IN_LIMIT : RATE_LIMIT
  return 'Something went wrong. Please try again.'
}

export function routeMissing(status: number, message: string): boolean {
  return status === 404 && /^cannot get\b/i.test(message.trim())
}

export function clampListLimit(value: number | undefined): number {
  if (value == null || !Number.isFinite(value) || value <= 0) return LIST_LIMIT
  return Math.min(LIST_LIMIT_MAX, Math.floor(value))
}

export function clampListSkip(value: number | undefined): number {
  if (value == null || !Number.isFinite(value) || value <= 0) return 0
  return Math.floor(value)
}

export function buildListQuery(input: { extra?: string; limit?: number; skip?: number; shape?: ListShape } = {}): string {
  const params = new URLSearchParams((input.extra ?? '').replace(/^[?&]/, ''))
  const limit = params.has('limit') ? clampListLimit(Number(params.get('limit'))) : clampListLimit(input.limit)
  const skip = input.skip != null ? clampListSkip(input.skip) : clampListSkip(Number(params.get('skip') || 0))
  params.set('limit', String(limit))
  params.delete('skip')
  params.delete('page')
  if (input.shape === 'page') params.set('page', String(Math.floor(skip / limit) + 1))
  else params.set('skip', String(skip))
  return params.toString()
}

export function readList<T>(body: unknown): { items: T[]; total: number | null; shape: ListShape } {
  if (Array.isArray(body)) return { items: body as T[], total: null, shape: 'array' }
  if (body && typeof body === 'object' && Array.isArray((body as { items?: unknown }).items)) {
    const page = body as { items: T[]; total?: unknown }
    return { items: page.items, total: typeof page.total === 'number' ? page.total : null, shape: 'page' }
  }
  return { items: [], total: null, shape: 'array' }
}

export function moreRecords(count: number, limit: number, skip: number, total: number | null): boolean {
  if (total != null) return skip + count < total
  if (count > limit) return false
  return count === limit && limit > 0
}

export type InvestmentRecord = {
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
  portfolioShare: number
  bucket: string
  holdings: ProductHoldingLine[]
  activity: ProductActivityLine[]
  holdingTotal: number
}

export type ProductHoldingLine = {
  key: string
  name: string
  amount: number
  units: number
  status: string
}

export type ProductActivityLine = {
  reference: string
  title: string
  dateLabel: string
  amount: number
  status: string
}

export function productHoldingLines(value: unknown): ProductHoldingLine[] {
  if (!Array.isArray(value)) return []
  return value.flatMap((item) => {
    if (!item || typeof item !== 'object') return []
    const row = item as Record<string, unknown>
    const bond = row.bond && typeof row.bond === 'object' ? row.bond as Record<string, unknown> : null
    const stock = row.stock && typeof row.stock === 'object' ? row.stock as Record<string, unknown> : null
    const key = textField(row.key) || textField(row.bondId) || textField(bond?.bondId) || textField(row.stockId) || textField(stock?.stockId) || textField(row.investmentId)
    const name = textField(row.name) || textField(bond?.name) || textField(row.companyName) || textField(stock?.companyName) || textField(row.code) || textField(bond?.code) || textField(row.symbol) || key
    if (!name) return []
    const amount = row.currentValue == null ? numberField(row.amount) : numberField(row.currentValue)
    return [{ key, name, amount, units: numberField(row.units), status: textField(row.status) }]
  })
}

export function productActivityLines(value: unknown): ProductActivityLine[] {
  if (!Array.isArray(value)) return []
  return value.flatMap((item) => {
    if (!item || typeof item !== 'object') return []
    const row = item as Record<string, unknown>
    const reference = textField(row.reference) || textField(row.transactionId)
    const title = textField(row.title) || typeLabel(textField(row.type)) || textField(row.description)
    if (!reference && !title) return []
    const dated = textField(row.dateLabel) || textField(row.date)
    return [{
      reference: reference || title,
      title: title || reference,
      dateLabel: textField(row.dateLabel) || (dated ? recordedWhen(dated) : ''),
      amount: numberField(row.amount),
      status: textField(row.status),
    }]
  })
}

export function productPosition(
  account: { currentValue: number; invested: number; weight: number; portfolioShare: number },
  holdings: { amount: number }[],
  activelyInvested: number,
  currentBalance: number,
  holdingTotal = 0,
): { currentValue: number; invested: number; weight: number; portfolioShare: number } {
  const summed = holdings.reduce((sum, row) => sum + (Number.isFinite(row.amount) ? row.amount : 0), 0)
  const covered = holdingTotal > 0 ? holdingTotal : summed
  if (!(covered > 0) || account.currentValue > 0) {
    return {
      currentValue: account.currentValue,
      invested: account.invested,
      weight: account.weight,
      portfolioShare: account.portfolioShare,
    }
  }
  return {
    currentValue: covered,
    invested: account.invested > 0 ? account.invested : covered,
    weight: account.weight > 0 ? account.weight : (activelyInvested > 0 ? (covered / activelyInvested) * 100 : 0),
    portfolioShare: account.portfolioShare > 0 ? account.portfolioShare : (currentBalance > 0 ? (covered / currentBalance) * 100 : 0),
  }
}

function textField(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

function numberField(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0
}

export function administratorDirectory<T extends { accountId: string; role?: string }>(
  clients: T[],
  admins: T[],
  self: T | undefined,
): T[] {
  const others = admins.filter((row) => row.accountId !== self?.accountId)
  const signedIn = self?.role === 'ADMIN' ? [self] : []
  return [...signedIn, ...others, ...clients.filter((row) => row.role !== 'ADMIN')]
}

export type BucketId = 'trading' | 'bonds' | 'deposits' | string

export function canonicalBucket(item: { key: string; category?: string; name?: string }): { id: BucketId; label: string } {
  const key = item.key.trim().toLowerCase()
  const category = (item.category ?? '').trim()
  const name = (item.name ?? '').trim()
  const text = `${key} ${category} ${name}`.toLowerCase()
  if (key === 'deposits' || /term deposit|cash deposit/.test(text)) return { id: 'deposits', label: 'Term deposits' }
  if (key === 'bonds' || /\bbonds?\b|fixed income/.test(text)) return { id: 'bonds', label: 'Bonds' }
  if (key === 'trading' || /\btrading\b|equities/.test(text)) return { id: 'trading', label: 'Trading' }
  const label = category || name || item.key
  return { id: `category:${label.toLowerCase()}`, label }
}

export function summaryBuckets<T extends { key: string; category: string; name: string; currentValue: number; profit: number; profitLabel: string }>(investments: T[]) {
  const cards = [
    { key: 'trading', name: 'Trading account', note: 'Trading profit' },
    { key: 'bonds', name: 'Bond investments', note: 'Capital appreciation' },
    { key: 'deposits', name: 'Term deposit account', note: 'Capital appreciation' },
  ] as const
  return cards.map((card) => {
    const rows = investments.filter((item) => canonicalBucket(item).id === card.key)
    const counted = countedBucketRows(rows, card.key)
    const value = counted.reduce((sum, row) => sum + row.currentValue, 0)
    const profit = counted.reduce((sum, row) => sum + row.profit, 0)
    return { key: card.key, name: card.name, value, profit, note: card.note }
  })
}

/** A positive product balance already includes its holdings, so those lines are not added again. */
function countedBucketRows<T extends { key: string; currentValue: number }>(rows: T[], productKey: string): T[] {
  const product = rows.find((row) => row.key.trim().toLowerCase() === productKey)
  if (product && product.currentValue > 0) return [product]
  return rows
}

export function shareLabel(percent: number, total: number): string {
  if (!(total > 0) || !Number.isFinite(percent)) return '—'
  return `${percent.toFixed(1)}%`
}

export function performanceLabel(item: { key: string; category?: string; name?: string; profitLabel?: string }): string {
  const recorded = item.profitLabel?.trim() ?? ''
  if (/capital appreciation|trading profit/i.test(recorded)) return recorded
  return canonicalBucket(item).id === 'trading' ? 'Trading profit' : 'Capital appreciation'
}

export const KYC_KINDS = ['PASSPORT', 'DRIVING_LICENCE', 'NATIONAL_ID', 'PROOF_OF_ADDRESS'] as const

export function kycStatusLabel(status: string | undefined): string {
  switch ((status ?? '').toUpperCase()) {
    case 'APPROVED': return 'Approved'
    case 'REJECTED': return 'Rejected'
    case 'PENDING': return 'Pending review'
    case 'MISSING':
    case 'NOT_SUBMITTED':
    case '':
      return 'Not submitted'
    default:
      return status ?? 'Not submitted'
  }
}

export function recordedWhen(value: string | undefined): string {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}

export type KycSnapshot = {
  status?: string
  submittedAt?: string
  reason?: string
  documentCount?: number
  requirements?: { key?: string; label: string; status: string }[]
  documents?: { kindLabel?: string; fileName?: string; status?: string; uploadedAt?: string }[]
}

export function kycView(overview?: KycSnapshot | null) {
  if (!overview) {
    return {
      bannerTitle: 'Verification has not started',
      bannerBody: 'No identity submission is recorded for this account. Account documents are kept separately and are not verification evidence.',
      suppliedLabel: '0',
      suppliedNote: 'Identity files recorded for review',
      lastSubmitted: 'Not submitted',
      documentCount: '0',
      status: 'Not submitted',
      reason: '',
      requirements: [
        { requirement: 'Identity document', document: 'Not submitted', status: 'Not submitted', submitted: '—' },
        { requirement: 'Proof of address', document: 'Not submitted', status: 'Not submitted', submitted: '—' },
      ],
    }
  }
  const status = kycStatusLabel(overview.status)
  const documents = overview.documents ?? []
  const requirements = (overview.requirements ?? []).map((item) => {
    const match = documents.find((file) => file.kindLabel === item.label || file.status === item.status)
    return {
      requirement: item.label,
      document: match?.fileName || (item.status === 'MISSING' ? 'Not submitted' : item.label),
      status: kycStatusLabel(item.status),
      submitted: item.status === 'MISSING' ? '—' : recordedWhen(match?.uploadedAt || overview.submittedAt),
    }
  })
  const reason = overview.reason?.trim() ?? ''
  const total = overview.requirements?.length ?? 0
  const supplied = (overview.requirements ?? []).filter((item) => item.status !== 'MISSING' && item.status !== 'NOT_SUBMITTED' && item.status !== '').length
  const bannerBody = status === 'Approved'
    ? 'The documents on this account have been verified.'
    : status === 'Rejected'
      ? (reason || 'The last submission was not accepted.')
      : status === 'Pending review'
        ? 'The submitted documents are ready for review.'
        : 'No identity submission is recorded for this account. Account documents are kept separately and are not verification evidence.'
  return {
    bannerTitle: status === 'Pending review' ? 'Verification in progress' : status === 'Not submitted' ? 'Verification has not started' : status,
    suppliedLabel: total > 0 ? `${supplied} of ${total}` : String(overview.documentCount ?? documents.length),
    suppliedNote: total > 0 && supplied === total ? 'Required documents supplied' : 'Identity files recorded for review',
    bannerBody,
    lastSubmitted: recordedWhen(overview.submittedAt) === '—' ? 'Not submitted' : recordedWhen(overview.submittedAt),
    documentCount: String(overview.documentCount ?? documents.length),
    status,
    reason,
    requirements,
  }
}

export function kycFileIssue(kind: string, file: { name: string; type: string } | null): string {
  if (!KYC_KINDS.includes(kind as (typeof KYC_KINDS)[number])) {
    return 'Choose the document type: PASSPORT, DRIVING_LICENCE, NATIONAL_ID, or PROOF_OF_ADDRESS.'
  }
  if (!file) return 'Attach a PDF, JPEG, or PNG.'
  const type = file.type.toLowerCase()
  const named = /\.(pdf|jpe?g|png)$/i.test(file.name)
  const typed = type === 'application/pdf' || type === 'image/jpeg' || type === 'image/png'
  if (type && !typed) return 'Attach a PDF, JPEG, or PNG.'
  if (!type && !named) return 'Attach a PDF, JPEG, or PNG.'
  return ''
}

export function showsClientFundingRequest(_role: string | undefined): boolean {
  return false
}

export function accountActionMessage(code: string | undefined, message: string | undefined, fallback: string): string {
  const text = message?.trim() ?? ''
  if (text) return text
  if (code === 'KYC_REQUIRED') return 'KYC is not approved.'
  if (code === 'INSUFFICIENT_CASH') return 'Insufficient cash.'
  if (code === 'ACCOUNT_NOT_ACTIVE') return 'This account is not active.'
  return fallback
}

export function accountAlertTitle(code: string | undefined, message: string): string {
  if (code === 'KYC_REQUIRED' || /identity verification must be approved/i.test(message)) return 'KYC not approved'
  if (code === 'INSUFFICIENT_CASH' || /insufficient cash|enough available cash/i.test(message)) return 'Insufficient cash'
  if (code === 'ACCOUNT_NOT_ACTIVE' || /not active/i.test(message)) return 'Account suspended'
  return ''
}

const TRANSACTION_STATUS_LABELS: Record<string, string> = {
  DRAFT: 'Draft',
  PENDING: 'Pending review',
  COMPLETED: 'Completed',
  FAILED: 'Failed',
  CANCELLED: 'Cancelled',
  REVERSED: 'Reversed',
}

/** Amount for a bond purchase or maturity: units × face value. Empty or zero units return null. */
export function bondPurchaseAmount(unitsRaw: string, faceValue: number | undefined): string | null {
  const units = Number(unitsRaw)
  if (!(units > 0) || faceValue == null || !(faceValue > 0)) return null
  const amount = Math.round(units * faceValue * 100) / 100
  if (!(amount > 0) || !Number.isFinite(amount)) return null
  return Number.isInteger(amount) ? String(amount) : amount.toFixed(2)
}

export function typeLabel(type: string): string {
  const words = type.trim().toLowerCase().replaceAll('_', ' ')
  return words ? words[0].toUpperCase() + words.slice(1) : ''
}

export function statusLabel(status: string): string {
  const value = status.trim()
  return TRANSACTION_STATUS_LABELS[value.toUpperCase()] ?? value
}

export function showsImmediateFunding(role: string | undefined): boolean {
  return role === 'ADMIN'
}

export function isTotpCode(value: string): boolean {
  return /^\d{6}$/.test(value)
}

export function resetTokenFromSearch(search: string): string {
  const token = new URLSearchParams(search).get('token')?.trim() ?? ''
  return /^[0-9a-f]{64}$/.test(token) ? token : ''
}

export const CLIENT_CREATED_WITHOUT_EMAIL = 'Client account created successfully. The access link was not sent.'

export const EXPIRED_LINK_TITLE = 'Expired link'

export const ACCESS_LINK_EXPIRED = 'The link you are trying to access has expired. Please verify your identity by entering your email address below.'

export function accessLinkRequestResult(found: boolean, email: string): string {
  const address = email.trim()
  if (found) return `A new access link was sent to ${address}.`
  return `No account was found for ${address}.`
}

export const ACCESS_GATEWAY = '/access/gateway'

export const POST_CONSUME_PATH = '/login'

export function sessionAccess(body: unknown): { signedIn: boolean; recognized: boolean } {
  const record = body && typeof body === 'object' ? body as { recognized?: unknown; session?: { signedIn?: unknown; recognized?: unknown } } : {}
  return {
    signedIn: record.session?.signedIn === true,
    recognized: record.recognized === true || record.session?.recognized === true,
  }
}

/** Where a client browser should land from the site root. */
export function clientGate(session: { signedIn?: boolean; recognized?: boolean } | null | undefined): 'dashboard' | 'login' | 'expired' {
  if (session?.signedIn) return 'dashboard'
  if (session?.recognized) return 'login'
  return 'expired'
}

/** Home for a session the bootstrap endpoint has already confirmed. */
export function sessionHome(role: string | undefined): '/admin' | '/' | null {
  if (role === 'ADMIN') return '/admin'
  if (role === 'CLIENT') return '/'
  return null
}

/** Token segment of an access-link path. Later screens must not keep it in the URL. */
export function magicLinkToken(pathname: string): string {
  const mark = '/fsb/'
  if (!pathname.startsWith(mark)) return ''
  const raw = pathname.slice(mark.length).replace(/\/$/, '')
  if (!raw || raw.includes('/')) return ''
  try {
    return decodeURIComponent(raw)
  } catch {
    return ''
  }
}

export function pathWithoutAccessToken(pathname: string): string {
  return magicLinkToken(pathname) ? '/fsb' : pathname
}

export function clientCreateNotice(emailSent: boolean | undefined): string {
  if (emailSent === false) return CLIENT_CREATED_WITHOUT_EMAIL
  return 'Client account created successfully. The welcome email was sent.'
}

export function clientCreateBody(input: { name: string; email: string; password: string; confirm: string }):
  | { ok: true; body: { name: string; email: string; temporaryPassword: string } }
  | { ok: false; message: string } {
  if (!input.password.trim() || !input.confirm.trim() || input.password !== input.confirm) {
    return { ok: false, message: 'The temporary password and confirmation must match.' }
  }
  return {
    ok: true,
    body: {
      name: input.name.trim(),
      email: input.email.trim(),
      temporaryPassword: input.password,
    },
  }
}

export function passwordIssue(password: string, confirm: string): string {
  if (password.length < 8 || password.length > 72 || !/[A-Z]/.test(password) || !/[a-z]/.test(password) || !(/[0-9]/.test(password) || /[^A-Za-z0-9]/.test(password))) {
    return 'Your password should include 8+ characters, an uppercase letter, a lowercase letter, and a number or symbol.'
  }
  if (password !== confirm) return 'Enter the same password in both fields.'
  return ''
}

export function attachmentFilename(header: string | null | undefined, fallback: string): string {
  if (!header) return fallback
  const encoded = /filename\*=UTF-8''([^;]+)/i.exec(header)
  if (encoded?.[1]) {
    try {
      return decodeURIComponent(encoded[1].trim())
    } catch {
      return fallback
    }
  }
  const plain = /filename="?([^";]+)"?/i.exec(header)
  const name = plain?.[1]?.trim()
  return name || fallback
}

export function isPdfPayload(contentType: string, bytes: Uint8Array): boolean {
  const type = contentType.toLowerCase()
  if (!type.includes('application/pdf')) return false
  return bytes.length >= 4 && bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46
}

export function downloadTextFile(file: { filename: string; mime: string; body: string }): void {
  const blob = new Blob([file.body], { type: file.mime })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = file.filename
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  URL.revokeObjectURL(url)
}

export type HeldAssetKind = 'bond' | 'stock'

export type HeldBond = {
  kind: 'bond'
  id: string
  name: string
  code: string
  faceValue: number
  units: number
  amount: number
  status: string
}

export type HeldStock = {
  kind: 'stock'
  id: string
  name: string
  code: string
  price: number
  units: number
  amount: number
  status: string
}

export function heldAssetKind(key: string): HeldAssetKind | null {
  if (key.startsWith('bond-')) return 'bond'
  if (key.startsWith('stk-')) return 'stock'
  return null
}

const productAccountKeys = new Set(['trading', 'bonds', 'deposits', 'stocks'])

/** Seeded product accounts such as “Bond investments” or “Trading · •••• 3690”, not a bond or stock the client holds. */
export function isProductAccount(item: { key: string; name?: string; mask?: string; accountLabel?: string }): boolean {
  const key = item.key.trim().toLowerCase()
  if (productAccountKeys.has(key)) return true
  const name = (item.name ?? '').trim().toLowerCase()
  if (name === 'bond investments' || name === 'trading account' || name === 'term deposit account' || name === 'term deposits') return true
  return /•{2,}/.test(`${item.mask ?? ''} ${item.accountLabel ?? ''}`)
}

/** Real holdings for the investment overview tabs. Product-account rows are left out. */
export function matchesHoldingTab(item: { key: string; category?: string; name?: string; mask?: string; accountLabel?: string }, focus: string): boolean {
  if (isProductAccount(item)) return false
  if (focus === 'all') return true
  if (focus === 'stocks') {
    return heldAssetKind(item.key) === 'stock' || /\bstocks?\b|equit/.test(`${item.category ?? ''} ${item.name ?? ''}`.toLowerCase())
  }
  return canonicalBucket(item).id === focus
}

export function holdingPath(key: string): string {
  const id = encodeURIComponent(key)
  return heldAssetKind(key) ? `/assets/${id}` : `/investments/${id}`
}

export function asHeldBond(body: unknown): HeldBond | null {
  const parts = heldParts(body, 'bond', 'holding')
  if (!parts) return null
  const name = textField(parts.asset.name)
  const code = textField(parts.asset.code)
  const id = textField(parts.asset.bondId) || code
  if (!name || !code || !id) return null
  return {
    kind: 'bond',
    id,
    name,
    code,
    faceValue: numberField(parts.asset.faceValue),
    units: numberField(parts.holding.units),
    amount: numberField(parts.holding.amount),
    status: textField(parts.holding.status) || textField(parts.asset.status),
  }
}

export function asHeldStock(body: unknown): HeldStock | null {
  const parts = heldParts(body, 'stock', 'holding')
  if (!parts) return null
  const name = textField(parts.asset.companyName)
  const code = textField(parts.asset.symbol)
  const id = textField(parts.asset.stockId) || code
  if (!name || !code || !id) return null
  return {
    kind: 'stock',
    id,
    name,
    code,
    price: numberField(parts.asset.currentPrice),
    units: numberField(parts.holding.units),
    amount: numberField(parts.holding.amount),
    status: textField(parts.holding.status) || textField(parts.asset.status),
  }
}

function heldParts(body: unknown, assetKey: string, holdingKey: string): { asset: Record<string, unknown>; holding: Record<string, unknown> } | null {
  if (!body || typeof body !== 'object') return null
  const record = body as Record<string, unknown>
  const asset = record[assetKey]
  const holding = record[holdingKey]
  if (!asset || typeof asset !== 'object' || !holding || typeof holding !== 'object') return null
  return { asset: asset as Record<string, unknown>, holding: holding as Record<string, unknown> }
}

export function asInvestment(row: unknown): InvestmentRecord | null {
  if (!row || typeof row !== 'object') return null
  const record = row as Record<string, unknown>
  const key = textField(record.key) || textField(record.investmentId)
  if (!key) return null
  const currentValue = record.currentValue == null ? numberField(record.amount) : numberField(record.currentValue)
  const invested = record.invested == null ? currentValue : numberField(record.invested)
  const totals = record.holdingTotals && typeof record.holdingTotals === 'object' ? record.holdingTotals as Record<string, unknown> : null
  const activitySource = Array.isArray(record.transactions) ? record.transactions : record.activity
  return {
    key,
    name: textField(record.name) || key,
    category: textField(record.category) || textField(record.type),
    mask: textField(record.mask),
    accountLabel: textField(record.accountLabel) || textField(record.name) || key,
    invested,
    currentValue,
    weight: numberField(record.weight),
    profit: numberField(record.profit) || numberField(record.actualReturn),
    profitLabel: textField(record.profitLabel),
    status: textField(record.status),
    portfolioShare: numberField(record.portfolioShare),
    bucket: textField(record.bucket),
    holdings: productHoldingLines(record.holdings),
    activity: productActivityLines(activitySource),
    holdingTotal: numberField(record.holdingTotal) || numberField(record.holdingsTotal) || numberField(totals?.currentValue) || numberField(totals?.amount),
  }
}
