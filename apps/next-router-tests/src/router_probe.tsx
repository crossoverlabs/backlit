'use client'

import type React from 'react'
import { useState } from 'react'
import { useLeaveWarning, useRouter } from '@usebacklit/ui'

/**
 * Uses the router adapter of `BacklitProvider` through `useRouter`. It
 * renders a link to `/invoices` and to `/slow`, a button that navigates to
 * `/customers`, and one that replaces the entry with `/customers`. It shows
 * the location, such as `/invoices`, and the text "Loading the next page"
 * while the router loads the next page. The checkbox "Unsaved changes" turns
 * on the leave warning, and its dialog shows while a navigation waits.
 */
export function RouterProbe(): React.ReactElement {
  const { Link, useLocation, useNavigate, usePending } = useRouter()
  const location = useLocation()
  const navigate = useNavigate()
  const isNavigationPending = usePending()
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false)
  const navigationBlocker = useLeaveWarning(hasUnsavedChanges)

  return (
    <nav aria-label="Probe">
      <Link to="/invoices">Invoices</Link>
      <Link to="/slow">Slow page</Link>
      <button type="button" onClick={() => navigate('/customers')}>
        Customers
      </button>
      <button type="button" onClick={() => navigate('/customers', { replace: true })}>
        Customers in place
      </button>
      <label>
        <input
          type="checkbox"
          checked={hasUnsavedChanges}
          onChange={(event) => setHasUnsavedChanges(event.target.checked)}
        />
        Unsaved changes
      </label>
      <output>
        {location.search.size > 0
          ? `${location.pathname}?${location.search.toString()}`
          : location.pathname}
      </output>
      {isNavigationPending && <p>Loading the next page</p>}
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
    </nav>
  )
}
