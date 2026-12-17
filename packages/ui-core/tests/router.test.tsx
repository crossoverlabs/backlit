import { expect, test } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-react'

import { PageProbe, createMemoryRouterProvider, SecondForm } from './helpers/router.tsx'

test('useRouter gives the location "/invoices?page=2" of a memory router at that path', async () => {
  const { Provider } = createMemoryRouterProvider('/invoices?page=2')
  await render(<PageProbe hasUnsavedChanges={false} />, { wrapper: Provider })

  await expect.element(page.getByText('/invoices?page=2', { exact: true })).toBeVisible()
})

test('a click on the Link of useRouter goes to "/invoices"', async () => {
  const { Provider } = createMemoryRouterProvider('/')
  await render(<PageProbe hasUnsavedChanges={false} />, { wrapper: Provider })

  await userEvent.click(page.getByRole('link', { name: 'Invoices' }))

  await expect.element(page.getByText('/invoices', { exact: true })).toBeVisible()
})

test('with no unsaved changes, the leave warning allows programmatic navigation to "/customers"', async () => {
  const { Provider } = createMemoryRouterProvider('/')
  await render(<PageProbe hasUnsavedChanges={false} />, { wrapper: Provider })

  await userEvent.click(page.getByRole('button', { name: 'Customers' }))

  await expect.element(page.getByText('/customers', { exact: true })).toBeVisible()
  await expect.element(page.getByRole('alertdialog')).not.toBeInTheDocument()
})

test('with unsaved changes, the leave warning blocks link navigation, and the location stays "/"', async () => {
  const { Provider } = createMemoryRouterProvider('/')
  await render(<PageProbe hasUnsavedChanges />, { wrapper: Provider })

  await userEvent.click(page.getByRole('link', { name: 'Invoices' }))

  await expect.element(page.getByRole('alertdialog', { name: 'Leave this page?' })).toBeVisible()
  await expect.element(page.getByText('/', { exact: true })).toBeVisible()
})

test('with unsaved changes, the leave warning blocks programmatic navigation to "/customers"', async () => {
  const { Provider } = createMemoryRouterProvider('/')
  await render(<PageProbe hasUnsavedChanges />, { wrapper: Provider })

  await userEvent.click(page.getByRole('button', { name: 'Customers' }))

  await expect.element(page.getByRole('alertdialog', { name: 'Leave this page?' })).toBeVisible()
  await expect.element(page.getByText('/', { exact: true })).toBeVisible()
})

test('proceed resumes navigation to "/invoices"', async () => {
  const { Provider } = createMemoryRouterProvider('/')
  await render(<PageProbe hasUnsavedChanges />, { wrapper: Provider })
  await userEvent.click(page.getByRole('link', { name: 'Invoices' }))

  await userEvent.click(page.getByRole('button', { name: 'Leave' }))

  await expect.element(page.getByText('/invoices', { exact: true })).toBeVisible()
  await expect.element(page.getByRole('alertdialog')).not.toBeInTheDocument()
})

test('when the changes are saved, the leave warning allows link navigation to "/invoices"', async () => {
  const { Provider } = createMemoryRouterProvider('/')
  const { rerender } = await render(<PageProbe hasUnsavedChanges />, { wrapper: Provider })
  await rerender(<PageProbe hasUnsavedChanges={false} />)

  await userEvent.click(page.getByRole('link', { name: 'Invoices' }))

  await expect.element(page.getByText('/invoices', { exact: true })).toBeVisible()
  await expect.element(page.getByRole('alertdialog')).not.toBeInTheDocument()
})

test('reset cancels navigation, closes the warning and keeps the location at "/"', async () => {
  const { Provider } = createMemoryRouterProvider('/')
  await render(<PageProbe hasUnsavedChanges />, { wrapper: Provider })
  await userEvent.click(page.getByRole('link', { name: 'Invoices' }))

  await userEvent.click(page.getByRole('button', { name: 'Stay' }))

  await expect.element(page.getByRole('alertdialog')).not.toBeInTheDocument()
  await expect.element(page.getByText('/', { exact: true })).toBeVisible()
})

test('saving while navigation is blocked closes the warning and keeps the location at "/"', async () => {
  const { Provider } = createMemoryRouterProvider('/')
  const { rerender } = await render(<PageProbe hasUnsavedChanges />, { wrapper: Provider })
  await userEvent.click(page.getByRole('link', { name: 'Invoices' }))
  await expect.element(page.getByRole('alertdialog', { name: 'Leave this page?' })).toBeVisible()

  await rerender(<PageProbe hasUnsavedChanges={false} />)

  await expect.element(page.getByRole('alertdialog')).not.toBeInTheDocument()
  await expect.element(page.getByText('/', { exact: true })).toBeVisible()
})

test('when one of two forms saves its changes, the leave warning of the other still blocks link navigation', async () => {
  const { Provider } = createMemoryRouterProvider('/')
  const { rerender } = await render(
    <>
      <PageProbe hasUnsavedChanges />
      <SecondForm hasUnsavedChanges />
    </>,
    { wrapper: Provider }
  )
  await rerender(
    <>
      <PageProbe hasUnsavedChanges />
      <SecondForm hasUnsavedChanges={false} />
    </>
  )

  await userEvent.click(page.getByRole('link', { name: 'Invoices' }))

  await expect.element(page.getByRole('alertdialog', { name: 'Leave this page?' })).toBeVisible()
  await expect.element(page.getByText('/', { exact: true })).toBeVisible()
})

test('the Link of a memory router gives aria-current="page" to its link', async () => {
  const { Provider } = createMemoryRouterProvider('/')
  await render(<PageProbe hasUnsavedChanges={false} />, { wrapper: Provider })

  await expect
    .element(page.getByRole('link', { name: 'Home' }))
    .toHaveAttribute('aria-current', 'page')
})
