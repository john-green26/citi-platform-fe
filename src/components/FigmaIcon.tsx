import arrowAction from '@/assets/icons/icon-arrow-action.svg'
import arrow from '@/assets/icons/icon-arrow.svg'
import bankSm from '@/assets/icons/icon-bank-sm.svg'
import bank from '@/assets/icons/icon-bank.svg'
import bell from '@/assets/icons/icon-bell.svg'
import bond from '@/assets/icons/icon-bond.svg'
import chartSm from '@/assets/icons/icon-chart-sm.svg'
import chart from '@/assets/icons/icon-chart.svg'
import check from '@/assets/icons/icon-check.svg'
import chevron from '@/assets/icons/icon-chevron.svg'
import clock20 from '@/assets/icons/icon-clock-20.svg'
import clock from '@/assets/icons/icon-clock.svg'
import eye from '@/assets/icons/icon-eye.svg'
import file from '@/assets/icons/icon-file.svg'
import help from '@/assets/icons/icon-help.svg'
import grid from '@/assets/icons/icon-grid.svg'
import lockAuth from '@/assets/icons/icon-lock-auth.svg'
import lock from '@/assets/icons/icon-lock.svg'
import logout from '@/assets/icons/icon-logout.svg'
import mail from '@/assets/icons/icon-mail.svg'
import menu from '@/assets/icons/icon-menu.svg'
import plus from '@/assets/icons/icon-plus.svg'
import search from '@/assets/icons/icon-search.svg'
import shield from '@/assets/icons/icon-shield.svg'
import toggleOff from '@/assets/icons/icon-toggle-off.svg'
import toggleOn from '@/assets/icons/icon-toggle-on.svg'
import up20 from '@/assets/icons/icon-up-20.svg'
import up from '@/assets/icons/icon-up.svg'
import user from '@/assets/icons/icon-user.svg'
import wallet from '@/assets/icons/icon-wallet.svg'

const icons = {
  arrow: { src: arrow, width: 20, height: 20 },
  arrowAction: { src: arrowAction, width: 20, height: 20 },
  bank: { src: bank, width: 20, height: 20 },
  bankSm: { src: bankSm, width: 18, height: 18 },
  bell: { src: bell, width: 20, height: 20 },
  bond: { src: bond, width: 20, height: 20 },
  chart: { src: chart, width: 20, height: 20 },
  chartSm: { src: chartSm, width: 18, height: 18 },
  check: { src: check, width: 20, height: 20 },
  chevron: { src: chevron, width: 14, height: 14 },
  clock: { src: clock, width: 14, height: 14 },
  clock20: { src: clock20, width: 20, height: 20 },
  eye: { src: eye, width: 16, height: 16 },
  file: { src: file, width: 20, height: 20 },
  help: { src: help, width: 20, height: 20 },
  grid: { src: grid, width: 20, height: 20 },
  lock: { src: lock, width: 20, height: 20 },
  lockAuth: { src: lockAuth, width: 18, height: 18 },
  logout: { src: logout, width: 20, height: 20 },
  mail: { src: mail, width: 20, height: 20 },
  menu: { src: menu, width: 18, height: 18 },
  plus: { src: plus, width: 20, height: 20 },
  search: { src: search, width: 20, height: 20 },
  shield: { src: shield, width: 20, height: 20 },
  toggleOff: { src: toggleOff, width: 44, height: 28 },
  toggleOn: { src: toggleOn, width: 44, height: 28 },
  up: { src: up, width: 18, height: 18 },
  up20: { src: up20, width: 20, height: 20 },
  user: { src: user, width: 20, height: 20 },
  wallet: { src: wallet, width: 20, height: 20 },
} as const

export type FigmaIconName = keyof typeof icons

export function FigmaIcon({ name }: { name: FigmaIconName }) {
  const icon = icons[name]
  return <img alt="" src={icon.src} width={icon.width} height={icon.height} />
}
