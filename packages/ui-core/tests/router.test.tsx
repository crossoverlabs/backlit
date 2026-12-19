import type React from 'react'
import { expect, test } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { render, renderHook } from 'vitest-browser-react'

import { createMemoryRouter, RouterProvider, useLeaveWarning, useRouter } from '../src/main.ts'

test('useRouter gives the location "/invoices?page=2" of a memory router at that path', async () => {
  const router = createMemoryRouter('/invoices?page=2')

  const { result } = await renderHook(() => useRouter().useLocation(), {
    wrapper: ({ children }: { children: React.ReactNode }) => (
      <RouterProvider router={router}>{children}</RouterProvider>
    ),
  })

  expect(result.current.pathname).toBe('/invoices')
  expect(result.current.search.toString()).toBe('page=2')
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

  const router = createMemoryRouter('/')
  await render(
    <RouterProvider router={router}>
      <Page />
    </RouterProvider>
  )

  await userEvent.click(page.getByRole('link', { name: 'Invoices' }))

  await expect.element(page.getByText('/invoices', { exact: true })).toBeVisible()
})

test('with no unsaved changes, the leave warning allows programmatic navigation to "/customers"', async () => {
  const router = createMemoryRouter('/')
  const { result } = await renderHook(
    () => {
      const { useLocation, useNavigate } = useRouter()
      return {
        location: useLocation(),
        navigate: useNavigate(),
        blocker: useLeaveWarning(false),
      }
    },
    {
      wrapper: ({ children }: { children: React.ReactNode }) => (
        <RouterProvider router={router}>{children}</RouterProvider>
      ),
    }
  )

  result.current.navigate('/customers')

  await expect.poll(() => result.current.location.pathname).toBe('/customers')
  expect(result.current.blocker.blocked).toBe(false)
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

  const router = createMemoryRouter('/')
  await render(
    <RouterProvider router={router}>
      <Page />
    </RouterProvider>
  )

  await userEvent.click(page.getByRole('link', { name: 'Invoices' }))

  await expect.element(page.getByRole('alertdialog', { name: 'Leave this page?' })).toBeVisible()
  await expect.element(page.getByText('/', { exact: true })).toBeVisible()
})

test('with unsaved changes, the leave warning blocks programmatic navigation to "/customers"', async () => {
  const router = createMemoryRouter('/')
  const { result } = await renderHook(
    () => {
      const { useLocation, useNavigate } = useRouter()
      return {
        location: useLocation(),
        navigate: useNavigate(),
        blocker: useLeaveWarning(true),
      }
    },
    {
      wrapper: ({ children }: { children: React.ReactNode }) => (
        <RouterProvider router={router}>{children}</RouterProvider>
      ),
    }
  )

  result.current.navigate('/customers')

  await expect.poll(() => result.current.blocker.blocked).toBe(true)
  expect(result.current.location.pathname).toBe('/')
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

  const router = createMemoryRouter('/')
  await render(
    <RouterProvider router={router}>
      <Page />
    </RouterProvider>
  )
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

  const router = createMemoryRouter('/')
  const { rerender } = await render(
    <RouterProvider router={router}>
      <Page hasUnsavedChanges />
    </RouterProvider>
  )
  await rerender(
    <RouterProvider router={router}>
      <Page hasUnsavedChanges={false} />
    </RouterProvider>
  )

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

  const router = createMemoryRouter('/')
  await render(
    <RouterProvider router={router}>
      <Page />
    </RouterProvider>
  )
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

  const router = createMemoryRouter('/')
  const { rerender } = await render(
    <RouterProvider router={router}>
      <Page hasUnsavedChanges />
    </RouterProvider>
  )
  await userEvent.click(page.getByRole('link', { name: 'Invoices' }))
  await expect.element(page.getByRole('alertdialog', { name: 'Leave this page?' })).toBeVisible()

  await rerender(
    <RouterProvider router={router}>
      <Page hasUnsavedChanges={false} />
    </RouterProvider>
  )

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
    const blocker = useLeaveWarning(hasUnsavedChanges)
    return blocker.blocked ? (
      <div role="alertdialog" aria-label="Second leave dialog">
        Second leave dialog
      </div>
    ) : null
  }

  const router = createMemoryRouter('/')
  const { rerender } = await render(
    <RouterProvider router={router}>
      <FirstForm />
      <SecondForm hasUnsavedChanges />
    </RouterProvider>
  )
  await rerender(
    <RouterProvider router={router}>
      <FirstForm />
      <SecondForm hasUnsavedChanges={false} />
    </RouterProvider>
  )

  await userEvent.click(page.getByRole('link', { name: 'Invoices' }))

  await expect.element(page.getByRole('alertdialog', { name: 'Leave this page?' })).toBeVisible()
  await expect
    .element(page.getByRole('alertdialog', { name: 'Second leave dialog' }))
    .not.toBeInTheDocument()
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

  const router = createMemoryRouter('/')
  await render(
    <RouterProvider router={router}>
      <Page />
    </RouterProvider>
  )

  await expect
    .element(page.getByRole('link', { name: 'Home' }))
    .toHaveAttribute('aria-current', 'page')
})
