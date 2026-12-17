/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { Icon, ProgressBar, Skeleton } from '@usebacklit/design-system'
import {
  useManifest,
  useNavigation,
  useIsBacklitBusy,
  useRouter,
  type NavigationEntry,
} from '@usebacklit/ui'
import type React from 'react'
import { useState } from 'react'

/** Staggered placeholder widths for the sidebar while the manifest loads. */
const SIDEBAR_SKELETON_WIDTHS = ['72%', '56%', '84%', '64%', '48%'] as const

/**
 * The default shell of Backlit: a raised full-width header with the sidebar
 * toggle, app brand and slash breadcrumbs, a sidebar on the body, and an inset
 * content panel.
 *
 * Uses only the public exports of `@usebacklit/ui` and the public components of
 * `@usebacklit/design-system`, so an app can copy this file and change the copy
 * with no extra imports.
 */
export function DefaultShell({
  transformNavigation,
  sidebarOpen,
  onSidebarOpenChange,
  children,
}: {
  transformNavigation?: (entries: NavigationEntry[]) => NavigationEntry[]
  sidebarOpen?: boolean
  onSidebarOpenChange?: (open: boolean) => void
  children: React.ReactNode
}): React.ReactElement {
  const [isInternalSidebarOpen, setIsInternalSidebarOpen] = useState(true)
  const isSidebarOpen = sidebarOpen ?? isInternalSidebarOpen

  const { Link } = useRouter()
  const { manifest, state: manifestState } = useManifest()
  const entries = useNavigation(transformNavigation)
  const isBusy = useIsBacklitBusy()

  const isManifestLoading = manifest === null && manifestState === 'loading'
  const activeEntry = entries.find((entry) => entry.active)
  const crumbs = activeEntry === undefined ? [] : [activeEntry.label]
  const appTitle = manifest?.title ?? ''
  const appInitial = appTitle.at(0) ?? ''

  const toggleSidebar = () => {
    const shouldOpenSidebar = !isSidebarOpen
    if (sidebarOpen === undefined) {
      setIsInternalSidebarOpen(shouldOpenSidebar)
    }
    onSidebarOpenChange?.(shouldOpenSidebar)
  }

  return (
    <div
      data-slot="shell"
      data-sidebar-open={isSidebarOpen}
      className="group flex min-h-screen flex-col bg-shell-body text-shell-panel-foreground"
    >
      <ProgressBar active={isBusy} />
      <header
        data-slot="shell-header"
        className="flex h-14 shrink-0 items-center border-b border-shell-header-border bg-shell-header px-4 text-shell-header-foreground"
      >
        {/* 16px header padding + 224px brand block = 240px, matching the 192px sidebar + 48px panel padding. */}
        <div data-slot="shell-brand" className="flex w-56 shrink-0 items-center gap-2 pr-4">
          <button
            type="button"
            data-slot="shell-sidebar-toggle"
            aria-label="Toggle sidebar"
            aria-expanded={isSidebarOpen}
            onClick={toggleSidebar}
            className="inline-flex size-7 shrink-0 items-center justify-center rounded-md text-sidebar-foreground transition-colors hover:bg-sidebar-accent hover:text-shell-header-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sidebar-ring"
          >
            <Icon name="sidebar" className="size-4" aria-hidden />
          </button>
          {appTitle.length > 0 ? (
            <>
              <span
                data-slot="shell-logo"
                aria-hidden="true"
                className="grid size-7 shrink-0 place-items-center rounded-md bg-shell-header-foreground text-xs font-bold text-shell-header"
              >
                {appInitial}
              </span>
              <span
                data-slot="shell-title"
                className="truncate text-sm font-semibold text-shell-header-foreground"
              >
                {appTitle}
              </span>
            </>
          ) : null}
        </div>
        <nav
          aria-label="Breadcrumb"
          data-slot="shell-breadcrumbs"
          className="flex min-w-0 flex-1 items-center text-sm text-muted-foreground"
        >
          <ol className="flex min-w-0 items-center gap-2.5">
            {crumbs.map((label, index) => (
              <li key={label} data-slot="shell-breadcrumb" className="flex items-center gap-2.5">
                {index > 0 ? (
                  <span
                    data-slot="shell-breadcrumb-separator"
                    aria-hidden="true"
                    className="text-muted-foreground"
                  >
                    /
                  </span>
                ) : null}
                <span
                  aria-current="page"
                  className="truncate font-medium text-shell-header-foreground"
                >
                  {label}
                </span>
              </li>
            ))}
          </ol>
        </nav>
      </header>
      <div data-slot="shell-body" className="flex flex-1">
        {isSidebarOpen ? (
          // beacon-allow ui-component-design: A component that chooses only chooses — default_shell.tsx ships as one self-contained file that an app copies with no local imports, so the loading and loaded sidebar states cannot live in separate component files
          isManifestLoading ? (
            <nav
              aria-label="Main"
              data-slot="shell-sidebar"
              aria-busy="true"
              className="flex w-48 shrink-0 flex-col bg-sidebar px-3 py-6 text-sm text-sidebar-foreground"
            >
              <div
                data-slot="shell-sidebar-skeleton"
                role="status"
                aria-label="Loading navigation"
                className="flex flex-col gap-0.5 px-2"
              >
                {SIDEBAR_SKELETON_WIDTHS.map((width) => (
                  <div key={width} className="flex h-7 items-center">
                    <Skeleton width={width} height={14} />
                  </div>
                ))}
              </div>
            </nav>
          ) : (
            <nav
              aria-label="Main"
              data-slot="shell-sidebar"
              className="flex w-48 shrink-0 flex-col bg-sidebar px-3 py-6 text-sm text-sidebar-foreground"
            >
              <ul className="flex flex-col gap-0.5">
                {entries.map((entry) => (
                  <li key={entry.to} data-slot="shell-nav-item">
                    <Link
                      to={entry.to}
                      {...(entry.active ? { 'aria-current': 'page' as const } : {})}
                      className="flex h-7 items-center rounded-md px-2 text-sm text-sidebar-foreground transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sidebar-ring aria-[current=page]:bg-sidebar-accent aria-[current=page]:font-medium aria-[current=page]:text-sidebar-accent-foreground"
                    >
                      <span className="truncate">{entry.label}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          )
        ) : null}
        <main
          data-slot="shell-panel"
          aria-busy={isBusy || undefined}
          className="m-2 min-w-0 flex-1 rounded-2xl bg-shell-panel px-12 pt-8 pb-12 text-shell-panel-foreground shadow-shell-panel group-data-[sidebar-open=true]:ml-0"
        >
          {children}
        </main>
      </div>
    </div>
  )
}
