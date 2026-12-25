import { useState } from 'react'
import { expect, test } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-react'

import { useNavigationBlocker, useRouter, useUrlState } from '../src/main.ts'
import { TanStackAppFactory } from './factories/tanstack_app_factory.tsx'

test('TanStack Router at "/invoices?page=2" gives that location to useRouter', async () => {
  function Page() {
    const { useLocation } = useRouter()
    const { pathname, search } = useLocation()

    return (
      <output>
        {pathname}
        {search}
      </output>
    )
  }

  const { App } = TanStackAppFactory.withMemoryHistory('/invoices?page=2')
    .withRoutes(['/invoices'])
    .create(<Page />)
  await render(<App />)

  await expect.element(page.getByText('/invoices?page=2', { exact: true })).toBeVisible()
})

test('a click on the Link of TanStack Router goes to "/invoices"', async () => {
  function Page() {
    const { Link, useLocation } = useRouter()
    const { pathname } = useLocation()

    return (
      <>
        <Link to="/invoices">Invoices</Link>
        <output>{pathname}</output>
      </>
    )
  }

  const { App } = TanStackAppFactory.withMemoryHistory()
    .withRoutes(['/', '/invoices'])
    .create(<Page />)
  await render(<App />)

  await userEvent.click(page.getByRole('link', { name: 'Invoices' }))

  await expect.element(page.getByText('/invoices', { exact: true })).toBeVisible()
})

test('navigate of TanStack Router goes to "/customers"', async () => {
  function Page() {
    const { useNavigate, useLocation } = useRouter()
    const navigate = useNavigate()
    const { pathname } = useLocation()

    return (
      <>
        <button type="button" onClick={() => navigate('/customers')}>
          Customers
        </button>
        <output>{pathname}</output>
      </>
    )
  }

  const { App } = TanStackAppFactory.withMemoryHistory()
    .withRoutes(['/', '/customers'])
    .create(<Page />)
  await render(<App />)

  await userEvent.click(page.getByRole('button', { name: 'Customers', exact: true }))

  await expect.element(page.getByText('/customers', { exact: true })).toBeVisible()
})

test('TanStack Router is pending while the server has not answered for "/slow"', async () => {
  function Page() {
    const { Link, useIsNavigating } = useRouter()
    const isNavigationPending = useIsNavigating()

    return (
      <>
        <Link to="/slow">Slow page</Link>
        {isNavigationPending && <p>Loading the next page</p>}
      </>
    )
  }

  const slowRoute = Promise.withResolvers<undefined>()
  const { App } = TanStackAppFactory.withMemoryHistory()
    .withRoutes(['/', { path: '/slow', loader: () => slowRoute.promise }])
    .create(<Page />)
  await render(<App />)

  await userEvent.click(page.getByRole('link', { name: 'Slow page' }))

  await expect.element(page.getByText('Loading the next page')).toBeVisible()
})

test('TanStack Router is not pending when the server answers for "/slow"', async () => {
  function Page() {
    const { Link, useIsNavigating, useLocation } = useRouter()
    const isNavigationPending = useIsNavigating()
    const { pathname } = useLocation()

    return (
      <>
        <Link to="/slow">Slow page</Link>
        {isNavigationPending && <p>Loading the next page</p>}
        <output>{pathname}</output>
      </>
    )
  }

  const slowRoute = Promise.withResolvers<undefined>()
  const { App } = TanStackAppFactory.withMemoryHistory()
    .withRoutes(['/', { path: '/slow', loader: () => slowRoute.promise }])
    .create(<Page />)
  await render(<App />)
  await userEvent.click(page.getByRole('link', { name: 'Slow page' }))
  await expect.element(page.getByText('Loading the next page')).toBeVisible()

  slowRoute.resolve(undefined)

  await expect.element(page.getByText('/slow', { exact: true })).toBeVisible()
  await expect.element(page.getByText('Loading the next page')).not.toBeInTheDocument()
})

test('with unsaved changes, TanStack Router blocks link navigation, and the location stays "/"', async () => {
  function Page() {
    const { Link, useLocation } = useRouter()
    const blocker = useNavigationBlocker(true)
    const { pathname } = useLocation()

    return (
      <>
        <Link to="/invoices">Invoices</Link>
        {blocker.isBlocked && (
          <div role="alertdialog" aria-label="Leave this page?">
            You have unsaved changes.
          </div>
        )}
        <output>{pathname}</output>
      </>
    )
  }

  const { App } = TanStackAppFactory.withMemoryHistory()
    .withRoutes(['/', '/invoices'])
    .create(<Page />)
  await render(<App />)

  await userEvent.click(page.getByRole('link', { name: 'Invoices' }))

  await expect.element(page.getByRole('alertdialog', { name: 'Leave this page?' })).toBeVisible()
  await expect.element(page.getByText('/', { exact: true })).toBeVisible()
})

test('with unsaved changes, TanStack Router blocks programmatic navigation to "/customers"', async () => {
  function Page() {
    const { useNavigate, useLocation } = useRouter()
    const navigate = useNavigate()
    const blocker = useNavigationBlocker(true)
    const { pathname } = useLocation()

    return (
      <>
        <button type="button" onClick={() => navigate('/customers')}>
          Customers
        </button>
        {blocker.isBlocked && (
          <div role="alertdialog" aria-label="Leave this page?">
            You have unsaved changes.
          </div>
        )}
        <output>{pathname}</output>
      </>
    )
  }

  const { App } = TanStackAppFactory.withMemoryHistory()
    .withRoutes(['/', '/customers'])
    .create(<Page />)
  await render(<App />)

  await userEvent.click(page.getByRole('button', { name: 'Customers', exact: true }))

  await expect.element(page.getByRole('alertdialog', { name: 'Leave this page?' })).toBeVisible()
  await expect.element(page.getByText('/', { exact: true })).toBeVisible()
})

test('proceed resumes navigation to "/invoices"', async () => {
  function Page() {
    const { Link, useLocation } = useRouter()
    const blocker = useNavigationBlocker(true)
    const { pathname } = useLocation()

    return (
      <>
        <Link to="/invoices">Invoices</Link>
        {blocker.isBlocked && (
          <div role="alertdialog" aria-label="Leave this page?">
            <button type="button" onClick={blocker.proceed}>
              Leave
            </button>
          </div>
        )}
        <output>{pathname}</output>
      </>
    )
  }

  const { App } = TanStackAppFactory.withMemoryHistory()
    .withRoutes(['/', '/invoices'])
    .create(<Page />)
  await render(<App />)
  await userEvent.click(page.getByRole('link', { name: 'Invoices' }))

  await userEvent.click(page.getByRole('button', { name: 'Leave' }))

  await expect.element(page.getByText('/invoices', { exact: true })).toBeVisible()
  await expect
    .element(page.getByRole('alertdialog', { name: 'Leave this page?' }))
    .not.toBeInTheDocument()
})

test('reset cancels navigation, closes the warning and keeps the location at "/"', async () => {
  function Page() {
    const { Link, useLocation } = useRouter()
    const blocker = useNavigationBlocker(true)
    const { pathname } = useLocation()

    return (
      <>
        <Link to="/invoices">Invoices</Link>
        {blocker.isBlocked && (
          <div role="alertdialog" aria-label="Leave this page?">
            <button type="button" onClick={blocker.cancel}>
              Stay
            </button>
          </div>
        )}
        <output>{pathname}</output>
      </>
    )
  }

  const { App } = TanStackAppFactory.withMemoryHistory()
    .withRoutes(['/', '/invoices'])
    .create(<Page />)
  await render(<App />)
  await userEvent.click(page.getByRole('link', { name: 'Invoices' }))

  await userEvent.click(page.getByRole('button', { name: 'Stay' }))

  await expect
    .element(page.getByRole('alertdialog', { name: 'Leave this page?' }))
    .not.toBeInTheDocument()
  await expect.element(page.getByText('/', { exact: true })).toBeVisible()
})

test('when the changes are saved, TanStack Router allows link navigation to "/invoices"', async () => {
  function Page() {
    const { Link, useLocation } = useRouter()
    const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false)
    const blocker = useNavigationBlocker(hasUnsavedChanges)
    const { pathname } = useLocation()

    return (
      <>
        <Link to="/invoices">Invoices</Link>
        <label>
          <input
            type="checkbox"
            checked={hasUnsavedChanges}
            onChange={(event) => setHasUnsavedChanges(event.target.checked)}
          />
          Unsaved changes
        </label>
        {blocker.isBlocked && (
          <div role="alertdialog" aria-label="Leave this page?">
            You have unsaved changes.
          </div>
        )}
        <output>{pathname}</output>
      </>
    )
  }

  const { App } = TanStackAppFactory.withMemoryHistory()
    .withRoutes(['/', '/invoices'])
    .create(<Page />)
  await render(<App />)
  const unsavedChangesCheckbox = page.getByRole('checkbox', { name: 'Unsaved changes' })
  await userEvent.click(unsavedChangesCheckbox)
  await userEvent.click(unsavedChangesCheckbox)

  await userEvent.click(page.getByRole('link', { name: 'Invoices' }))

  await expect.element(page.getByText('/invoices', { exact: true })).toBeVisible()
  await expect
    .element(page.getByRole('alertdialog', { name: 'Leave this page?' }))
    .not.toBeInTheDocument()
})

test('saving while navigation is blocked closes the warning and keeps the location at "/"', async () => {
  function Page() {
    const { Link, useLocation } = useRouter()
    const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false)
    const blocker = useNavigationBlocker(hasUnsavedChanges)
    const { pathname } = useLocation()

    return (
      <>
        <Link to="/invoices">Invoices</Link>
        <label>
          <input
            type="checkbox"
            checked={hasUnsavedChanges}
            onChange={(event) => setHasUnsavedChanges(event.target.checked)}
          />
          Unsaved changes
        </label>
        {blocker.isBlocked && (
          <div role="alertdialog" aria-label="Leave this page?">
            You have unsaved changes.
          </div>
        )}
        <output>{pathname}</output>
      </>
    )
  }

  const { App } = TanStackAppFactory.withMemoryHistory()
    .withRoutes(['/', '/invoices'])
    .create(<Page />)
  await render(<App />)
  const unsavedChangesCheckbox = page.getByRole('checkbox', { name: 'Unsaved changes' })
  await userEvent.click(unsavedChangesCheckbox)
  await userEvent.click(page.getByRole('link', { name: 'Invoices' }))
  await expect.element(page.getByRole('alertdialog', { name: 'Leave this page?' })).toBeVisible()

  await userEvent.click(unsavedChangesCheckbox)

  await expect
    .element(page.getByRole('alertdialog', { name: 'Leave this page?' }))
    .not.toBeInTheDocument()
  await expect.element(page.getByText('/', { exact: true })).toBeVisible()
})

test('TanStack Router reads repeated keys and literal brackets without rewriting them', async () => {
  function Page() {
    const { useLocation } = useRouter()
    const { pathname, search } = useLocation()

    return (
      <output>
        {pathname}
        {search}
      </output>
    )
  }

  const { App } = TanStackAppFactory.withMemoryHistory(
    '/invoices?v[status]=paid&v[status]=open&v[page]=2'
  )
    .withRoutes(['/invoices'])
    .create(<Page />)
  await render(<App />)

  await expect
    .element(page.getByText('/invoices?v[status]=paid&v[status]=open&v[page]=2', { exact: true }))
    .toBeVisible()
})

test('useUrlState through TanStack Router writes repeated keys and literal brackets without JSON serialization', async () => {
  function Page() {
    const { useLocation } = useRouter()
    const { pathname, search } = useLocation()
    const statusState = useUrlState('status')

    return (
      <>
        <button type="button" onClick={() => statusState.set(['paid', 'open'])}>
          Filter statuses
        </button>
        <output>
          {pathname}
          {search}
        </output>
      </>
    )
  }

  const { App } = TanStackAppFactory.withMemoryHistory('/invoices')
    .withRoutes(['/invoices'])
    .create(<Page />)
  await render(<App />)

  await userEvent.click(page.getByRole('button', { name: 'Filter statuses' }))

  await expect
    .element(page.getByText('/invoices?v[status]=paid&v[status]=open', { exact: true }))
    .toBeVisible()
})

test('with unsaved changes, TanStack Router does not block same-page query-string state changes', async () => {
  function Page() {
    const { useLocation } = useRouter()
    const blocker = useNavigationBlocker(true)
    const { pathname, search } = useLocation()
    const paginationState = useUrlState('page')

    return (
      <>
        <button type="button" onClick={() => paginationState.set('2')}>
          Page 2
        </button>
        {blocker.isBlocked && (
          <div role="alertdialog" aria-label="Leave this page?">
            You have unsaved changes.
          </div>
        )}
        <output>
          {pathname}
          {search}
        </output>
      </>
    )
  }

  const { App } = TanStackAppFactory.withMemoryHistory('/invoices?v[page]=1')
    .withRoutes(['/invoices'])
    .create(<Page />)
  await render(<App />)

  await userEvent.click(page.getByRole('button', { name: 'Page 2' }))

  await expect.element(page.getByText('/invoices?v[page]=2', { exact: true })).toBeVisible()
  await expect
    .element(page.getByRole('alertdialog', { name: 'Leave this page?' }))
    .not.toBeInTheDocument()
})

test('with unsaved changes, TanStack Router blocks pathname navigation from a page that has query state', async () => {
  function Page() {
    const { useNavigate, useLocation } = useRouter()
    const navigate = useNavigate()
    const blocker = useNavigationBlocker(true)
    const { pathname, search } = useLocation()

    return (
      <>
        <button type="button" onClick={() => navigate('/customers')}>
          Customers
        </button>
        {blocker.isBlocked && (
          <div role="alertdialog" aria-label="Leave this page?">
            You have unsaved changes.
          </div>
        )}
        <output>
          {pathname}
          {search}
        </output>
      </>
    )
  }

  const { App } = TanStackAppFactory.withMemoryHistory('/invoices?v[page]=2')
    .withRoutes(['/invoices', '/customers'])
    .create(<Page />)
  await render(<App />)

  await userEvent.click(page.getByRole('button', { name: 'Customers', exact: true }))

  await expect.element(page.getByRole('alertdialog', { name: 'Leave this page?' })).toBeVisible()
  await expect.element(page.getByText('/invoices?v[page]=2', { exact: true })).toBeVisible()
})
