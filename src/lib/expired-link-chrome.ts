import { EXPIRED_LINK_TITLE } from '@/lib/portal'

const BLANK_ICON = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'
const DEFAULT_TITLE = 'Citi Prime Brokerage'

let owners = 0
let saved: { title: string; icons: HTMLLinkElement[] } | null = null

function iconLinks(): HTMLLinkElement[] {
  return Array.from(document.querySelectorAll<HTMLLinkElement>('link[rel*="icon"]'))
}

function paintExpiredLinkChrome() {
  document.title = EXPIRED_LINK_TITLE
  for (const titleEl of document.querySelectorAll('title')) titleEl.textContent = EXPIRED_LINK_TITLE
  iconLinks().forEach((link) => link.remove())
  const icon = document.createElement('link')
  icon.rel = 'icon'
  icon.href = BLANK_ICON
  document.head.appendChild(icon)
}

/** Set the expired-link tab immediately. Safe to call again while the view stays open. */
export function showExpiredLinkChrome() {
  if (!saved) {
    const title = document.title === EXPIRED_LINK_TITLE ? DEFAULT_TITLE : document.title
    saved = {
      title,
      icons: iconLinks()
        .filter((link) => !link.getAttribute('href')?.startsWith('data:'))
        .map((link) => link.cloneNode(true) as HTMLLinkElement),
    }
  }
  paintExpiredLinkChrome()
}

function restoreExpiredLinkChrome() {
  if (owners > 0 || !saved) return
  const previous = saved
  saved = null
  document.title = previous.title
  const titles = document.querySelectorAll('title')
  if (titles.length === 0) {
    const titleEl = document.createElement('title')
    titleEl.textContent = previous.title
    document.head.appendChild(titleEl)
  } else {
    titles.forEach((titleEl) => { titleEl.textContent = previous.title })
  }
  iconLinks().forEach((link) => link.remove())
  previous.icons.forEach((link) => document.head.appendChild(link))
}

export function holdExpiredLinkChrome() {
  showExpiredLinkChrome()
  owners += 1
  return () => {
    owners = Math.max(0, owners - 1)
    restoreExpiredLinkChrome()
  }
}

export function paintExpiredLinkChromeIfHeld() {
  if (owners > 0) paintExpiredLinkChrome()
}
