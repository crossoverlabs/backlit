import { expect, test } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { TextValue } from '../src/main.ts'

test('a text value gives a theme its slot and its class', async () => {
  await render(<TextValue>Waiting on the supplier</TextValue>)
  const value = page.getByText('Waiting on the supplier')

  await expect.element(value).toHaveAttribute('data-slot', 'text-value')
  await expect.element(value).toHaveClass('cn-text-value')
})

test('a text value shows the text in full by default', async () => {
  await render(<TextValue>Waiting on the supplier</TextValue>)

  await expect
    .element(page.getByText('Waiting on the supplier'))
    .toHaveClass('cn-text-value-lines-full')
})

test.each([{ lines: 'line' as const }, { lines: 'full' as const }])(
  'a text value with lines="$lines" writes its class',
  async ({ lines }) => {
    await render(<TextValue lines={lines}>Waiting on the supplier</TextValue>)

    await expect
      .element(page.getByText('Waiting on the supplier'))
      .toHaveClass(`cn-text-value-lines-${lines}`)
  }
)
