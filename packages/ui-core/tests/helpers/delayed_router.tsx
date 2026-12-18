import { useCallback, useSyncExternalStore } from 'react'

import { createMemoryRouter, type RouterAdapterContract } from '../../src/main.ts'

/**
 * Call `delayNavigation` to simulate a router that loads the next page.
 * The current location stays visible and `usePending` returns true until
 * the test calls `completeNextNavigation`.
 */
export function createDelayedRouter(initialPath: string) {
  const memoryRouter = createMemoryRouter(initialPath)
  let shouldDelayNavigation = false
  const queuedNavigations: (() => void)[] = []
  const listeners = new Set<() => void>()

  const notifyListeners = () => {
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
  const isPending = () => queuedNavigations.length > 0

  const router: RouterAdapterContract = {
    Link({ to, children, ...rest }) {
      const navigate = memoryRouter.useNavigate()
      return (
        <a
          href={to}
          {...rest}
          onClick={(event) => {
            event.preventDefault()
            if (!shouldDelayNavigation) {
              navigate(to)
              return
            }
            queuedNavigations.push(() => {
              navigate(to)
            })
            notifyListeners()
          }}
        >
          {children}
        </a>
      )
    },
    useLocation: memoryRouter.useLocation,
    useNavigate() {
      const navigate = memoryRouter.useNavigate()
      return useCallback(
        (to: string, options?: { replace?: boolean }) => {
          if (!shouldDelayNavigation) {
            navigate(to, options)
            return
          }
          queuedNavigations.push(() => {
            navigate(to, options)
          })
          notifyListeners()
        },
        [navigate]
      )
    },
    usePending() {
      return useSyncExternalStore(subscribe, isPending)
    },
    useBlocker: memoryRouter.useBlocker,
  }

  return {
    router,
    /** Queue navigations until the test calls `completeNextNavigation` for each one. */
    delayNavigation() {
      shouldDelayNavigation = true
    },
    /** Completes the oldest pending navigation. */
    completeNextNavigation() {
      const navigate = queuedNavigations.shift()
      if (navigate === undefined) {
        throw new Error('No pending navigation to complete')
      }
      navigate()
      notifyListeners()
    },
  }
}
