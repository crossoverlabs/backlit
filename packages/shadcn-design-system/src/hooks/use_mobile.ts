import * as React from 'react'

/**
 * True below Tailwind's `md` breakpoint (768px). The sidebar uses `md:` classes,
 * so this query and the CSS must use the same width.
 */
const MOBILE_QUERY = '(max-width: 767px)'

function subscribeToMobileQuery(onChange: () => void): () => void {
  const query = window.matchMedia(MOBILE_QUERY)
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}

function getIsMobile(): boolean {
  return window.matchMedia(MOBILE_QUERY).matches
}

/**
 * Returns true when the viewport is narrower than Tailwind's `md` breakpoint.
 */
export function useIsMobile(): boolean {
  return React.useSyncExternalStore(subscribeToMobileQuery, getIsMobile, () => false)
}
