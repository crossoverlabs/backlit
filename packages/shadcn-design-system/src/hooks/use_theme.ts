import * as React from 'react'

import { ThemeContext } from '../lib/theme.ts'
import type { ThemeContextValue } from '../components/theme_provider.tsx'

/**
 * Returns the selected theme, the theme that the page shows, and a function
 * that selects a theme. Call it inside `ThemeProvider`.
 */
export function useTheme(): ThemeContextValue {
  const context = React.use(ThemeContext)

  if (!context) {
    throw new Error('useTheme must be used inside <ThemeProvider>.')
  }

  return context
}
