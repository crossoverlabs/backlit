import type React from 'react'
import { expect, test } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { render, renderHook } from 'vitest-browser-react'

import {
  createMemoryRouter,
  E_MISSING_ROUTER_PROVIDER,
  RouterProvider,
  useNavigationBlocker,
  useRouter,
} from '../src/main.ts'

test('useRouter gives the location "/invoices?page=2" of a memory router at that path', async () => {
  const router = createMemoryRouter('/invoices?page=2')

  const { result } = await renderHook(() => useRouter().useLocation(), {
    wrapper: ({ children }: { children: React.ReactNode }) => (
      <RouterProvider router={router}>{children}</RouterProvider>
    ),
  })

  expect(result.current.pathname).toBe('/invoices')
  expect(result.current.search).toBe('?page=2')
})

test('useRouter returns the raw query string with repeated keys and literal brackets intact', async () => {
  const router = createMemoryRouter('/invoices?v[status]=paid&v[status]=open&utm=email')

  const { result } = await renderHook(() => useRouter().useLocation(), {
    wrapper: ({ children }: { children: React.ReactNode }) => (
      <RouterProvider router={router}>{children}</RouterProvider>
    ),
  })

  expect(result.current.pathname).toBe('/invoices')
  expect(result.current.search).toBe('?v[status]=paid&v[status]=open&utm=email')
})

test('useRouter returns an empty search string when the path has no query string', async () => {
  const router = createMemoryRouter('/invoices')

  const { result } = await renderHook(() => useRouter().useLocation(), {
    wrapper: ({ children }: { children: React.ReactNode }) => (
      <RouterProvider router={router}>{children}</RouterProvider>
    ),
  })

  expect(result.current.pathname).toBe('/invoices')
  expect(result.current.search).toBe('')
})

test('useRouter outside a RouterProvider throws E_MISSING_ROUTER_PROVIDER', async () => {
  const rendering = renderHook(() => useRouter())

  await expect(rendering).rejects.toThrow(E_MISSING_ROUTER_PROVIDER)
  await expect(rendering).rejects.toMatchObject({ code: 'E_MISSING_ROUTER_PROVIDER' })
})

test('useNavigationBlocker outside a RouterProvider throws E_MISSING_ROUTER_PROVIDER', async () => {
  const rendering = renderHook(() => useNavigationBlocker(true))

  await expect(rendering).rejects.toThrow(E_MISSING_ROUTER_PROVIDER)
  await expect(rendering).rejects.toMatchObject({ code: 'E_MISSING_ROUTER_PROVIDER' })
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

test('with no unsaved changes, the navigation blocker allows programmatic navigation to "/customers"', async () => {
  const router = createMemoryRouter('/')
  const { result } = await renderHook(
    () => {
      const { useLocation, useNavigate } = useRouter()
      return {
        location: useLocation(),
        navigate: useNavigate(),
        blocker: useNavigationBlocker(false),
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
  expect(result.current.blocker.isBlocked).toBe(false)
})

test('with unsaved changes, the navigation blocker blocks link navigation, and the location stays "/"', async () => {
  function Page() {
    const { Link, useLocation } = useRouter()
    const { pathname } = useLocation()
    const blocker = useNavigationBlocker(true)
    return (
      <>
        <Link to="/invoices">Invoices</Link>
        <output>{pathname}</output>
        {blocker.isBlocked && (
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

test('with unsaved changes, the navigation blocker blocks programmatic navigation to "/customers"', async () => {
  const router = createMemoryRouter('/')
  const { result } = await renderHook(
    () => {
      const { useLocation, useNavigate } = useRouter()
      return {
        location: useLocation(),
        navigate: useNavigate(),
        blocker: useNavigationBlocker(true),
      }
    },
    {
      wrapper: ({ children }: { children: React.ReactNode }) => (
        <RouterProvider router={router}>{children}</RouterProvider>
      ),
    }
  )

  result.current.navigate('/customers')

  await expect.poll(() => result.current.blocker.isBlocked).toBe(true)
  expect(result.current.location.pathname).toBe('/')
})

test('proceed resumes navigation to "/invoices"', async () => {
  function Page() {
    const { Link, useLocation } = useRouter()
    const { pathname } = useLocation()
    const blocker = useNavigationBlocker(true)
    return (
      <>
        <Link to="/invoices">Invoices</Link>
        <output>{pathname}</output>
        {blocker.isBlocked && (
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

test('when the changes are saved, the navigation blocker allows link navigation to "/invoices"', async () => {
  function Page({ hasUnsavedChanges }: { hasUnsavedChanges: boolean }) {
    const { Link, useLocation } = useRouter()
    const { pathname } = useLocation()
    const blocker = useNavigationBlocker(hasUnsavedChanges)
    return (
      <>
        <Link to="/invoices">Invoices</Link>
        <output>{pathname}</output>
        {blocker.isBlocked && (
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

test('cancel discards navigation, closes the warning and keeps the location at "/"', async () => {
  function Page() {
    const { Link, useLocation } = useRouter()
    const { pathname } = useLocation()
    const blocker = useNavigationBlocker(true)
    return (
      <>
        <Link to="/invoices">Invoices</Link>
        <output>{pathname}</output>
        {blocker.isBlocked && (
          <div role="alertdialog" aria-label="Leave this page?">
            <button type="button" onClick={blocker.cancel}>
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
    const blocker = useNavigationBlocker(hasUnsavedChanges)
    return (
      <>
        <Link to="/invoices">Invoices</Link>
        <output>{pathname}</output>
        {blocker.isBlocked && (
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

test('when one of two forms saves its changes, the navigation blocker of the other still blocks link navigation', async () => {
  function FirstForm() {
    const { Link, useLocation } = useRouter()
    const { pathname } = useLocation()
    const blocker = useNavigationBlocker(true)
    return (
      <>
        <Link to="/invoices">Invoices</Link>
        <output>{pathname}</output>
        {blocker.isBlocked && (
          <div role="alertdialog" aria-label="Leave this page?">
            Leave this page?
          </div>
        )}
      </>
    )
  }
  function SecondForm({ hasUnsavedChanges }: { hasUnsavedChanges: boolean }) {
    const blocker = useNavigationBlocker(hasUnsavedChanges)
    return blocker.isBlocked ? (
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

test('with unsaved changes, the navigation blocker does not block query-string changes on the same pathname', async () => {
  const router = createMemoryRouter('/invoices?v[page]=1')
  const { result } = await renderHook(
    () => {
      const { useLocation, useNavigate } = useRouter()
      return {
        location: useLocation(),
        navigate: useNavigate(),
        blocker: useNavigationBlocker(true),
      }
    },
    {
      wrapper: ({ children }: { children: React.ReactNode }) => (
        <RouterProvider router={router}>{children}</RouterProvider>
      ),
    }
  )

  result.current.navigate('/invoices?v[page]=2', { replace: false, scroll: false })

  await expect.poll(() => result.current.location.search).toBe('?v[page]=2')
  expect(result.current.blocker.isBlocked).toBe(false)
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
