import { expect, test } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-react'

import { PageProbe, routerAt, SecondForm } from './helpers/router.tsx'

test('useRouter gives the location "/invoices?page=2" of a memory router at that path', async () => {
  const { Provider } = routerAt('/invoices?page=2')
  await render(<PageProbe unsaved={false} />, { wrapper: Provider })

  await expect.element(page.getByText('/invoices?page=2', { exact: true })).toBeVisible()
})

test('a click on the Link of useRouter goes to "/invoices"', async () => {
  const { Provider } = routerAt('/')
  await render(<PageProbe unsaved={false} />, { wrapper: Provider })

  await userEvent.click(page.getByRole('link', { name: 'Invoices' }))

  await expect.element(page.getByText('/invoices', { exact: true })).toBeVisible()
})

test('with no unsaved changes, the leave warning lets navigate go to "/customers"', async () => {
  const { Provider } = routerAt('/')
  await render(<PageProbe unsaved={false} />, { wrapper: Provider })

  await userEvent.click(page.getByRole('button', { name: 'Customers' }))

  await expect.element(page.getByText('/customers', { exact: true })).toBeVisible()
  await expect.element(page.getByRole('alertdialog')).not.toBeInTheDocument()
})

test('with unsaved changes, the leave warning holds a click on a link, and the location stays "/"', async () => {
  const { Provider } = routerAt('/')
  await render(<PageProbe unsaved />, { wrapper: Provider })

  await userEvent.click(page.getByRole('link', { name: 'Invoices' }))

  await expect.element(page.getByRole('alertdialog', { name: 'Leave this page?' })).toBeVisible()
  await expect.element(page.getByText('/', { exact: true })).toBeVisible()
})

test('with unsaved changes, the leave warning holds navigate to "/customers"', async () => {
  const { Provider } = routerAt('/')
  await render(<PageProbe unsaved />, { wrapper: Provider })

  await userEvent.click(page.getByRole('button', { name: 'Customers' }))

  await expect.element(page.getByRole('alertdialog', { name: 'Leave this page?' })).toBeVisible()
  await expect.element(page.getByText('/', { exact: true })).toBeVisible()
})

test('proceed of the leave warning lets the held navigation go to "/invoices"', async () => {
  const { Provider } = routerAt('/')
  await render(<PageProbe unsaved />, { wrapper: Provider })
  await userEvent.click(page.getByRole('link', { name: 'Invoices' }))

  await userEvent.click(page.getByRole('button', { name: 'Leave' }))

  await expect.element(page.getByText('/invoices', { exact: true })).toBeVisible()
  await expect.element(page.getByRole('alertdialog')).not.toBeInTheDocument()
})

test('when the changes are saved, the leave warning lets a click on a link go to "/invoices"', async () => {
  const { Provider } = routerAt('/')
  const { rerender } = await render(<PageProbe unsaved />, { wrapper: Provider })
  await rerender(<PageProbe unsaved={false} />)

  await userEvent.click(page.getByRole('link', { name: 'Invoices' }))

  await expect.element(page.getByText('/invoices', { exact: true })).toBeVisible()
  await expect.element(page.getByRole('alertdialog')).not.toBeInTheDocument()
})

test('reset of the leave warning stays on "/", and the warning closes', async () => {
  const { Provider } = routerAt('/')
  await render(<PageProbe unsaved />, { wrapper: Provider })
  await userEvent.click(page.getByRole('link', { name: 'Invoices' }))

  await userEvent.click(page.getByRole('button', { name: 'Stay' }))

  await expect.element(page.getByRole('alertdialog')).not.toBeInTheDocument()
  await expect.element(page.getByText('/', { exact: true })).toBeVisible()
})

test('when the changes are saved while the leave warning holds a link, the warning closes, and the location stays "/"', async () => {
  const { Provider } = routerAt('/')
  const { rerender } = await render(<PageProbe unsaved />, { wrapper: Provider })
  await userEvent.click(page.getByRole('link', { name: 'Invoices' }))
  await expect.element(page.getByRole('alertdialog', { name: 'Leave this page?' })).toBeVisible()

  await rerender(<PageProbe unsaved={false} />)

  await expect.element(page.getByRole('alertdialog')).not.toBeInTheDocument()
  await expect.element(page.getByText('/', { exact: true })).toBeVisible()
})

test('when one of two forms saves its changes, the leave warning of the other still holds a click on a link', async () => {
  const { Provider } = routerAt('/')
  const { rerender } = await render(
    <>
      <PageProbe unsaved />
      <SecondForm unsaved />
    </>,
    { wrapper: Provider }
  )
  await rerender(
    <>
      <PageProbe unsaved />
      <SecondForm unsaved={false} />
    </>
  )

  await userEvent.click(page.getByRole('link', { name: 'Invoices' }))

  await expect.element(page.getByRole('alertdialog', { name: 'Leave this page?' })).toBeVisible()
  await expect.element(page.getByText('/', { exact: true })).toBeVisible()
})

test('the Link of a memory router gives aria-current="page" to its link', async () => {
  const { Provider } = routerAt('/')
  await render(<PageProbe unsaved={false} />, { wrapper: Provider })

  await expect
    .element(page.getByRole('link', { name: 'Home' }))
    .toHaveAttribute('aria-current', 'page')
})
