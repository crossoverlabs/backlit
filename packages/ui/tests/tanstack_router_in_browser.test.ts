import { expect, test } from 'vitest'

import { appPage } from './helpers/app_page.ts'
import { TANSTACK_APP_PAGE } from './helpers/tanstack_app.tsx'

test('with unsaved changes, TanStack Router holds the Back button of the browser, and the location stays "/invoices"', async () => {
  await appPage.open(TANSTACK_APP_PAGE)
  await appPage.click('link', 'Invoices')
  await expect.poll(() => appPage.showsText('/invoices')).toBe(true)
  await appPage.click('checkbox', 'Unsaved changes')

  await appPage.pressBack()

  await expect.poll(() => appPage.showsDialog('Leave this page?')).toBe(true)
  await expect.poll(() => appPage.showsText('/invoices')).toBe(true)
})

test('proceed of TanStack Router lets the held Back go to "/"', async () => {
  await appPage.open(TANSTACK_APP_PAGE)
  await appPage.click('link', 'Invoices')
  await expect.poll(() => appPage.showsText('/invoices')).toBe(true)
  await appPage.click('checkbox', 'Unsaved changes')
  await appPage.pressBack()
  await expect.poll(() => appPage.showsDialog('Leave this page?')).toBe(true)

  await appPage.click('button', 'Leave')

  await expect.poll(() => appPage.showsText('/')).toBe(true)
})

test('with unsaved changes, TanStack Router holds the Forward button of the browser, and the location stays "/"', async () => {
  await appPage.open(TANSTACK_APP_PAGE)
  await appPage.click('link', 'Invoices')
  await expect.poll(() => appPage.showsText('/invoices')).toBe(true)
  await appPage.pressBack()
  await expect.poll(() => appPage.showsText('/')).toBe(true)
  await appPage.click('checkbox', 'Unsaved changes')

  await appPage.pressForward()

  await expect.poll(() => appPage.showsDialog('Leave this page?')).toBe(true)
  await expect.poll(() => appPage.showsText('/')).toBe(true)
})

test('navigate of TanStack Router with replace replaces "/invoices", so Back goes to "/"', async () => {
  await appPage.open(TANSTACK_APP_PAGE)
  await appPage.click('link', 'Invoices')
  await expect.poll(() => appPage.showsText('/invoices')).toBe(true)
  await appPage.click('button', 'Customers in place')
  await expect.poll(() => appPage.showsText('/customers')).toBe(true)

  await appPage.pressBack()

  await expect.poll(() => appPage.showsText('/')).toBe(true)
})

test('with unsaved changes, the browser warns before it leaves an app on TanStack Router', async () => {
  await appPage.open(TANSTACK_APP_PAGE)
  await appPage.click('checkbox', 'Unsaved changes')

  expect(await appPage.leave()).toBe('beforeunload')
})

test('with no unsaved changes, the browser leaves an app on TanStack Router with no warning', async () => {
  await appPage.open(TANSTACK_APP_PAGE)
  await appPage.click('link', 'Invoices')

  expect(await appPage.leave()).toBe('none')
})
