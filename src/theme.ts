import { useEffect, useState } from 'react'

/* One small module owns the theme. The initial paint is set by the inline
   script in index.html (before CSS, so there is no flash); this module is
   for flipping it after load, keeping localStorage, the OS preference and
   the theme-color meta in step, and letting components subscribe. */

export type Theme = 'light' | 'dark'

const KEY = 'f31-theme'
const LIGHT_META = '#f6f6f3'
const DARK_META = '#0d060b'
/* how long surface transitions run after a flip. 160ms is one short breath:
   long enough that the swap reads as a fade, short enough that the toggle
   feels instant. Overlapping clicks clear the pending removal so rapid
   flipping never leaves a stale .theming class behind. */
const THEMING_MS = 160
let flipTimer = 0

/** The theme this module dispatched, so listeners get a typed detail. */
export type ThemeEvent = CustomEvent<Theme>

function readSaved(): Theme | null {
  try {
    const v = localStorage.getItem(KEY)
    return v === 'dark' || v === 'light' ? v : null
  } catch {
    return null
  }
}

export function getTheme(): Theme {
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'
}

export function setTheme(next: Theme, { persist = true }: { persist?: boolean } = {}): void {
  document.documentElement.dataset.theme = next
  if (persist) {
    try {
      localStorage.setItem(KEY, next)
    } catch {
      /* private mode: the session flip still works, it just won't persist */
    }
  }
  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta) meta.setAttribute('content', next === 'dark' ? DARK_META : LIGHT_META)
  window.dispatchEvent(new CustomEvent<Theme>('f31:theme', { detail: next }))
}

export function flipTheme(): void {
  const root = document.documentElement
  /* animate surface colour swaps for a brief window, unless motion is off.
     A rapid second click restarts the window instead of stacking timers. */
  if (!root.classList.contains('reduce')) {
    root.classList.add('theming')
    window.clearTimeout(flipTimer)
    flipTimer = window.setTimeout(() => root.classList.remove('theming'), THEMING_MS)
  }
  setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark')
}

/* React subscription. Follows cross-tab storage and live OS theme flips
   when the visitor hasn't pinned an explicit choice.
   The tuple return is typed as a tuple on purpose: as a plain array literal
   the element type collapses to `Theme | (() => void)`, so every consumer
   destructuring `[theme]` would lose the union and index lookups like
   `SNAKE[theme]` would stop type-checking. */
export function useTheme(): readonly [Theme, () => void] {
  const [theme, setThemeState] = useState<Theme>(getTheme)
  useEffect(() => {
    const onFlip = (event: Event) => {
      const detail = (event as ThemeEvent).detail
      setThemeState(detail ?? getTheme())
    }
    const onStorage = (event: StorageEvent) => {
      if (event.key && event.key !== KEY) return
      const saved = readSaved()
      if (saved) setTheme(saved, { persist: false })
    }
    const mq = typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-color-scheme: dark)')
      : null
    const onSystem = (event: MediaQueryListEvent) => {
      if (readSaved()) return
      setTheme(event.matches ? 'dark' : 'light', { persist: false })
    }

    window.addEventListener('f31:theme', onFlip)
    window.addEventListener('storage', onStorage)
    mq?.addEventListener?.('change', onSystem)
    return () => {
      window.removeEventListener('f31:theme', onFlip)
      window.removeEventListener('storage', onStorage)
      mq?.removeEventListener?.('change', onSystem)
    }
  }, [])
  return [theme, flipTheme] as const
}
