import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { FigmaIcon } from '@/components/FigmaIcon'

export function ProfileMenu({
  initials,
  name,
  detail,
  links,
  onLogout,
  className = '',
}: {
  initials: string
  name: string
  detail: string
  links: { to: string; label: string }[]
  onLogout: () => void
  className?: string
}) {
  const [open, setOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    function onPointer(event: MouseEvent) {
      if (!menuRef.current?.contains(event.target as Node)) setOpen(false)
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])
  const row = 'flex h-10 w-full items-center rounded-lg px-3 text-left text-sm text-[#1b2846] transition-colors hover:bg-[#edf3ff] hover:text-[#2458dc] focus-visible:bg-[#edf3ff] focus-visible:outline-none'
  return (
    <div className={`relative ${className}`} ref={menuRef}>
      <button
        type="button"
        className={`flex size-[34px] items-center justify-center rounded-2xl text-xs transition-colors ${open ? 'bg-[#edf3ff] text-[#2458dc]' : 'bg-[#f5f7fb] text-[#67758c] hover:bg-[#edf3ff]'}`}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Account menu"
        onClick={() => setOpen((value) => !value)}
      >
        {initials}
      </button>
      {open && (
        <div role="menu" className="absolute top-[calc(100%+10px)] right-0 z-30 w-64 rounded-2xl border border-[#e3e8f0] bg-white p-2 shadow-[0_16px_40px_rgba(16,27,62,0.14)]">
          <div className="flex items-center gap-3 px-3 pt-2 pb-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#edf3ff] text-xs font-medium text-[#2458dc]">{initials}</span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-[#101b3e]">{name}</p>
              <p className="mt-0.5 truncate text-xs text-[#67758c]">{detail}</p>
            </div>
          </div>
          <div className="my-1 h-px bg-[#e3e8f0]" />
          {links.map((item) => (
            <Link key={item.to} role="menuitem" to={item.to} className={row} onClick={() => setOpen(false)}>{item.label}</Link>
          ))}
          <div className="my-1 h-px bg-[#e3e8f0]" />
          <button type="button" role="menuitem" className={`${row} gap-2`} onClick={() => { setOpen(false); onLogout() }}>
            <FigmaIcon name="logout" />
            Log out
          </button>
        </div>
      )}
    </div>
  )
}
