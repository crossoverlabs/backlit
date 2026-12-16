import { expect, test } from 'vitest'
import { page, userEvent } from 'vitest/browser'

import { leaveWarning, locationIs, renderProbeInMemoryAt } from './helpers/router_probe_page.tsx'

test('a memory router at "/invoices?page=2" gives that location to useRouter', async () => {
  await renderProbeInMemoryAt('/invoices?page=2')

  await expect.element(locationIs('/invoices?page=2')).toBeVisible()
})

test('a click on the Link of a memory router goes to "/invoices"', async () => {
  await renderProbeInMemoryAt('/')

  await userEvent.click(page.getByRole('link', { name: 'Invoices' }))

  await expect.element(locationIs('/invoices')).toBeVisible()
})

test('navigate of a memory router goes to "/customers"', async () => {
  await renderProbeInMemoryAt('/')

  await userEvent.click(page.getByRole('button', { name: 'Customers', exact: true }))

  await expect.element(locationIs('/customers')).toBeVisible()
})

test('a memory router is not pending after it goes to "/slow"', async () => {
  await renderProbeInMemoryAt('/')

  await userEvent.click(page.getByRole('link', { name: 'Slow page' }))

  await expect.element(locationIs('/slow')).toBeVisible()
  await expect.element(page.getByText('Loading the next page')).not.toBeInTheDocument()
})

test('with unsaved changes, a memory router holds a click on a link, and the location stays "/"', async () => {
  await renderProbeInMemoryAt('/')
  await userEvent.click(page.getByRole('checkbox', { name: 'Unsaved changes' }))

  await userEvent.click(page.getByRole('link', { name: 'Invoices' }))

  await expect.element(leaveWarning()).toBeVisible()
  await expect.element(locationIs('/')).toBeVisible()
})

test('with unsaved changes, a memory router holds navigate to "/customers"', async () => {
  await renderProbeInMemoryAt('/')
  await userEvent.click(page.getByRole('checkbox', { name: 'Unsaved changes' }))

  await userEvent.click(page.getByRole('button', { name: 'Customers', exact: true }))

  await expect.element(leaveWarning()).toBeVisible()
  await expect.element(locationIs('/')).toBeVisible()
})

test('proceed of a memory router lets the held navigation go to "/invoices"', async () => {
  await renderProbeInMemoryAt('/')
  await userEvent.click(page.getByRole('checkbox', { name: 'Unsaved changes' }))
  await userEvent.click(page.getByRole('link', { name: 'Invoices' }))

  await userEvent.click(page.getByRole('button', { name: 'Leave' }))

  await expect.element(locationIs('/invoices')).toBeVisible()
  await expect.element(leaveWarning()).not.toBeInTheDocument()
})

test('reset of a memory router stays on "/", and the warning closes', async () => {
  await renderProbeInMemoryAt('/')
  await userEvent.click(page.getByRole('checkbox', { name: 'Unsaved changes' }))
  await userEvent.click(page.getByRole('link', { name: 'Invoices' }))

  await userEvent.click(page.getByRole('button', { name: 'Stay' }))

  await expect.element(leaveWarning()).not.toBeInTheDocument()
  await expect.element(locationIs('/')).toBeVisible()
})

test('when the changes are saved, a memory router lets a link go to "/invoices"', async () => {
  await renderProbeInMemoryAt('/')
  const unsaved = page.getByRole('checkbox', { name: 'Unsaved changes' })
  await userEvent.click(unsaved)
  await userEvent.click(unsaved)

  await userEvent.click(page.getByRole('link', { name: 'Invoices' }))

  await expect.element(locationIs('/invoices')).toBeVisible()
  await expect.element(leaveWarning()).not.toBeInTheDocument()
})

test('when the changes are saved while a memory router holds a link, the warning closes, and the location stays "/"', async () => {
  await renderProbeInMemoryAt('/')
  const unsaved = page.getByRole('checkbox', { name: 'Unsaved changes' })
  await userEvent.click(unsaved)
  await userEvent.click(page.getByRole('link', { name: 'Invoices' }))
  await expect.element(leaveWarning()).toBeVisible()

  await userEvent.click(unsaved)

  await expect.element(leaveWarning()).not.toBeInTheDocument()
  await expect.element(locationIs('/')).toBeVisible()
})
