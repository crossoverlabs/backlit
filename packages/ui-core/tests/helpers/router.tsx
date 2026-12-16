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
 * `useRouter`, shows the location and the pending page, and shows a dialog while
 * `useLeaveWarning(unsaved)` holds a navigation.
 */
export function PageProbe({ unsaved }: { unsaved: boolean }): React.ReactElement {
  const { Link, useLocation, useNavigate, usePending } = useRouter()
  const location = useLocation()
  const navigate = useNavigate()
  const pending = usePending()
  const warning = useLeaveWarning(unsaved)

  return (
    <>
      <Link to="/invoices">Invoices</Link>
      <button type="button" onClick={() => navigate('/customers')}>
        Customers
      </button>
      <output>
        {location.search.size > 0
          ? `${location.pathname}?${location.search.toString()}`
          : location.pathname}
      </output>
      {pending && <p>Loading the next page</p>}
      {warning.blocked && (
        <div role="alertdialog" aria-label="Leave this page?">
          <button type="button" onClick={warning.proceed}>
            Leave
          </button>
          <button type="button" onClick={warning.reset}>
            Stay
          </button>
        </div>
      )}
    </>
  )
}
