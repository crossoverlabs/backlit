import type React from 'react'
import { useState, useSyncExternalStore } from 'react'
import { onTestFinished } from 'vitest'

import {
  BacklitProvider,
  DefaultShell,
  useRouter,
  type NavigationEntry,
  type RouterAdapterContract,
} from '../../src/main.ts'
import { createMemoryRouter } from '../../src/routers/memory_router.ts'
import { fakeServer, success } from './backlit_server.tsx'
import { NoteBlock, noteBlock } from './blocks.tsx'
import { MANIFEST } from './manifest.ts'

/** Manifest with two navigation entries ("Invoices" and "Customers"). */
export const SHELL_MANIFEST = {
  ...MANIFEST,
  navigation: [
    { label: 'Invoices', to: { resource: 'invoices', view: 'index' } },
    { label: 'Customers', to: { resource: 'customers', view: 'index' } },
  ],
}

/** A fake server preloaded with `SHELL_MANIFEST` and the two list views. */
export function shellServer() {
  return fakeServer({
    '/backlit/manifest': SHELL_MANIFEST,
    '/backlit/views/invoices/index': success([noteBlock('All invoices')]),
    '/backlit/views/customers/index': success([noteBlock('All customers')]),
  })
}

/**
 * Turns on `.dark` on `document.documentElement` for the current test and
 * removes it when the test finishes.
 */
export function enableDarkMode(): void {
  document.documentElement.classList.add('dark')
  onTestFinished(() => {
    document.documentElement.classList.remove('dark')
  })
}

/**
 * A memory router whose `usePending()` value can be toggled by a test, so a
 * test can observe how `DefaultShell` reacts while a router navigation is in
 * flight.
 */
export function routerWithPending(initialPath: string) {
  const base = createMemoryRouter(initialPath)
  let pending = false
  const listeners = new Set<() => void>()

  const router: RouterAdapterContract = {
    ...base,
    usePending() {
      return useSyncExternalStore(
        (listener) => {
          listeners.add(listener)
          return () => {
            listeners.delete(listener)
          }
        },
        () => pending
      )
    },
  }

  return {
    router,
    setPending(next: boolean) {
      pending = next
      for (const listener of listeners) {
        listener()
      }
    },
  }
}

/**
 * Wraps children in a `BacklitProvider` configured with `router` (or a new
 * memory router at `path`) and `fetch`.
 */
export function shellProvider(
  path: string,
  options: {
    fetch: typeof globalThis.fetch
    router?: RouterAdapterContract
    basePath?: string
  }
) {
  const router = options.router ?? createMemoryRouter(path)

  function Provider({ children }: { children: React.ReactNode }) {
    return (
      <BacklitProvider
        router={router}
        endpoint="/backlit"
        fetch={options.fetch}
        components={{ note: NoteBlock }}
        {...(options.basePath !== undefined ? { basePath: options.basePath } : {})}
      >
        {children}
      </BacklitProvider>
    )
  }

  return { Provider }
}

/**
 * Stateful parent controlling `DefaultShell`'s `sidebarOpen` prop, recording
 * each `onSidebarOpenChange` value in `changes`.
 */
export function ControlledShell({
  initialOpen,
  onChange,
  navigation,
  children,
}: {
  initialOpen: boolean
  onChange: (open: boolean) => void
  navigation?: (entries: NavigationEntry[]) => NavigationEntry[]
  children: React.ReactNode
}): React.ReactElement {
  const [open, setOpen] = useState(initialOpen)

  return (
    <DefaultShell
      sidebarOpen={open}
      onSidebarOpenChange={(next) => {
        onChange(next)
        setOpen(next)
      }}
      {...(navigation !== undefined ? { navigation } : {})}
    >
      {children}
    </DefaultShell>
  )
}

/** A custom navigation transform that appends a "Reports" custom page entry. */
export function withReportsEntry(entries: NavigationEntry[]): NavigationEntry[] {
  return [...entries, { label: 'Reports', to: '/reports' }]
}

/** Renders a link through the active Backlit router adapter. */
export function ShellLink({ to, label }: { to: string; label: string }): React.ReactElement {
  const { Link } = useRouter()
  return <Link to={to}>{label}</Link>
}

/**
 * Returns every element inside `document` with `data-slot="<slot>"`, for parts
 * with no ARIA role and no visible text (such as aria-hidden skeleton bars or
 * verifying absent non-role brand spans).
 */
export function elementsBySlot(slot: string): Element[] {
  // beacon-allow ui-design-tests: parts with no ARIA role and no visible text (aria-hidden skeleton bars and absent brand spans) have only their stable `data-slot` attribute to count them by
  // oxlint-disable-next-line backlit/no-dom-queries -- parts with no ARIA role or visible text have only their stable `data-slot` attribute
  return Array.from(document.querySelectorAll(`[data-slot="${slot}"]`))
}
