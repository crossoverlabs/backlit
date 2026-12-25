import { useState } from 'react'
import { expect, test } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-react'

import { useNavigationBlocker, useRouter, useUrlState } from '../src/main.ts'
import { TanStackAppFactory } from './factories/tanstack_app_factory.tsx'

test('unsaved changes block browser Back navigation', async () => {
  function Editor() {
    const { Link, useLocation } = useRouter()
    const { pathname } = useLocation()
    const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false)
    const blocker = useNavigationBlocker(hasUnsavedChanges)
    return (
      <>
        <Link to="/invoices">Invoices</Link>
        <button type="button" onClick={() => setHasUnsavedChanges(true)}>
          Edit
        </button>
        {blocker.isBlocked && (
          <button type="button" onClick={blocker.cancel}>
            Stay
          </button>
        )}
        <output>{pathname}</output>
      </>
    )
  }

  const { App } = TanStackAppFactory.withHashHistory()
    .withRoutes(['/', '/invoices'])
    .create(<Editor />)
  await render(<App />)
  await userEvent.click(page.getByRole('link', { name: 'Invoices' }))
  await expect.element(page.getByText('/invoices', { exact: true })).toBeVisible()
  await userEvent.click(page.getByRole('button', { name: 'Edit' }))
  const originalUrl = window.location.href

  window.history.back()
  await userEvent.click(page.getByRole('button', { name: 'Stay' }))

  await expect.poll(() => window.location.href).toBe(originalUrl)
  await expect.element(page.getByText('/invoices', { exact: true })).toBeVisible()
})

test('proceed resumes Back navigation', async () => {
  function Editor() {
    const { Link, useLocation } = useRouter()
    const { pathname } = useLocation()
    const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false)
    const blocker = useNavigationBlocker(hasUnsavedChanges)
    return (
      <>
        <Link to="/invoices">Invoices</Link>
        <button type="button" onClick={() => setHasUnsavedChanges(true)}>
          Edit
        </button>
        {blocker.isBlocked && (
          <button type="button" onClick={blocker.proceed}>
            Leave
          </button>
        )}
        <output>{pathname}</output>
      </>
    )
  }

  const { App } = TanStackAppFactory.withHashHistory()
    .withRoutes(['/', '/invoices'])
    .create(<Editor />)
  await render(<App />)
  await userEvent.click(page.getByRole('link', { name: 'Invoices' }))
  await expect.element(page.getByText('/invoices', { exact: true })).toBeVisible()
  await userEvent.click(page.getByRole('button', { name: 'Edit' }))
  window.history.back()

  await userEvent.click(page.getByRole('button', { name: 'Leave' }))

  await expect.element(page.getByText('/', { exact: true })).toBeVisible()
})

test('unsaved changes block browser Forward navigation', async () => {
  function Editor() {
    const { Link, useLocation } = useRouter()
    const { pathname } = useLocation()
    const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false)
    const blocker = useNavigationBlocker(hasUnsavedChanges)
    return (
      <>
        <Link to="/invoices">Invoices</Link>
        <button type="button" onClick={() => setHasUnsavedChanges(true)}>
          Edit
        </button>
        {blocker.isBlocked && (
          <button type="button" onClick={blocker.cancel}>
            Stay
          </button>
        )}
        <output>{pathname}</output>
      </>
    )
  }

  const { App } = TanStackAppFactory.withHashHistory()
    .withRoutes(['/', '/invoices'])
    .create(<Editor />)
  await render(<App />)
  await userEvent.click(page.getByRole('link', { name: 'Invoices' }))
  await expect.element(page.getByText('/invoices', { exact: true })).toBeVisible()
  window.history.back()
  await expect.element(page.getByText('/', { exact: true })).toBeVisible()
  await userEvent.click(page.getByRole('button', { name: 'Edit' }))
  const originalUrl = window.location.href

  window.history.forward()
  await userEvent.click(page.getByRole('button', { name: 'Stay' }))

  await expect.poll(() => window.location.href).toBe(originalUrl)
  await expect.element(page.getByText('/', { exact: true })).toBeVisible()
})

test('Back skips the history entry replaced by navigate', async () => {
  function Navigation() {
    const { Link, useNavigate, useLocation } = useRouter()
    const navigate = useNavigate()
    const { pathname } = useLocation()
    return (
      <>
        <Link to="/invoices">Invoices</Link>
        <button type="button" onClick={() => navigate('/customers', { replace: true })}>
          Customers
        </button>
        <output>{pathname}</output>
      </>
    )
  }

  const { App } = TanStackAppFactory.withHashHistory()
    .withRoutes(['/', '/invoices', '/customers'])
    .create(<Navigation />)
  await render(<App />)
  await userEvent.click(page.getByRole('link', { name: 'Invoices' }))
  await expect.element(page.getByText('/invoices', { exact: true })).toBeVisible()
  await userEvent.click(page.getByRole('button', { name: 'Customers' }))
  await expect.element(page.getByText('/customers', { exact: true })).toBeVisible()

  window.history.back()

  await expect.element(page.getByText('/', { exact: true })).toBeVisible()
})

test('unsaved changes prevent unloading', async () => {
  function Editor() {
    useNavigationBlocker(true)
    return <p>Editing</p>
  }

  const { App } = TanStackAppFactory.withHashHistory()
    .withRoutes(['/'])
    .create(<Editor />)
  await render(<App />)
  await expect.element(page.getByText('Editing')).toBeVisible()

  const event = new Event('beforeunload', { cancelable: true })
  // beacon-allow ui/testing.md: userEvent cannot trigger beforeunload without leaving the test frame.
  window.dispatchEvent(event)

  expect(event.defaultPrevented).toBe(true)
})

test('a clean page allows unloading', async () => {
  function Editor() {
    useNavigationBlocker(false)
    return <p>Editing</p>
  }

  const { App } = TanStackAppFactory.withHashHistory()
    .withRoutes(['/'])
    .create(<Editor />)
  await render(<App />)
  await expect.element(page.getByText('Editing')).toBeVisible()

  const event = new Event('beforeunload', { cancelable: true })
  // beacon-allow ui/testing.md: userEvent cannot trigger beforeunload without leaving the test frame.
  window.dispatchEvent(event)

  expect(event.defaultPrevented).toBe(false)
})

test('saving changes allows unloading', async () => {
  function Editor() {
    const [hasUnsavedChanges, setHasUnsavedChanges] = useState(true)
    useNavigationBlocker(hasUnsavedChanges)
    return (
      <button type="button" onClick={() => setHasUnsavedChanges(false)}>
        Save
      </button>
    )
  }

  const { App } = TanStackAppFactory.withHashHistory()
    .withRoutes(['/'])
    .create(<Editor />)
  await render(<App />)
  await userEvent.click(page.getByRole('button', { name: 'Save' }))

  const event = new Event('beforeunload', { cancelable: true })
  // beacon-allow ui/testing.md: userEvent cannot trigger beforeunload without leaving the test frame.
  window.dispatchEvent(event)

  expect(event.defaultPrevented).toBe(false)
})

test('browser Back restores the previous URL after useUrlState writes repeated keys and literal brackets', async () => {
  function Page() {
    const { useLocation } = useRouter()
    const { pathname, search } = useLocation()
    const statusState = useUrlState('status')

    return (
      <>
        <button type="button" onClick={() => statusState.set(['paid', 'open'])}>
          Paid and open
        </button>
        <output>
          {pathname}
          {search}
        </output>
      </>
    )
  }

  const { App } = TanStackAppFactory.withHashHistory('/invoices')
    .withRoutes(['/', '/invoices'])
    .create(<Page />)
  await render(<App />)
  await expect.element(page.getByText('/invoices', { exact: true })).toBeVisible()
  await userEvent.click(page.getByRole('button', { name: 'Paid and open' }))
  await expect
    .element(page.getByText('/invoices?v[status]=paid&v[status]=open', { exact: true }))
    .toBeVisible()

  window.history.back()

  await expect.element(page.getByText('/invoices', { exact: true })).toBeVisible()
  expect(window.location.hash).toBe('#/invoices')
})

test('browser Forward restores repeated keys and literal brackets written by useUrlState', async () => {
  function Page() {
    const { useLocation } = useRouter()
    const { pathname, search } = useLocation()
    const statusState = useUrlState('status')

    return (
      <>
        <button type="button" onClick={() => statusState.set(['paid', 'open'])}>
          Paid and open
        </button>
        <output>
          {pathname}
          {search}
        </output>
      </>
    )
  }

  const { App } = TanStackAppFactory.withHashHistory('/invoices')
    .withRoutes(['/', '/invoices'])
    .create(<Page />)
  await render(<App />)
  await userEvent.click(page.getByRole('button', { name: 'Paid and open' }))
  await expect
    .element(page.getByText('/invoices?v[status]=paid&v[status]=open', { exact: true }))
    .toBeVisible()
  window.history.back()
  await expect.element(page.getByText('/invoices', { exact: true })).toBeVisible()

  window.history.forward()

  await expect
    .element(page.getByText('/invoices?v[status]=paid&v[status]=open', { exact: true }))
    .toBeVisible()
  expect(window.location.hash).toBe('#/invoices?v[status]=paid&v[status]=open')
})

test('unsaved changes allow browser Back across same-page query-string state changes', async () => {
  function Editor() {
    const { useLocation } = useRouter()
    const { pathname, search } = useLocation()
    const paginationState = useUrlState('page')
    const blocker = useNavigationBlocker(true)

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

  const { App } = TanStackAppFactory.withHashHistory('/invoices?v[page]=1')
    .withRoutes(['/', '/invoices'])
    .create(<Editor />)
  await render(<App />)
  await expect.element(page.getByText('/invoices?v[page]=1', { exact: true })).toBeVisible()
  await userEvent.click(page.getByRole('button', { name: 'Page 2' }))
  await expect.element(page.getByText('/invoices?v[page]=2', { exact: true })).toBeVisible()

  window.history.back()

  await expect.element(page.getByText('/invoices?v[page]=1', { exact: true })).toBeVisible()
  await expect
    .element(page.getByRole('alertdialog', { name: 'Leave this page?' }))
    .not.toBeInTheDocument()
})

test('unsaved changes allow browser Forward across same-page query-string state changes', async () => {
  function Editor() {
    const { useLocation } = useRouter()
    const { pathname, search } = useLocation()
    const paginationState = useUrlState('page')
    const blocker = useNavigationBlocker(true)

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

  const { App } = TanStackAppFactory.withHashHistory('/invoices?v[page]=1')
    .withRoutes(['/', '/invoices'])
    .create(<Editor />)
  await render(<App />)
  await userEvent.click(page.getByRole('button', { name: 'Page 2' }))
  await expect.element(page.getByText('/invoices?v[page]=2', { exact: true })).toBeVisible()
  window.history.back()
  await expect.element(page.getByText('/invoices?v[page]=1', { exact: true })).toBeVisible()

  window.history.forward()

  await expect.element(page.getByText('/invoices?v[page]=2', { exact: true })).toBeVisible()
  await expect
    .element(page.getByRole('alertdialog', { name: 'Leave this page?' }))
    .not.toBeInTheDocument()
})
