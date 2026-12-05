import { expect, test } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { CheckMark } from '../src/main.ts'

test('a true value reads as "Yes" and gives a theme its slot and state class', async () => {
  await render(<CheckMark checked />)
  const mark = page.getByRole('img', { name: 'Yes' })

  await expect.element(mark).toBeVisible()
  await expect.element(mark).toHaveAttribute('data-slot', 'check-mark')
  await expect.element(mark).toHaveClass('cn-check-mark', 'cn-check-mark-state-checked')
})

test('a false value reads as "No" and draws a dash', async () => {
  await render(<CheckMark checked={false} />)
  const mark = page.getByRole('img', { name: 'No' })

  await expect.element(mark).toBeVisible()
  await expect.element(mark).toHaveClass('cn-check-mark-state-unchecked')
})

test('the caller can name each value', async () => {
  await render(
    <>
      <CheckMark checked checkedLabel="Ja" />
      <CheckMark checked={false} uncheckedLabel="Nein" />
    </>
  )
  await expect.element(page.getByRole('img', { name: 'Ja' })).toBeVisible()
  await expect.element(page.getByRole('img', { name: 'Nein' })).toBeVisible()
})
