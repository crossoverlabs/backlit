'use client'

import type React from 'react'
import { useState } from 'react'
import { useNavigationBlocker, useRouter, useUrlState } from '@usebacklit/ui'

/**
 * Uses the router adapter of `BacklitProvider` through `useRouter` and
 * `useUrlState`. It renders a link to `/invoices`, a button that navigates to
 * `/customers`, one that replaces the entry with `/customers`, and one that
 * writes view URL state (`v[page]=2` with `scroll: false`). It shows the
 * location, such as `/invoices`, and the text "Loading the next page" while the
 * router loads the next page. The checkbox "Unsaved changes" turns on the
 * navigation blocker, and its dialog shows while a navigation waits.
 */
export function RouterProbe(): React.ReactElement {
  const { Link, useLocation, useNavigate, useIsNavigating } = useRouter()
  const location = useLocation()
  const navigate = useNavigate()
  const isNavigating = useIsNavigating()
  const pagination = useUrlState('page')
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false)
  const navigationBlocker = useNavigationBlocker(hasUnsavedChanges)

  return (
    <nav aria-label="Probe" style={{ position: 'sticky', top: 0 }}>
      <Link to="/invoices">Invoices</Link>
      <button type="button" onClick={() => navigate('/customers')}>
        Customers
      </button>
      <button type="button" onClick={() => navigate('/customers', { replace: true })}>
        Customers in place
      </button>
      <button type="button" onClick={() => navigate('/invoices?from=probe')}>
        Invoices with scroll
      </button>
      <button type="button" onClick={() => pagination.set('2')}>
        Set page 2
      </button>
      <label>
        <input
          type="checkbox"
          checked={hasUnsavedChanges}
          onChange={(event) => setHasUnsavedChanges(event.target.checked)}
        />
        Unsaved changes
      </label>
      <output>{`${location.pathname}${location.search}`}</output>
      <output>
        {`state:page=${typeof pagination.value === 'string' ? pagination.value : 'none'}`}
      </output>
      {isNavigating && <p>Loading the next page</p>}
      {navigationBlocker.isBlocked && (
        <div role="alertdialog" aria-label="Leave this page?">
          <button type="button" onClick={navigationBlocker.proceed}>
            Leave
          </button>
          <button type="button" onClick={navigationBlocker.cancel}>
            Stay
          </button>
        </div>
      )}
    </nav>
  )
}
