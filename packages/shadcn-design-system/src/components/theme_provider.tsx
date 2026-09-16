import * as React from 'react'

import {
  DEFAULT_THEME_STORAGE_KEY,
  ThemeContext,
  applyTheme,
  getSystemTheme,
  isTheme,
  readStoredTheme,
  subscribeToSystemTheme,
  writeStoredTheme,
} from '../lib/theme.ts'

/**
 * The theme that a user selects. `system` follows the color scheme of the
 * operating system.
 */
export type Theme = 'light' | 'dark' | 'system'

/**
 * The theme that the page shows. A `system` theme resolves to one of these
 * values.
 */
export type ResolvedTheme = 'light' | 'dark'

/**
 * The value that `useTheme` returns.
 */
export type ThemeContextValue = {
  /**
   * The theme that the user selected.
   */
  theme: Theme

  /**
   * The theme that the page shows. It is `forcedTheme` when that value is set.
   */
  resolvedTheme: ResolvedTheme

  /**
   * The theme that the provider locks the page to. A locked page ignores
   * the selected theme.
   */
  forcedTheme: ResolvedTheme | undefined

  /**
   * Selects a theme and stores it.
   */
  setTheme: (theme: Theme) => void
}

/**
 * Stores the selected theme and applies it to `<html>`. Use `useTheme` inside
 * this provider to read or change the theme.
 *
 * The provider follows the operating system when the theme is `system`, and it
 * copies a change from another browser tab. A `forcedTheme` locks the page to
 * one theme, for example in Storybook.
 */
export function ThemeProvider({
  children,
  defaultTheme = 'system',
  storageKey = DEFAULT_THEME_STORAGE_KEY,
  forcedTheme,
  disableTransitionOnChange = true,
}: {
  children: React.ReactNode
  defaultTheme?: Theme
  storageKey?: string
  forcedTheme?: ResolvedTheme | undefined
  disableTransitionOnChange?: boolean
}) {
  const [theme, setTheme] = React.useState(() => readStoredTheme(storageKey) ?? defaultTheme)
  const systemTheme = React.useSyncExternalStore(
    subscribeToSystemTheme,
    getSystemTheme,
    () => 'light' as const
  )
  const resolvedTheme = forcedTheme ?? (theme === 'system' ? systemTheme : theme)

  React.useLayoutEffect(() => {
    applyTheme(resolvedTheme, disableTransitionOnChange)
  }, [resolvedTheme, disableTransitionOnChange])

  React.useEffect(() => {
    function syncFromOtherTab(event: StorageEvent) {
      if (event.key === storageKey) {
        setTheme(isTheme(event.newValue) ? event.newValue : defaultTheme)
      }
    }

    window.addEventListener('storage', syncFromOtherTab)
    return () => window.removeEventListener('storage', syncFromOtherTab)
  }, [storageKey, defaultTheme])

  const changeTheme = React.useCallback(
    (nextTheme: Theme) => {
      writeStoredTheme(storageKey, nextTheme)
      setTheme(nextTheme)
    },
    [storageKey]
  )

  const value = React.useMemo(
    () => ({ theme, resolvedTheme, forcedTheme, setTheme: changeTheme }),
    [theme, resolvedTheme, forcedTheme, changeTheme]
  )

  return <ThemeContext value={value}>{children}</ThemeContext>
}
