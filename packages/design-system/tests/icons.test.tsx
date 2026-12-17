import { Tick02Icon } from '@hugeicons/core-free-icons'
import { expect, test } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { createIcon, Icon, IconsProvider } from '../src/main.ts'

test('Icon renders a default icon by name', async () => {
  const Tick = createIcon(Tick02Icon)
  await render(
    <>
      <span data-testid="default">
        <Icon name="check" />
      </span>
      <span data-testid="tick">
        <Tick />
      </span>
    </>
  )

  expect(page.getByTestId('default').element().innerHTML).toBe(
    page.getByTestId('tick').element().innerHTML
  )
})

test('Icon renders nothing when the registry lacks the requested icon', async () => {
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
