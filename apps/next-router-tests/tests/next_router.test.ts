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

test('useUrlState through the Next.js adapter writes URL state with scroll: false and keeps the scroll position', async ({
  page,
}) => {
  await page.goto('/invoices?v[page]=1')
  await expect(page.getByText('state:page=1', { exact: true })).toBeVisible()

  await page.evaluate(() => window.scrollTo(0, 600))
  const scrollBefore = await page.evaluate(() => window.scrollY)
  expect(scrollBefore).toBeGreaterThan(0)

  await page.getByRole('button', { name: 'Set page 2' }).click()

  await expect(page.getByText('state:page=2', { exact: true })).toBeVisible()
  const scrollAfter = await page.evaluate(() => window.scrollY)
  expect(scrollAfter).toBe(scrollBefore)
})

test('navigate of the Next.js adapter defaults scroll to true and scrolls back to the top', async ({
  page,
}) => {
  await page.goto('/invoices')
  await page.evaluate(() => window.scrollTo(0, 600))
  const scrollBefore = await page.evaluate(() => window.scrollY)
  expect(scrollBefore).toBeGreaterThan(0)

  await page.getByRole('button', { name: 'Invoices with scroll' }).click()

  await expect(locationTextLocator(page, '/invoices?from=probe')).toBeVisible()
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0)
})

test('the Next.js adapter reads repeated keys from the search string', async ({ page }) => {
  await page.goto('/invoices?v[status]=paid&v[status]=open')

  await expect(locationTextLocator(page, '/invoices?v[status]=paid&v[status]=open')).toBeVisible()
})
