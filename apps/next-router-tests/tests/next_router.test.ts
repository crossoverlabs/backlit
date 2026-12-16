import { expect, test, type Page } from '@playwright/test'

/** The location that the probe shows, such as `/invoices`. */
function locationIs(page: Page, path: string) {
  return page.getByText(path, { exact: true })
}

function leaveWarning(page: Page) {
  return page.getByRole('alertdialog', { name: 'Leave this page?' })
}

test('the Next.js adapter at "/invoices?page=2" gives that location to useRouter', async ({
  page,
}) => {
  await page.goto('/invoices?page=2')

  await expect(locationIs(page, '/invoices?page=2')).toBeVisible()
})

test('a click on the Link of the Next.js adapter goes to "/invoices"', async ({ page }) => {
  await page.goto('/')

  await page.getByRole('link', { name: 'Invoices' }).click()

  await expect(page.getByRole('heading', { name: 'Invoices' })).toBeVisible()
  await expect(locationIs(page, '/invoices')).toBeVisible()
})

test('navigate of the Next.js adapter goes to "/customers"', async ({ page }) => {
  await page.goto('/')

  await page.getByRole('button', { name: 'Customers', exact: true }).click()

  await expect(page.getByRole('heading', { name: 'Customers' })).toBeVisible()
  await expect(locationIs(page, '/customers')).toBeVisible()
})

test('navigate of the Next.js adapter with replace replaces "/invoices", so Back goes to "/"', async ({
  page,
}) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'Invoices' }).click()
  await expect(locationIs(page, '/invoices')).toBeVisible()
  await page.getByRole('button', { name: 'Customers in place' }).click()
  await expect(locationIs(page, '/customers')).toBeVisible()

  await page.goBack()

  await expect(page.getByRole('heading', { name: 'Home' })).toBeVisible()
  await expect(locationIs(page, '/')).toBeVisible()
})

test('the Next.js adapter is pending while the server component of "/slow" waits, and the page stays', async ({
  page,
}) => {
  await page.goto('/')

  await page.getByRole('link', { name: 'Slow page' }).click()

  await expect(page.getByText('Loading the next page')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Home' })).toBeVisible()
})

test('the Next.js adapter is not pending when Next.js renders "/slow"', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'Slow page' }).click()
  await expect(page.getByText('Loading the next page')).toBeVisible()

  await expect(page.getByRole('heading', { name: 'Slow page' })).toBeVisible()

  await expect(page.getByText('Loading the next page')).toBeHidden()
})

test('with unsaved changes, the Next.js adapter holds a click on a link, and the location stays "/"', async ({
  page,
}) => {
  await page.goto('/')
  await page.getByRole('checkbox', { name: 'Unsaved changes' }).check()

  await page.getByRole('link', { name: 'Invoices' }).click()

  await expect(leaveWarning(page)).toBeVisible()
  await expect(locationIs(page, '/')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Home' })).toBeVisible()
})

test('with unsaved changes, the Next.js adapter holds navigate to "/customers"', async ({
  page,
}) => {
  await page.goto('/')
  await page.getByRole('checkbox', { name: 'Unsaved changes' }).check()

  await page.getByRole('button', { name: 'Customers', exact: true }).click()

  await expect(leaveWarning(page)).toBeVisible()
  await expect(locationIs(page, '/')).toBeVisible()
})

test('proceed of the Next.js adapter lets the held navigation go to "/invoices"', async ({
  page,
}) => {
  await page.goto('/')
  await page.getByRole('checkbox', { name: 'Unsaved changes' }).check()
  await page.getByRole('link', { name: 'Invoices' }).click()

  await page.getByRole('button', { name: 'Leave' }).click()

  await expect(page.getByRole('heading', { name: 'Invoices' })).toBeVisible()
  await expect(leaveWarning(page)).toBeHidden()
})

test('reset of the Next.js adapter stays on "/", and the warning closes', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('checkbox', { name: 'Unsaved changes' }).check()
  await page.getByRole('link', { name: 'Invoices' }).click()

  await page.getByRole('button', { name: 'Stay' }).click()

  await expect(leaveWarning(page)).toBeHidden()
  await expect(locationIs(page, '/')).toBeVisible()
})

test('when the changes are saved, the Next.js adapter lets a link go to "/invoices"', async ({
  page,
}) => {
  await page.goto('/')
  const unsaved = page.getByRole('checkbox', { name: 'Unsaved changes' })
  await unsaved.check()
  await unsaved.uncheck()

  await page.getByRole('link', { name: 'Invoices' }).click()

  await expect(page.getByRole('heading', { name: 'Invoices' })).toBeVisible()
  await expect(leaveWarning(page)).toBeHidden()
})

test('when the changes are saved while the Next.js adapter holds a link, the warning closes, and the location stays "/"', async ({
  page,
}) => {
  await page.goto('/')
  const unsaved = page.getByRole('checkbox', { name: 'Unsaved changes' })
  await unsaved.check()
  await page.getByRole('link', { name: 'Invoices' }).click()
  await expect(leaveWarning(page)).toBeVisible()

  await unsaved.uncheck()

  await expect(leaveWarning(page)).toBeHidden()
  await expect(locationIs(page, '/')).toBeVisible()
})

test('with unsaved changes, the browser warns before it leaves an app on Next.js', async ({
  page,
}) => {
  await page.goto('/')
  await page.getByRole('checkbox', { name: 'Unsaved changes' }).check()
  const dialog = page.waitForEvent('dialog')

  // Headless Chromium shows no dialog on `page.close`, so the test goes to a page outside the app.
  void page.goto('about:blank').catch(() => {})

  const shown = await dialog
  expect(shown.type()).toBe('beforeunload')
  await shown.dismiss()
})

test('with no unsaved changes, the browser leaves an app on Next.js with no warning', async ({
  page,
}) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'Invoices' }).click()
  await expect(page.getByRole('heading', { name: 'Invoices' })).toBeVisible()
  const dialogs: string[] = []
  page.on('dialog', (shown) => {
    dialogs.push(shown.type())
    void shown.dismiss()
  })

  await page.goto('about:blank')

  expect(dialogs).toEqual([])
})

test('with unsaved changes, the Back button of the browser does not wait in an app on Next.js', async ({
  page,
}) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'Invoices' }).click()
  await expect(page.getByRole('heading', { name: 'Invoices' })).toBeVisible()
  await page.getByRole('checkbox', { name: 'Unsaved changes' }).check()

  await page.goBack()

  await expect(page.getByRole('heading', { name: 'Home' })).toBeVisible()
  await expect(leaveWarning(page)).toBeHidden()
})
