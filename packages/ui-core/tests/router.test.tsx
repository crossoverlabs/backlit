import { expect, test } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-react'

import { useLeaveWarning, useRouter } from '../src/main.ts'
import { createMemoryRouterProvider } from './helpers/router.tsx'

test('useRouter gives the location "/invoices?page=2" of a memory router at that path', async () => {
  function LocationProbe() {
    const location = useRouter().useLocation()
    return (
      <output>
        {location.search.size > 0
          ? `${location.pathname}?${location.search.toString()}`
          : location.pathname}
      </output>
    )
  }

  const { Provider } = createMemoryRouterProvider('/invoices?page=2')
  await render(<LocationProbe />, { wrapper: Provider })

  await expect.element(page.getByText('/invoices?page=2', { exact: true })).toBeVisible()
})

test('a click on the Link of useRouter goes to "/invoices"', async () => {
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

  const { Provider } = createMemoryRouterProvider('/')
  await render(<Page />, { wrapper: Provider })

  await userEvent.click(page.getByRole('link', { name: 'Invoices' }))

  await expect.element(page.getByText('/invoices', { exact: true })).toBeVisible()
})

test('with no unsaved changes, the leave warning allows programmatic navigation to "/customers"', async () => {
  function Page() {
    const { useLocation, useNavigate } = useRouter()
    const { pathname } = useLocation()
    const navigate = useNavigate()
    const blocker = useLeaveWarning(false)
    return (
      <>
        <button type="button" onClick={() => navigate('/customers')}>
          Customers
        </button>
        <output>{pathname}</output>
        {blocker.blocked && (
          <div role="alertdialog" aria-label="Leave this page?">
            Leave this page?
          </div>
        )}
      </>
    )
  }

  const { Provider } = createMemoryRouterProvider('/')
  await render(<Page />, { wrapper: Provider })

  await userEvent.click(page.getByRole('button', { name: 'Customers' }))

  await expect.element(page.getByText('/customers', { exact: true })).toBeVisible()
  await expect.element(page.getByRole('alertdialog')).not.toBeInTheDocument()
})

test('with unsaved changes, the leave warning blocks link navigation, and the location stays "/"', async () => {
  function Page() {
    const { Link, useLocation } = useRouter()
    const { pathname } = useLocation()
    const blocker = useLeaveWarning(true)
    return (
      <>
        <Link to="/invoices">Invoices</Link>
        <output>{pathname}</output>
        {blocker.blocked && (
          <div role="alertdialog" aria-label="Leave this page?">
            Leave this page?
          </div>
        )}
      </>
    )
  }

  const { Provider } = createMemoryRouterProvider('/')
  await render(<Page />, { wrapper: Provider })

  await userEvent.click(page.getByRole('link', { name: 'Invoices' }))

  await expect.element(page.getByRole('alertdialog', { name: 'Leave this page?' })).toBeVisible()
  await expect.element(page.getByText('/', { exact: true })).toBeVisible()
})

test('with unsaved changes, the leave warning blocks programmatic navigation to "/customers"', async () => {
  function Page() {
    const { useLocation, useNavigate } = useRouter()
    const { pathname } = useLocation()
    const navigate = useNavigate()
    const blocker = useLeaveWarning(true)
    return (
      <>
        <button type="button" onClick={() => navigate('/customers')}>
          Customers
        </button>
        <output>{pathname}</output>
        {blocker.blocked && (
          <div role="alertdialog" aria-label="Leave this page?">
            Leave this page?
          </div>
        )}
      </>
    )
  }

  const { Provider } = createMemoryRouterProvider('/')
  await render(<Page />, { wrapper: Provider })

  await userEvent.click(page.getByRole('button', { name: 'Customers' }))

  await expect.element(page.getByRole('alertdialog', { name: 'Leave this page?' })).toBeVisible()
  await expect.element(page.getByText('/', { exact: true })).toBeVisible()
})

test('proceed resumes navigation to "/invoices"', async () => {
  function Page() {
    const { Link, useLocation } = useRouter()
    const { pathname } = useLocation()
    const blocker = useLeaveWarning(true)
    return (
      <>
        <Link to="/invoices">Invoices</Link>
        <output>{pathname}</output>
        {blocker.blocked && (
          <div role="alertdialog" aria-label="Leave this page?">
            <button type="button" onClick={blocker.proceed}>
              Leave
            </button>
          </div>
        )}
      </>
    )
  }

  const { Provider } = createMemoryRouterProvider('/')
  await render(<Page />, { wrapper: Provider })
  await userEvent.click(page.getByRole('link', { name: 'Invoices' }))

  await userEvent.click(page.getByRole('button', { name: 'Leave' }))

  await expect.element(page.getByText('/invoices', { exact: true })).toBeVisible()
  await expect.element(page.getByRole('alertdialog')).not.toBeInTheDocument()
})

test('when the changes are saved, the leave warning allows link navigation to "/invoices"', async () => {
  function Page({ hasUnsavedChanges }: { hasUnsavedChanges: boolean }) {
    const { Link, useLocation } = useRouter()
    const { pathname } = useLocation()
    const blocker = useLeaveWarning(hasUnsavedChanges)
    return (
      <>
        <Link to="/invoices">Invoices</Link>
        <output>{pathname}</output>
        {blocker.blocked && (
          <div role="alertdialog" aria-label="Leave this page?">
            Leave this page?
          </div>
        )}
      </>
    )
  }

  const { Provider } = createMemoryRouterProvider('/')
  const { rerender } = await render(<Page hasUnsavedChanges />, { wrapper: Provider })
  await rerender(<Page hasUnsavedChanges={false} />)

  await userEvent.click(page.getByRole('link', { name: 'Invoices' }))

  await expect.element(page.getByText('/invoices', { exact: true })).toBeVisible()
  await expect.element(page.getByRole('alertdialog')).not.toBeInTheDocument()
})

test('reset cancels navigation, closes the warning and keeps the location at "/"', async () => {
  function Page() {
    const { Link, useLocation } = useRouter()
    const { pathname } = useLocation()
    const blocker = useLeaveWarning(true)
    return (
      <>
        <Link to="/invoices">Invoices</Link>
        <output>{pathname}</output>
        {blocker.blocked && (
          <div role="alertdialog" aria-label="Leave this page?">
            <button type="button" onClick={blocker.reset}>
              Stay
            </button>
          </div>
        )}
      </>
    )
  }

  const { Provider } = createMemoryRouterProvider('/')
  await render(<Page />, { wrapper: Provider })
  await userEvent.click(page.getByRole('link', { name: 'Invoices' }))

  await userEvent.click(page.getByRole('button', { name: 'Stay' }))

  await expect.element(page.getByRole('alertdialog')).not.toBeInTheDocument()
  await expect.element(page.getByText('/', { exact: true })).toBeVisible()
})

test('saving while navigation is blocked closes the warning and keeps the location at "/"', async () => {
  function Page({ hasUnsavedChanges }: { hasUnsavedChanges: boolean }) {
    const { Link, useLocation } = useRouter()
    const { pathname } = useLocation()
    const blocker = useLeaveWarning(hasUnsavedChanges)
    return (
      <>
        <Link to="/invoices">Invoices</Link>
        <output>{pathname}</output>
        {blocker.blocked && (
          <div role="alertdialog" aria-label="Leave this page?">
            Leave this page?
          </div>
        )}
      </>
    )
  }

  const { Provider } = createMemoryRouterProvider('/')
  const { rerender } = await render(<Page hasUnsavedChanges />, { wrapper: Provider })
  await userEvent.click(page.getByRole('link', { name: 'Invoices' }))
  await expect.element(page.getByRole('alertdialog', { name: 'Leave this page?' })).toBeVisible()

  await rerender(<Page hasUnsavedChanges={false} />)

  await expect.element(page.getByRole('alertdialog')).not.toBeInTheDocument()
  await expect.element(page.getByText('/', { exact: true })).toBeVisible()
})

test('when one of two forms saves its changes, the leave warning of the other still blocks link navigation', async () => {
  function FirstForm() {
    const { Link, useLocation } = useRouter()
    const { pathname } = useLocation()
    const blocker = useLeaveWarning(true)
    return (
      <>
        <Link to="/invoices">Invoices</Link>
        <output>{pathname}</output>
        {blocker.blocked && (
          <div role="alertdialog" aria-label="Leave this page?">
            Leave this page?
          </div>
        )}
      </>
    )
  }
  function SecondForm({ hasUnsavedChanges }: { hasUnsavedChanges: boolean }) {
    useLeaveWarning(hasUnsavedChanges)
    return null
  }

  const { Provider } = createMemoryRouterProvider('/')
  const { rerender } = await render(
    <>
      <FirstForm />
      <SecondForm hasUnsavedChanges />
    </>,
    { wrapper: Provider }
  )
  await rerender(
    <>
      <FirstForm />
      <SecondForm hasUnsavedChanges={false} />
    </>
  )

  await userEvent.click(page.getByRole('link', { name: 'Invoices' }))

  await expect.element(page.getByRole('alertdialog', { name: 'Leave this page?' })).toBeVisible()
  await expect.element(page.getByText('/', { exact: true })).toBeVisible()
})

test('the Link of a memory router gives aria-current="page" to its link', async () => {
  function Page() {
    const { Link } = useRouter()
    return (
      <Link to="/" aria-current="page">
        Home
      </Link>
    )
  }

  const { Provider } = createMemoryRouterProvider('/')
  await render(<Page />, { wrapper: Provider })

  await expect
    .element(page.getByRole('link', { name: 'Home' }))
    .toHaveAttribute('aria-current', 'page')
})
