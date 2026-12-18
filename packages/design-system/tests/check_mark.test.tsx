import { expect, test } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { CheckMark } from '../src/main.ts'

test.each([
  { isChecked: true, name: 'Yes' },
  { isChecked: false, name: 'No' },
])(
  'a check mark with checked=$isChecked has the accessible name "$name"',
  async ({ isChecked, name }) => {
    await render(<CheckMark checked={isChecked} />)

    await expect.element(page.getByRole('img', { name })).toBeVisible()
  }
)

test.each([
  { isChecked: true, name: 'Yes', stateClass: 'cn-check-mark-state-checked' },
  { isChecked: false, name: 'No', stateClass: 'cn-check-mark-state-unchecked' },
])(
  'a check mark with checked=$isChecked exposes its slot and $stateClass class for theming',
  async ({ isChecked, name, stateClass }) => {
    await render(<CheckMark checked={isChecked} />)
    const mark = page.getByRole('img', { name })

    await expect.element(mark).toHaveAttribute('data-slot', 'check-mark')
    await expect.element(mark).toHaveClass('cn-check-mark', stateClass)
  }
)

test.each([
  { props: { checked: true, checkedLabel: 'Ja' }, name: 'Ja', description: 'checkedLabel "Ja"' },
  {
    props: { checked: false, uncheckedLabel: 'Nein' },
    name: 'Nein',
    description: 'uncheckedLabel "Nein"',
  },
])('a check mark with $description has the accessible name "$name"', async ({ props, name }) => {
  await render(<CheckMark {...props} />)

  await expect.element(page.getByRole('img', { name })).toBeVisible()
})
