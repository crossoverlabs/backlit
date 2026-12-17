import type React from 'react'

import { createMemoryRouter, RouterProvider, useLeaveWarning, useRouter } from '../../src/main.ts'

/**
 * The memory router of `ui-core` at `path`, and a provider that hands it to
 * the tree.
 */
export function routerAt(path: string): {
  Provider: (props: { children: React.ReactNode }) => React.ReactElement
} {
  const router = createMemoryRouter(path)

  function Provider({ children }: { children: React.ReactNode }) {
    return <RouterProvider router={router}>{children}</RouterProvider>
  }

  return { Provider }
}

/**
 * A page of the app. It renders a link and a button from the adapter of
 * `useRouter`, shows the location, and shows a dialog while
 * `useLeaveWarning(hasUnsavedChanges)` blocks navigation.
 */
export function PageProbe({
  hasUnsavedChanges,
}: {
  hasUnsavedChanges: boolean
}): React.ReactElement {
  const { Link, useLocation, useNavigate } = useRouter()
  const location = useLocation()
  const navigate = useNavigate()
  const navigationBlocker = useLeaveWarning(hasUnsavedChanges)

  return (
    <>
      <Link to="/" aria-current="page">
        Home
      </Link>
      <Link to="/invoices">Invoices</Link>
      <button type="button" onClick={() => navigate('/customers')}>
        Customers
      </button>
      <output>
        {location.search.size > 0
          ? `${location.pathname}?${location.search.toString()}`
          : location.pathname}
      </output>
      {navigationBlocker.blocked && (
        <div role="alertdialog" aria-label="Leave this page?">
          <button type="button" onClick={navigationBlocker.proceed}>
            Leave
          </button>
          <button type="button" onClick={navigationBlocker.reset}>
            Stay
          </button>
        </div>
      )}
    </>
  )
}

/**
 * A second form of the page, with a leave warning of its own and no
 * elements.
 */
export function SecondForm({ hasUnsavedChanges }: { hasUnsavedChanges: boolean }): null {
  useLeaveWarning(hasUnsavedChanges)
  return null
}
