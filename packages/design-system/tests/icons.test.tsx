import {
  Alert02Icon,
  FileNotFoundIcon,
  PanelLeftIcon,
  Tick02Icon,
  WifiOff01Icon,
} from '@hugeicons/core-free-icons'
import { expect, test } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { createIcon, Icon, IconsProvider } from '../src/main.ts'

test.each([
  ['check', Tick02Icon],
  ['warning', Alert02Icon],
  ['not-found', FileNotFoundIcon],
  ['offline', WifiOff01Icon],
  ['sidebar', PanelLeftIcon],
] as const)('Icon renders the default icon for "%s"', async (name, svg) => {
  const Expected = createIcon(svg)
  await render(
    <>
      <span data-testid="default">
        <Icon name={name} />
      </span>
      <span data-testid="expected">
        <Expected />
      </span>
    </>
  )

  expect(page.getByTestId('default').element().innerHTML).toBe(
    page.getByTestId('expected').element().innerHTML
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
