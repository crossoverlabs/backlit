import { useCallback, useMemo, useSyncExternalStore } from 'react'

import type { RouterAdapterContract } from '../../src/main.ts'

const HISTORY_ORIGIN = 'http://history.invalid'

export type RecordedNavigation = {
  to: string
  shouldReplace: boolean | undefined
  shouldScroll: boolean | undefined
}

/**
 * Working in-memory router with a real history stack for testing push, replace,
 * scroll options, and browser Back/Forward transitions.
 */
export function createHistoryTestRouter(initialPath: string) {
  const entries = [initialPath]
  let index = 0
  const navigations: RecordedNavigation[] = []
  const listeners = new Set<() => void>()

  const notify = () => {
    for (const listener of listeners) {
      listener()
    }
  }

  const subscribe = (listener: () => void) => {
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  }

  const currentPath = () => entries[index] ?? initialPath

  const navigate = (to: string, options?: { replace?: boolean; scroll?: boolean }) => {
    navigations.push({ to, shouldReplace: options?.replace, shouldScroll: options?.scroll })
    if (options?.replace === true) {
      entries[index] = to
    } else {
      entries.splice(index + 1)
      entries.push(to)
      index = entries.length - 1
    }
    notify()
  }

  const back = () => {
    if (index > 0) {
      index -= 1
      notify()
    }
  }

  const forward = () => {
    if (index < entries.length - 1) {
      index += 1
      notify()
    }
  }

  const router: RouterAdapterContract = {
    Link({ to, children, ...rest }) {
      return (
        <a
          href={to}
          {...rest}
          onClick={(event) => {
            event.preventDefault()
            navigate(to)
          }}
        >
          {children}
        </a>
      )
    },
    useLocation() {
      const current = useSyncExternalStore(subscribe, currentPath, currentPath)
      return useMemo(() => {
        const url = new URL(current, HISTORY_ORIGIN)
        return { pathname: url.pathname, search: url.search }
      }, [current])
    },
    useNavigate() {
      return useCallback((to: string, options?: { replace?: boolean; scroll?: boolean }) => {
        navigate(to, options)
      }, [])
    },
    // oxlint-disable-next-line @eslint-react/no-unnecessary-use-prefix -- RouterAdapterContract names this hook `useIsNavigating`
    useIsNavigating() {
      return false
    },
    // oxlint-disable-next-line @eslint-react/no-unnecessary-use-prefix -- RouterAdapterContract names this hook `useNavigationBlocker`
    useNavigationBlocker() {
      return {
        isBlocked: false,
        proceed() {},
        cancel() {},
      }
    },
  }

  return {
    router,
    entries,
    navigations,
    currentPath,
    back,
    forward,
  }
}
