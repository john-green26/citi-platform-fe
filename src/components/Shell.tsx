import { type ReactNode } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { FigmaIcon, type FigmaIconName } from '@/components/FigmaIcon'
import { Logo } from '@/components/Logo'
import { useWealth } from '@/wealth-context'
import { membershipLabel } from '@/lib/portal'
import { cn } from '@/lib/utils'

type NavItem = {
  to: string
  label: string
  icon: FigmaIconName
  end?: boolean
  alias?: boolean
}

const workspace: NavItem[] = [
  { to: '/', label: 'Dashboard', icon: 'grid', end: true },
  { to: '/portfolio', label: 'Portfolio', icon: 'chart', end: true },
  { to: '/assets', label: 'Assets', icon: 'bond' },
  { to: '/investments', label: 'Investments', icon: 'chart' },
  { to: '/funds', label: 'Funds', icon: 'wallet', end: true },
  { to: '/transactions', label: 'Transactions', icon: 'arrow' },
  { to: '/kyc', label: 'KYC', icon: 'shield', end: true },
  { to: '/documents', label: 'Documents', icon: 'file', end: true },
  { to: '/notifications', label: 'Notifications', icon: 'bell', end: true },
]

const accountNav: NavItem[] = [
  { to: '/account', label: 'Profile', icon: 'user', end: true },
  { to: '/security', label: 'Security', icon: 'lock', end: true },
  { to: '/settings', label: 'Settings', icon: 'grid', end: true },
]

function matches(pathname: string, item: NavItem) {
  if (item.alias) return false
  if (item.label === 'Investments') return pathname === '/investments' || pathname.startsWith('/investments/')
  if (item.end) return pathname === item.to
  return pathname === item.to || pathname.startsWith(`${item.to}/`)
}

function Item({ item }: { item: NavItem }) {
  const { pathname } = useLocation()
  const active = matches(pathname, item)
  return (
    <NavLink
      to={item.to}
      end={item.end}
      className={cn(
        'flex h-10 w-full items-center gap-2.5 rounded-lg p-3 text-xs leading-[17px] whitespace-nowrap text-[#67758c]',
        active ? 'bg-[#edf3ff]' : 'hover:bg-[#f5f7fb]',
      )}
    >
      <FigmaIcon name={item.icon} />
      {item.label}
    </NavLink>
  )
}

export function Shell({
  crumb,
  title,
  subtitle,
  actions,
  back,
  children,
}: {
  crumb: string
  title: string
  subtitle?: ReactNode
  actions?: ReactNode
  back?: { to: string; label: string }
  children: ReactNode
}) {
  const { data, setOverlay } = useWealth()
  const account = data?.account
  const unread = data?.notifications.unread ?? 0
  const updated = data?.transactions[0]?.dateLabel

  return (
    <div className="min-h-screen bg-[#f5f7fb] lg:grid lg:grid-cols-[260px_1fr]">
      <aside className="sticky top-0 hidden min-h-dvh w-[260px] shrink-0 flex-col gap-3 self-start overflow-visible border-r border-[#e3e8f0] bg-white p-5 lg:flex">
        <Logo tone="blue" />
        <p className="text-[11px] leading-[15px] font-medium text-[#67758c]">CLIENT PORTAL</p>
        <p className="text-xs leading-[17px] tracking-[0.7px] text-[#896b24]">{membershipLabel(account?.membership)}</p>
        <nav className="flex w-full flex-col gap-1">
          <p className="text-[11px] leading-[15px] font-medium text-[#67758c]">WORKSPACE</p>
          {workspace.map((item) => (
            <Item key={item.label} item={item} />
          ))}
        </nav>
        <nav className="flex w-full flex-col gap-1">
          <p className="text-[11px] leading-[15px] font-medium text-[#67758c]">ACCOUNT</p>
          {accountNav.map((item) => (
            <Item key={item.label} item={item} />
          ))}
        </nav>
        <div className="min-h-4 flex-1" />
        <div>
          <p className="text-sm leading-5 font-medium text-[#101b3e]">{account?.displayName}</p>
          <p className="mt-1 text-xs leading-[17px] text-[#67758c]">Account ID · {account?.accountId}</p>
        </div>
        <button
          type="button"
          className="flex h-10 w-full items-center gap-2.5 rounded-lg p-3 text-xs leading-[17px] text-[#67758c] hover:bg-[#f5f7fb]"
          onClick={() => setOverlay({ type: 'logout' })}
        >
          <FigmaIcon name="logout" />
          Log out
        </button>
      </aside>
      <div className="flex min-w-0 flex-col">
        <header className="flex h-[72px] items-center gap-4 bg-white px-5 lg:px-8">
          <div className="flex items-center gap-4 lg:hidden">
            <Logo tone="blue" />
          </div>
          <div className="ml-auto flex items-center lg:hidden">
            <button type="button" className="h-10 rounded-lg border border-[#e3e8f0] bg-white px-4 text-sm font-medium text-[#2458dc]" aria-label="Open menu" onClick={() => setOverlay({ type: 'mobile-nav' })}>
              Menu
            </button>
          </div>
          <div className="hidden items-center gap-4 text-xs leading-[17px] text-[#67758c] lg:flex">
            <span>Citi Prime Brokerage</span>
            <FigmaIcon name="chevron" />
            <span className="text-[#1b2846]">{crumb}</span>
          </div>
          <div className="ml-auto hidden items-center gap-4 lg:flex">
            <button type="button" className="flex size-9 items-center justify-center" aria-label="Quick navigation" onClick={() => setOverlay({ type: 'search' })}>
              <FigmaIcon name="search" />
            </button>
            <Link to="/notifications" className="relative flex size-9 items-center justify-center" aria-label="Notifications">
              <FigmaIcon name="bell" />
              {unread > 0 && <span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-[#2458dc]" />}
            </Link>
            <button type="button" className="flex size-[34px] items-center justify-center rounded-2xl bg-[#f5f7fb] text-xs text-[#67758c]" aria-label="Account menu" onClick={() => setOverlay({ type: 'account-menu' })}>
              {account?.initials}
            </button>
          </div>
        </header>
        <main className="flex-1 px-5 py-7 lg:px-8 lg:py-10">
          <div className="mb-7 flex flex-wrap items-center justify-between gap-4 lg:mb-8">
            <div>
              {back && <Link to={back.to} className="mb-3 inline-flex text-sm font-medium text-[#2458dc]">{back.label}</Link>}
              <h1 className="font-display text-[28px] leading-[39px] font-semibold break-words lg:text-[32px] lg:leading-[45px]">{title}</h1>
              {subtitle && <div className="mt-1 text-sm leading-5 text-[#67758c]">{subtitle}</div>}
            </div>
            {actions && <div className="w-full lg:w-auto [&_a]:w-full [&_button]:w-full lg:[&_a]:w-auto lg:[&_button]:w-auto">{actions}</div>}
          </div>
          {children}
          <footer className="mt-8 flex items-center gap-2 text-[11px] leading-[15px] font-medium text-[#67758c]">
            <span>© 2026 Citi Prime Brokerage. All rights reserved.</span>
            <span className="hidden flex-1 lg:block" />
            {updated && (
              <span className="hidden items-center gap-2 lg:flex">
                <FigmaIcon name="clock" />
                Last updated {updated}
              </span>
            )}
          </footer>
        </main>
      </div>
    </div>
  )
}
