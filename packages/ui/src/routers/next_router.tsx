/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

'use client'

import NextLink from 'next/link'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useCallback, useMemo } from 'react'
import type { NavigationBlocker, RouterAdapterContract } from '@usebacklit/ui-core'

const NOOP_BLOCKER: NavigationBlocker = {
  isBlocked: false,
  proceed: () => {},
  cancel: () => {},
}

/**
 * Pass this adapter to `BacklitProvider` in a Next.js client component.
 *
 * Two `RouterAdapterContract` features are intentionally left as no-ops here
 * rather than faked with brittle global workarounds:
 *
 * - `useIsNavigating`: Next.js App Router does not expose global router
 *   transition events (`useLinkStatus` is scoped to `<Link>` descendants).
 *   Faking it globally requires intercepting every `<Link>` click with
 *   `event.preventDefault()`, running per-link `useTransition()`, and syncing
 *   through a module-level store — which breaks when a link unmounts mid-click
 *   (such as inside a dropdown or drawer). Backlit view and zone fetches still
 *   drive `useIsBacklitBusy()` via TanStack Query.
 * - `useNavigationBlocker`: Next.js App Router has no navigation blocker API
 *   and cannot intercept browser Back/Forward. A custom blocker built on
 *   `<Link onNavigate>` still misses browser history navigation and introduces
 *   shared global state for an incomplete guarantee.
 */
export const nextRouter: RouterAdapterContract = {
  Link({ to, ...rest }) {
    return <NextLink href={to} {...rest} />
  },
  useLocation() {
    const pathname = usePathname()
    const params = useSearchParams()
    const search = useMemo(() => {
      const pairs = Array.from(params.entries(), ([entryKey, entryValue]) => {
        const encodedKey = encodeURIComponent(entryKey)
          .replaceAll('%5B', '[')
          .replaceAll('%5D', ']')
        return `${encodedKey}=${encodeURIComponent(entryValue)}`
      })
      return pairs.length === 0 ? '' : `?${pairs.join('&')}`
    }, [params])
    return useMemo(() => ({ pathname, search }), [pathname, search])
  },
  useNavigate() {
    const router = useRouter()
    return useCallback(
      // beacon-allow ui/code-style: `replace` and `scroll` match `RouterAdapterContract.useNavigate` and Next.js router navigation option names.
      (to: string, options?: { replace?: boolean; scroll?: boolean }) => {
        const navigateOptions = { scroll: options?.scroll ?? true }
        if (options?.replace === true) {
          router.replace(to, navigateOptions)
        } else {
          router.push(to, navigateOptions)
        }
      },
      [router]
    )
  },
  // oxlint-disable-next-line @eslint-react/no-unnecessary-use-prefix -- `RouterAdapterContract` names this member `useIsNavigating`; intentionally a no-op because Next.js App Router has no global transition API.
  useIsNavigating() {
    return false
  },
  // oxlint-disable-next-line @eslint-react/no-unnecessary-use-prefix -- `RouterAdapterContract` names this member `useNavigationBlocker`; intentionally a no-op because Next.js App Router has no navigation blocker API.
  useNavigationBlocker() {
    return NOOP_BLOCKER
  },
}
