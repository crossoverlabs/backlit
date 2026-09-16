import * as React from 'react'

import type { ResolvedTheme, Theme, ThemeContextValue } from '../components/theme_provider.tsx'

/**
 * The `localStorage` key for the selected theme, when a host does not set one.
 */
export const DEFAULT_THEME_STORAGE_KEY = 'backlit-ui-theme'

/**
 * The media query that is true when the operating system uses a dark color scheme.
 */
export const DARK_COLOR_SCHEME_QUERY = '(prefers-color-scheme: dark)'

/**
 * The context that `ThemeProvider` writes and `useTheme` reads.
 */
export const ThemeContext = React.createContext<ThemeContextValue | undefined>(undefined)

export function isTheme(value: unknown): value is Theme {
  return value === 'light' || value === 'dark' || value === 'system'
}

/**
 * Returns `undefined` when the stored value is not a theme, or when the
 * browser blocks storage (for example, in a private window).
 */
export function readStoredTheme(storageKey: string): Theme | undefined {
  try {
    const value = localStorage.getItem(storageKey)
    return isTheme(value) ? value : undefined
  } catch {
    return undefined
  }
}

/**
 * Does nothing when the browser blocks storage. The provider then keeps the
 * theme in memory only.
 */
export function writeStoredTheme(storageKey: string, theme: Theme): void {
  try {
    localStorage.setItem(storageKey, theme)
  } catch {
    return
  }
}

export function getSystemTheme(): ResolvedTheme {
  return window.matchMedia(DARK_COLOR_SCHEME_QUERY).matches ? 'dark' : 'light'
}

export function subscribeToSystemTheme(onChange: () => void): () => void {
  const query = window.matchMedia(DARK_COLOR_SCHEME_QUERY)
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}

/**
 * Sets the theme class and the `color-scheme` property on `<html>`. When
 * `disableTransitions` is true, CSS transitions stop until the next frames,
 * so colors change at the same time and do not animate.
 */
export function applyTheme(theme: ResolvedTheme, disableTransitions: boolean): void {
  const root = document.documentElement
  const style = disableTransitions ? document.createElement('style') : undefined

  if (style) {
    style.textContent = '*,*::before,*::after{transition:none!important}'
    document.head.append(style)
  }

  root.classList.remove('light', 'dark')
  root.classList.add(theme)
  root.style.colorScheme = theme

  if (style) {
    window.getComputedStyle(document.body)
    requestAnimationFrame(() => requestAnimationFrame(() => style.remove()))
  }
}
