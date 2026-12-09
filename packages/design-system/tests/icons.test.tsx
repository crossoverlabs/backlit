import { expect, test } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { Icon, IconsProvider } from '../src/main.ts'

test('Icon draws the default icon of a name', async () => {
  await render(
    <span data-testid="host">
      <Icon name="check" />
    </span>
  )
  await expect.element(page.getByTestId('host')).not.toBeEmptyDOMElement()
})

test('Icon draws nothing for a name with no icon', async () => {
  await render(
    <IconsProvider icons={{}}>
      <span data-testid="host">
        <Icon name="check" />
      </span>
    </IconsProvider>
  )
  await expect.element(page.getByTestId('host')).toBeEmptyDOMElement()
})

test('IconsProvider replaces the icons below it', async () => {
  await render(
    <IconsProvider icons={{ check: () => <span>custom check</span> }}>
      <Icon name="check" />
    </IconsProvider>
  )
  await expect.element(page.getByText('custom check')).toBeVisible()
})
