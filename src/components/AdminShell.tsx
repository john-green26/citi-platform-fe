import { Building2, ChartColumn, LayoutGrid, LineChart, LogOut, Menu, Receipt, Settings, Users, Wallet } from 'lucide-react'
import { type ReactNode, useState } from 'react'
import { NavLink } from 'react-router-dom'
import { Logo } from '@/components/Logo'
import { cn } from '@/lib/utils'
import { useWealth } from '@/wealth'

const links = [
  { to: '/admin', label: 'Overview', icon: LayoutGrid, end: true },
  { to: '/admin/clients', label: 'Clients', icon: Users },
  { to: '/admin/transactions', label: 'Transactions', icon: Receipt },
  { to: '/admin/investments', label: 'Investments', icon: LineChart },
  { to: '/admin/bonds', label: 'Bonds', icon: Building2 },
  { to: '/admin/stocks', label: 'Stocks', icon: ChartColumn },
  { to: '/admin/reports', label: 'Reports', icon: Wallet },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
]

export function AdminShell({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  const { data, setOverlay } = useWealth()
  const [open, setOpen] = useState(false)
  return (
    <div className="min-h-screen bg-[#f5f7fb] lg:grid lg:grid-cols-[232px_1fr]">
      <aside className="hidden min-h-screen flex-col border-r border-[#e3e8f0] bg-white px-5 py-7 lg:flex">
        <Logo />
        <p className="mt-6 text-xs tracking-[0.7px] text-[#896b24]">ADMINISTRATION</p>
        <nav className="mt-8 flex flex-col gap-2">
          {links.map((item) => (
            <Item key={item.to} {...item} />
          ))}
        </nav>
        <button type="button" className="mt-auto flex h-11 items-center gap-2.5 rounded-lg px-3 text-[13px] text-[#67758c] hover:bg-[#f5f7fb]" onClick={() => setOverlay({ type: 'logout' })}>
          <LogOut className="size-5" />
          Logout
        </button>
      </aside>
      <div className="min-w-0">
        <header className="flex h-[72px] items-center gap-3 bg-white px-5 lg:px-8">
          <button type="button" className="flex size-10 items-center justify-center rounded-lg bg-[#f5f7fb] lg:hidden" aria-label="Open menu" onClick={() => setOpen(true)}>
            <Menu className="size-5" />
          </button>
          <p className="text-sm text-[#67758c]">Administration</p>
          <span className="ml-auto text-sm">{data?.account.shortName}</span>
        </header>
        <main className="px-5 py-8 pb-16 lg:px-8">
          <h1 className="font-display text-[32px] leading-[45px] font-semibold">{title}</h1>
          {subtitle && <p className="mt-1 text-sm text-[#67758c]">{subtitle}</p>}
          <div className="mt-8">{children}</div>
        </main>
      </div>
      {open && (
        <div className="fixed inset-0 z-50 overflow-auto bg-white p-6 lg:hidden">
          <div className="flex items-center justify-between">
            <Logo />
            <button type="button" className="text-sm text-[#2458dc]" onClick={() => setOpen(false)}>Close</button>
          </div>
          <nav className="mt-8 flex flex-col gap-2">
            {links.map((item) => (
              <Item key={item.to} {...item} onClick={() => setOpen(false)} />
            ))}
          </nav>
        </div>
      )}
    </div>
  )
}

function Item({ to, label, icon: Icon, end = false, onClick }: { to: string; label: string; icon: typeof LayoutGrid; end?: boolean; onClick?: () => void }) {
  return (
    <NavLink to={to} end={end} onClick={onClick} className={({ isActive }) => cn('flex h-11 items-center gap-2.5 rounded-lg px-3 text-[13px]', isActive ? 'bg-[#edf3ff] text-[#2458dc]' : 'text-[#67758c] hover:bg-[#f5f7fb]')}>
      <Icon className="size-5" />
      {label}
    </NavLink>
  )
}
