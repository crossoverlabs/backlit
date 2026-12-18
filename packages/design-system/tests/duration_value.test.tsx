import { expect, test } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { DurationValue } from '../src/main.ts'

test('a duration value exposes its slot and classes for theming', async () => {
  await render(<DurationValue value={{ minutes: 5 }} />)
  const value = page.getByText('5 min', { exact: true })

  await expect.element(value).toHaveAttribute('data-slot', 'duration-value')
  await expect.element(value).toHaveClass('cn-duration-value cn-duration-value-state-filled')
})

test.each([
  { label: '1h 30m', value: { hours: 1, minutes: 30 }, format: undefined, text: '1 hr, 30 min' },
  {
    label: '2d 4h 4m 10s',
    value: { days: 2, hours: 4, minutes: 4, seconds: 10 },
    format: { style: 'narrow' as const },
    text: '2d 4h 4m 10s',
  },
  {
    label: '0s',
    value: { hours: 0, minutes: 0, seconds: 0 },
    format: { style: 'narrow' as const, secondsDisplay: 'always' as const },
    text: '0s',
  },
])('a duration value draws $label as "$text"', async ({ value, format, text }) => {
  await render(<DurationValue value={value} format={format} />)

  await expect.element(page.getByText(text, { exact: true })).toBeVisible()
})

test('a duration value shows a dash for null', async () => {
  await render(<DurationValue value={null} />)

  await expect.element(page.getByText('—', { exact: true })).toBeVisible()
})

test('a duration value uses the empty state class for null', async () => {
  await render(<DurationValue value={null} />)

  await expect
    .element(page.getByText('—', { exact: true }))
    .toHaveClass('cn-duration-value-state-empty')
})

test('a duration value with a tone writes the tone', async () => {
  await render(<DurationValue value={{ minutes: 5 }} tone="warning" />)

  await expect
    .element(page.getByText('5 min', { exact: true }))
    .toHaveAttribute('data-tone', 'warning')
})

test('a duration value with the neutral tone writes no tone', async () => {
  await render(<DurationValue value={{ minutes: 5 }} tone="neutral" />)

  await expect.element(page.getByText('5 min', { exact: true })).not.toHaveAttribute('data-tone')
})

test('a duration value joins a prefix and a suffix to the formatted duration with a space', async () => {
  await render(
    <DurationValue
      value={{ hours: 1, minutes: 30 }}
      format={{ style: 'narrow' }}
      prefix="about"
      suffix="per week"
    />
  )

  await expect.element(page.getByText('about 1h 30m per week', { exact: true })).toBeVisible()
})

test('a duration value shows only a dash for null, even with a prefix and suffix', async () => {
  await render(<DurationValue value={null} prefix="about" suffix="per week" />)

  await expect.element(page.getByText('—', { exact: true })).toBeVisible()
})
