import type { Theme } from '../components/theme_provider.tsx'
import { DARK_COLOR_SCHEME_QUERY, DEFAULT_THEME_STORAGE_KEY } from './theme.ts'

/**
 * Returns a script that applies the stored theme before the page paints.
 * Put the script inline in `<head>`. Without it, the page can show the wrong
 * theme until React runs.
 *
 * Use the same `storageKey` and `defaultTheme` values as `ThemeProvider`.
 */
export function getThemeScript({
  storageKey = DEFAULT_THEME_STORAGE_KEY,
  defaultTheme = 'system',
}: {
  storageKey?: string
  defaultTheme?: Theme
} = {}): string {
  const key = JSON.stringify(storageKey)
  const fallback = JSON.stringify(defaultTheme)
  const query = JSON.stringify(DARK_COLOR_SCHEME_QUERY)

  return `(function(){var t=${fallback};try{var s=localStorage.getItem(${key});if(s==='light'||s==='dark'||s==='system'){t=s}}catch(e){}var r=t==='system'?(matchMedia(${query}).matches?'dark':'light'):t;var e=document.documentElement;e.classList.remove('light','dark');e.classList.add(r);e.style.colorScheme=r})()`
}
