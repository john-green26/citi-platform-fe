import {
  ArrowUpRight,
  Bell,
  Building2,
  ChevronRight,
  LayoutGrid,
  LineChart,
  LogOut,
  Menu,
  Plus,
  Search,
  Shield,
  UserRound,
  Wallet,
} from 'lucide-react'
import { type ReactNode } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { Logo } from '@/components/Logo'
import { useWealth } from '@/wealth'
import { cn } from '@/lib/utils'

const workspace = [
  { to: '/', label: 'Portfolio overview', icon: LayoutGrid, end: true },
  { to: '/investments/trading', label: 'Trading', icon: LineChart },
  { to: '/investments/bonds', label: 'Bonds', icon: Building2 },
  { to: '/investments/deposits', label: 'Deposit accounts', icon: Building2 },
]

const manage = [
  { to: '/funding', label: 'Funding', icon: Wallet },
  { to: '/add-funds', label: 'Add funds', icon: Plus },
  { to: '/withdraw', label: 'Withdraw funds', icon: ArrowUpRight },
  { to: '/account', label: 'Account details', icon: UserRound },
  { to: '/security', label: 'Security', icon: Shield },
]

function Item({ to, label, icon: Icon, end = false }: { to: string; label: string; icon: typeof LayoutGrid; end?: boolean }) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        cn(
          'flex h-11 w-full items-center gap-2.5 rounded-lg px-3 text-[13px]',
          isActive ? 'bg-[#edf3ff] text-[#2458dc]' : 'text-[#67758c] hover:bg-[#f5f7fb]',
        )
      }
    >
      <Icon className="size-5" />
      {label}
    </NavLink>
  )
}

export function Shell({
  crumb,
  title,
  subtitle,
  actions,
  children,
}: {
  crumb: string
  title: string
  subtitle?: string
  actions?: ReactNode
  children: ReactNode
}) {
  const { data, setOverlay } = useWealth()
  const account = data?.account
  const unread = data?.notifications.unread ?? 0
  const navigate = useNavigate()

  return (
    <div className="min-h-screen bg-[#f5f7fb] lg:grid lg:grid-cols-[232px_1fr]">
      <aside className="hidden min-h-screen flex-col border-r border-[#e3e8f0] bg-white px-5 py-7 lg:flex">
        <Logo />
        <p className="mt-6 text-xs tracking-[0.7px] text-[#896b24]">GOLD ACCOUNT</p>
        <nav className="mt-8">
          <p className="mb-2 text-[11px] font-medium tracking-wide text-[#67758c]">WORKSPACE</p>
          <div className="flex flex-col gap-2">
            {workspace.map((item) => (
              <Item key={item.to} {...item} />
            ))}
          </div>
        </nav>
        <div className="my-6 h-px bg-[#e3e8f0]" />
        <nav>
          <p className="mb-2 text-[11px] font-medium tracking-wide text-[#67758c]">MANAGE</p>
          <div className="flex flex-col gap-2">
            {manage.map((item) => (
              <Item key={item.to} {...item} />
            ))}
          </div>
        </nav>
        <div className="mt-auto pt-8">
          <p className="text-sm font-medium">{account?.displayName}</p>
          <p className="mt-1 text-xs text-[#67758c]">Account ID · {account?.accountId}</p>
          <p className="text-xs text-[#67758c]">{account?.email}</p>
          <button type="button" className="mt-3 flex h-11 w-full items-center gap-2.5 rounded-lg px-3 text-[13px] text-[#67758c] hover:bg-[#f5f7fb]" onClick={() => setOverlay({ type: 'logout' })}>
            <LogOut className="size-5" />
            Logout
          </button>
        </div>
      </aside>
      <div className="flex min-w-0 flex-col">
        <header className="flex h-[72px] items-center gap-3 bg-white px-5 lg:px-8">
          <Logo />
          <button type="button" className="ml-auto flex size-9 items-center justify-center rounded-lg bg-[#f5f7fb] lg:hidden" onClick={() => setOverlay({ type: 'notifications' })} aria-label="Notifications">
            <Bell className="size-5" />
          </button>
          <button type="button" className="flex size-10 items-center justify-center rounded-lg bg-[#f5f7fb] lg:hidden" onClick={() => setOverlay({ type: 'mobile-nav' })} aria-label="Open menu">
            <Menu className="size-5" />
          </button>
          <div className="hidden items-center gap-4 text-sm text-[#67758c] lg:flex">
            <span>Personal wealth</span>
            <ChevronRight className="size-3.5" />
            <span className="text-[#1b2846]">{crumb}</span>
          </div>
          <div className="ml-auto hidden items-center gap-3 lg:flex">
            <span className="rounded-lg bg-[#f5f7fb] px-2 py-1 text-[11px] text-[#67758c]">Design concept · Sample data</span>
            <button type="button" className="flex size-9 items-center justify-center rounded-lg hover:bg-[#f5f7fb]" aria-label="Quick navigation" onClick={() => setOverlay({ type: 'search' })}>
              <Search className="size-5" />
            </button>
            <button type="button" className="relative flex size-9 items-center justify-center rounded-lg hover:bg-[#f5f7fb]" aria-label="Notifications" onClick={() => setOverlay({ type: 'notifications' })}>
              <Bell className="size-5" />
              {unread > 0 && <span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-[#2458dc]" />}
            </button>
            <button type="button" className="flex size-[34px] items-center justify-center rounded-2xl bg-[#f5f7fb] text-xs font-medium" onClick={() => setOverlay({ type: 'account-menu' })}>
              {account?.initials}
            </button>
          </div>
        </header>
        <main className="flex-1 px-5 py-8 pb-24 lg:px-8 lg:pb-10">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="font-display text-[32px] leading-[45px] font-semibold">{title}</h1>
              {subtitle && <p className="mt-1 text-sm text-[#67758c]">{subtitle}</p>}
            </div>
            {actions}
          </div>
          {children}
          <footer className="mt-8 flex flex-wrap items-center justify-between gap-3 text-[11px] text-[#67758c]">
            <span>© 2026 Citi Prime Brokerage. All rights reserved.</span>
            <button type="button" className="hover:text-[#2458dc]" onClick={() => navigate(locationAware())}>
              {crumb === 'Welcome, Alexander' ? 'View funded portfolio' : 'Preview empty account'}
            </button>
          </footer>
        </main>
        <nav className="fixed inset-x-0 bottom-0 z-20 grid h-[72px] grid-cols-4 border-t border-[#e3e8f0] bg-white lg:hidden">
          <Bottom to="/" label="Overview" icon={LayoutGrid} />
          <Bottom to="/investments/trading" label="Investments" icon={LineChart} />
          <Bottom to="/funding" label="Funding" icon={Wallet} />
          <Bottom to="/account" label="Account" icon={UserRound} />
        </nav>
      </div>
    </div>
  )
}

function locationAware() {
  return window.location.pathname === '/welcome' ? '/' : '/welcome'
}

function Bottom({ to, label, icon: Icon }: { to: string; label: string; icon: typeof LayoutGrid }) {
  return (
    <NavLink to={to} end={to === '/'} className={({ isActive }) => cn('flex flex-col items-center justify-center gap-1 text-[11px]', isActive ? 'text-[#2458dc]' : 'text-[#67758c]')}>
      <Icon className="size-5" />
      {label}
    </NavLink>
  )
}
