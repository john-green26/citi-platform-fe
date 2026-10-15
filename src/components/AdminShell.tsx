import { type ReactNode, useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { FigmaIcon, type FigmaIconName } from '@/components/FigmaIcon'
import { Logo } from '@/components/Logo'
import { ProfileMenu } from '@/components/ProfileMenu'
import { cn } from '@/lib/utils'
import { useWealth } from '@/wealth-context'

const items: { to: string; label: string; icon: FigmaIconName; end?: boolean }[] = [
  { to: '/admin', label: 'Dashboard', icon: 'grid', end: true },
  { to: '/admin/clients', label: 'Clients', icon: 'user' },
  { to: '/admin/assets', label: 'Assets', icon: 'bond' },
  { to: '/admin/investments', label: 'Investments', icon: 'chart' },
  { to: '/admin/funds', label: 'Funds', icon: 'wallet' },
  { to: '/admin/transactions', label: 'Transactions', icon: 'arrow' },
  { to: '/admin/kyc', label: 'KYC management', icon: 'shield' },
  { to: '/admin/documents', label: 'Documents', icon: 'file' },
  { to: '/admin/reports', label: 'Reports', icon: 'chart' },
  { to: '/admin/audit', label: 'Audit logs', icon: 'clock20' },
  { to: '/admin/users', label: 'User management', icon: 'user' },
  { to: '/admin/settings', label: 'Settings', icon: 'grid' },
]

export function AdminShell({ crumb, title, subtitle, actions, back, eyebrow, children }: { crumb?: string; title: string; subtitle?: string; actions?: ReactNode; back?: { to: string; label: string }; eyebrow?: string; children: ReactNode }) {
  const trail = crumb ?? title
  const { data, setOverlay } = useWealth()
  const [open, setOpen] = useState(false)
  return (
    <div className="min-h-screen bg-[#f5f7fb] lg:grid lg:grid-cols-[260px_1fr]">
      <aside className="sticky top-0 hidden min-h-dvh w-[260px] shrink-0 flex-col gap-3 self-start overflow-visible border-r border-[#e3e8f0] bg-white p-5 lg:flex">
        <Logo />
        <p className="shrink-0 text-[11px] leading-[15px] font-medium whitespace-nowrap text-[#67758c]">MANAGER WORKSPACE</p>
        <nav className="flex flex-col gap-1 overflow-visible">
          {items.map((item) => (
            <Item key={item.to} {...item} />
          ))}
        </nav>
        <div className="min-h-4 flex-1" />
        <div className="shrink-0">
          <p className="text-sm leading-5 font-medium text-[#101b3e]">{data?.account.displayName}</p>
          <p className="mt-1 text-xs leading-[17px] text-[#67758c]">Administrator</p>
        </div>
        <button type="button" className="flex h-10 w-full shrink-0 items-center gap-2.5 rounded-lg p-3 text-xs whitespace-nowrap text-[#67758c] hover:bg-[#f5f7fb]" onClick={() => setOverlay({ type: 'logout' })}>
          <FigmaIcon name="logout" />
          Log out
        </button>
      </aside>
      <div className="flex min-w-0 flex-col">
        <header className="flex h-[72px] items-center gap-4 bg-white px-5 lg:px-8">
          <button type="button" className="flex size-10 items-center justify-center rounded-lg bg-[#f5f7fb] lg:hidden" aria-label="Open menu" onClick={() => setOpen(true)}>
            <FigmaIcon name="menu" />
          </button>
          <div className="hidden items-center gap-4 text-xs leading-[17px] text-[#67758c] lg:flex">
            <span>Manager workspace</span>
            <FigmaIcon name="chevron" />
            <span className="text-[#1b2846]">{trail}</span>
          </div>
          <AdminProfile />
        </header>
        <main className="flex-1 px-5 py-8 lg:px-8 lg:py-10">
          {back && <Link to={back.to} className="mb-6 block text-sm font-medium text-[#2458dc]">{back.label}</Link>}
          <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
            <div>
              {eyebrow && <p className="mb-3 text-xs leading-[17px] text-[#67758c]">{eyebrow}</p>}
              <h1 className="font-display text-[20px] leading-7 font-semibold break-words lg:text-[32px] lg:leading-[45px]">{title}</h1>
              {subtitle && <p className="mt-3 text-sm leading-5 text-[#67758c]">{subtitle}</p>}
            </div>
            {actions}
          </div>
          {children}
        </main>
      </div>
      {open && (
        <div className="fixed inset-0 z-50 overflow-auto bg-white p-6 lg:hidden">
          <div className="flex items-center justify-between">
            <Logo />
            <button type="button" className="text-sm text-[#2458dc]" onClick={() => setOpen(false)}>Close</button>
          </div>
          <nav className="mt-8 flex flex-col">
            {items.map((item) => (
              <Item key={item.to} {...item} onClick={() => setOpen(false)} />
            ))}
          </nav>
        </div>
      )}
    </div>
  )
}

function AdminProfile() {
  const { data, setOverlay } = useWealth()
  return (
    <ProfileMenu
      className="ml-auto hidden lg:block"
      initials={data?.account.initials ?? ''}
      name={data?.account.displayName ?? ''}
      detail="Administrator"
      links={[{ to: '/admin/settings', label: 'Settings' }]}
      onLogout={() => setOverlay({ type: 'logout' })}
    />
  )
}

function Item({ to, label, icon, end = false, onClick }: { to: string; label: string; icon: FigmaIconName; end?: boolean; onClick?: () => void }) {
  return (
    <NavLink to={to} end={end} onClick={onClick} className={({ isActive }) => cn('flex h-10 w-full items-center gap-2.5 rounded-lg p-3 text-xs whitespace-nowrap', isActive ? 'bg-[#edf3ff] text-[#67758c]' : 'text-[#67758c] hover:bg-[#f5f7fb]')}>
      <FigmaIcon name={icon} />
      {label}
    </NavLink>
  )
}
