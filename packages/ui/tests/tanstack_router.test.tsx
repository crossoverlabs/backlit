import { expect, test } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-react'

import { leaveWarning, locationIs } from './helpers/router_probe_page.tsx'
import { tanstackAppAt } from './helpers/tanstack_app.tsx'

test('TanStack Router at "/invoices?page=2" gives that location to useRouter', async () => {
  const { App } = tanstackAppAt('/invoices?page=2')
  await render(<App />)

  await expect.element(locationIs('/invoices?page=2')).toBeVisible()
})

test('a click on the Link of TanStack Router goes to "/invoices"', async () => {
  const { App } = tanstackAppAt('/')
  await render(<App />)

  await userEvent.click(page.getByRole('link', { name: 'Invoices' }))

  await expect.element(locationIs('/invoices')).toBeVisible()
})

test('navigate of TanStack Router goes to "/customers"', async () => {
  const { App } = tanstackAppAt('/')
  await render(<App />)

  await userEvent.click(page.getByRole('button', { name: 'Customers', exact: true }))

  await expect.element(locationIs('/customers')).toBeVisible()
})

test('TanStack Router is pending while the server has not answered for "/slow"', async () => {
  const { App } = tanstackAppAt('/')
  await render(<App />)

  await userEvent.click(page.getByRole('link', { name: 'Slow page' }))

  await expect.element(page.getByText('Loading the next page')).toBeVisible()
})

test('TanStack Router is not pending when the server answers for "/slow"', async () => {
  const { App, answerSlowPage } = tanstackAppAt('/')
  await render(<App />)
  await userEvent.click(page.getByRole('link', { name: 'Slow page' }))
  await expect.element(page.getByText('Loading the next page')).toBeVisible()

  answerSlowPage()

  await expect.element(locationIs('/slow')).toBeVisible()
  await expect.element(page.getByText('Loading the next page')).not.toBeInTheDocument()
})

test('with unsaved changes, TanStack Router blocks link navigation, and the location stays "/"', async () => {
  const { App } = tanstackAppAt('/')
  await render(<App />)
  await userEvent.click(page.getByRole('checkbox', { name: 'Unsaved changes' }))

  await userEvent.click(page.getByRole('link', { name: 'Invoices' }))

  await expect.element(leaveWarning()).toBeVisible()
  await expect.element(locationIs('/')).toBeVisible()
})

test('with unsaved changes, TanStack Router blocks programmatic navigation to "/customers"', async () => {
  const { App } = tanstackAppAt('/')
  await render(<App />)
  await userEvent.click(page.getByRole('checkbox', { name: 'Unsaved changes' }))

  await userEvent.click(page.getByRole('button', { name: 'Customers', exact: true }))

  await expect.element(leaveWarning()).toBeVisible()
  await expect.element(locationIs('/')).toBeVisible()
})

test('proceed resumes navigation to "/invoices"', async () => {
  const { App } = tanstackAppAt('/')
  await render(<App />)
  await userEvent.click(page.getByRole('checkbox', { name: 'Unsaved changes' }))
  await userEvent.click(page.getByRole('link', { name: 'Invoices' }))

  await userEvent.click(page.getByRole('button', { name: 'Leave' }))

  await expect.element(locationIs('/invoices')).toBeVisible()
  await expect.element(leaveWarning()).not.toBeInTheDocument()
})

test('reset cancels navigation, closes the warning and keeps the location at "/"', async () => {
  const { App } = tanstackAppAt('/')
  await render(<App />)
  await userEvent.click(page.getByRole('checkbox', { name: 'Unsaved changes' }))
  await userEvent.click(page.getByRole('link', { name: 'Invoices' }))

  await userEvent.click(page.getByRole('button', { name: 'Stay' }))

  await expect.element(leaveWarning()).not.toBeInTheDocument()
  await expect.element(locationIs('/')).toBeVisible()
})

test('when the changes are saved, TanStack Router allows link navigation to "/invoices"', async () => {
  const { App } = tanstackAppAt('/')
  await render(<App />)
  const unsaved = page.getByRole('checkbox', { name: 'Unsaved changes' })
  await userEvent.click(unsaved)
  await userEvent.click(unsaved)

  await userEvent.click(page.getByRole('link', { name: 'Invoices' }))

  await expect.element(locationIs('/invoices')).toBeVisible()
  await expect.element(leaveWarning()).not.toBeInTheDocument()
})

test('saving while navigation is blocked closes the warning and keeps the location at "/"', async () => {
  const { App } = tanstackAppAt('/')
  await render(<App />)
  const unsaved = page.getByRole('checkbox', { name: 'Unsaved changes' })
  await userEvent.click(unsaved)
  await userEvent.click(page.getByRole('link', { name: 'Invoices' }))
  await expect.element(leaveWarning()).toBeVisible()

  await userEvent.click(unsaved)

  await expect.element(leaveWarning()).not.toBeInTheDocument()
  await expect.element(locationIs('/')).toBeVisible()
})
