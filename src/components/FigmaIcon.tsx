import { cn } from '@/lib/utils'
import arrowAction from '@/assets/icons/icon-arrow-action.svg?raw'
import arrow from '@/assets/icons/icon-arrow.svg?raw'
import bankSm from '@/assets/icons/icon-bank-sm.svg?raw'
import bank from '@/assets/icons/icon-bank.svg?raw'
import bell from '@/assets/icons/icon-bell.svg?raw'
import bond from '@/assets/icons/icon-bond.svg?raw'
import chartSm from '@/assets/icons/icon-chart-sm.svg?raw'
import chart from '@/assets/icons/icon-chart.svg?raw'
import check from '@/assets/icons/icon-check.svg?raw'
import chevron from '@/assets/icons/icon-chevron.svg?raw'
import clock20 from '@/assets/icons/icon-clock-20.svg?raw'
import clock from '@/assets/icons/icon-clock.svg?raw'
import eye from '@/assets/icons/icon-eye.svg?raw'
import file from '@/assets/icons/icon-file.svg?raw'
import help from '@/assets/icons/icon-help.svg?raw'
import grid from '@/assets/icons/icon-grid.svg?raw'
import lockAuth from '@/assets/icons/icon-lock-auth.svg?raw'
import lock from '@/assets/icons/icon-lock.svg?raw'
import logout from '@/assets/icons/icon-logout.svg?raw'
import mail from '@/assets/icons/icon-mail.svg?raw'
import menu from '@/assets/icons/icon-menu.svg?raw'
import plus from '@/assets/icons/icon-plus.svg?raw'
import search from '@/assets/icons/icon-search.svg?raw'
import shield from '@/assets/icons/icon-shield.svg?raw'
import toggleOff from '@/assets/icons/icon-toggle-off.svg'
import toggleOn from '@/assets/icons/icon-toggle-on.svg'
import up20 from '@/assets/icons/icon-up-20.svg?raw'
import up from '@/assets/icons/icon-up.svg?raw'
import user from '@/assets/icons/icon-user.svg?raw'
import wallet from '@/assets/icons/icon-wallet.svg?raw'

const icons = {
  arrow: { markup: arrow, width: 20, height: 20 },
  arrowAction: { markup: arrowAction, width: 20, height: 20 },
  bank: { markup: bank, width: 20, height: 20 },
  bankSm: { markup: bankSm, width: 18, height: 18 },
  bell: { markup: bell, width: 20, height: 20 },
  bond: { markup: bond, width: 20, height: 20 },
  chart: { markup: chart, width: 20, height: 20 },
  chartSm: { markup: chartSm, width: 18, height: 18 },
  check: { markup: check, width: 20, height: 20 },
  chevron: { markup: chevron, width: 14, height: 14 },
  clock: { markup: clock, width: 14, height: 14 },
  clock20: { markup: clock20, width: 20, height: 20 },
  eye: { markup: eye, width: 16, height: 16 },
  file: { markup: file, width: 20, height: 20 },
  help: { markup: help, width: 20, height: 20 },
  grid: { markup: grid, width: 20, height: 20 },
  lock: { markup: lock, width: 20, height: 20 },
  lockAuth: { markup: lockAuth, width: 18, height: 18 },
  logout: { markup: logout, width: 20, height: 20 },
  mail: { markup: mail, width: 20, height: 20 },
  menu: { markup: menu, width: 18, height: 18 },
  plus: { markup: plus, width: 20, height: 20 },
  search: { markup: search, width: 20, height: 20 },
  shield: { markup: shield, width: 20, height: 20 },
  up: { markup: up, width: 18, height: 18 },
  up20: { markup: up20, width: 20, height: 20 },
  user: { markup: user, width: 20, height: 20 },
  wallet: { markup: wallet, width: 20, height: 20 },
} as const

const toggles = {
  toggleOff: { src: toggleOff, width: 44, height: 28 },
  toggleOn: { src: toggleOn, width: 44, height: 28 },
} as const

export type FigmaIconName = keyof typeof icons | keyof typeof toggles

function tint(markup: string) {
  return markup.replace(/\s(?:stroke|fill)="(?!none\b)[^"]*"/gi, (match) => {
    const attribute = match.trim().startsWith('stroke') ? 'stroke' : 'fill'
    return ` ${attribute}="currentColor"`
  })
}

export function FigmaIcon({ name, className }: { name: FigmaIconName; className?: string }) {
  if (name === 'toggleOn' || name === 'toggleOff') {
    const icon = toggles[name]
    return <img alt="" src={icon.src} width={icon.width} height={icon.height} className={className} />
  }
  const icon = icons[name]
  return (
    <span
      aria-hidden
      className={cn('inline-block shrink-0 text-current [&_svg]:block [&_svg]:h-full [&_svg]:w-full', className)}
      style={{ width: icon.width, height: icon.height }}
      dangerouslySetInnerHTML={{ __html: tint(icon.markup) }}
    />
  )
}
