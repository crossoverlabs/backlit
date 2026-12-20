import { expect, test, type Page } from '@playwright/test'

/** The location that the probe shows, such as `/invoices`. */
function locationTextLocator(page: Page, path: string) {
  return page.getByText(path, { exact: true })
}

function leaveWarning(page: Page) {
  return page.getByRole('alertdialog', { name: 'Leave this page?' })
}

test('the Next.js adapter at "/invoices?page=2" gives that location to useRouter', async ({
  page,
}) => {
  await page.goto('/invoices?page=2')

  await expect(locationTextLocator(page, '/invoices?page=2')).toBeVisible()
})

test('a click on the Link of the Next.js adapter goes to "/invoices"', async ({ page }) => {
  await page.goto('/')

  await page.getByRole('link', { name: 'Invoices' }).click()

  await expect(page.getByRole('heading', { name: 'Invoices' })).toBeVisible()
  await expect(locationTextLocator(page, '/invoices')).toBeVisible()
})

test('navigate of the Next.js adapter goes to "/customers"', async ({ page }) => {
  await page.goto('/')

  await page.getByRole('button', { name: 'Customers', exact: true }).click()

  await expect(page.getByRole('heading', { name: 'Customers' })).toBeVisible()
  await expect(locationTextLocator(page, '/customers')).toBeVisible()
})

test('navigate of the Next.js adapter with replace replaces "/invoices", so Back goes to "/"', async ({
  page,
}) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'Invoices' }).click()
  await expect(locationTextLocator(page, '/invoices')).toBeVisible()
  await page.getByRole('button', { name: 'Customers in place' }).click()
  await expect(locationTextLocator(page, '/customers')).toBeVisible()

  await page.goBack()

  await expect(page.getByRole('heading', { name: 'Home' })).toBeVisible()
  await expect(locationTextLocator(page, '/')).toBeVisible()
})

test('useIsNavigating returns false and useNavigationBlocker is a no-op in the Next.js adapter', async ({
  page,
}) => {
  await page.goto('/')
  await page.getByRole('checkbox', { name: 'Unsaved changes' }).check()

  await page.getByRole('link', { name: 'Invoices' }).click()

  await expect(page.getByRole('heading', { name: 'Invoices' })).toBeVisible()
  await expect(page.getByText('Loading the next page')).toBeHidden()
  await expect(leaveWarning(page)).toBeHidden()
})
