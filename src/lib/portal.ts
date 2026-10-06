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
    '/admin/check-email',
    '/admin/sign-in-help',
    '/admin/verify-identity',
    '/admin/reset-link-expired',
    '/admin/password-updated',
  ]
  if (from === '/login' || from === '/register' || publicAdmin.some((path) => from === path || from.startsWith(`${path}/`))) return home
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
