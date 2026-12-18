import { createRef } from 'react'
import { Field } from '@base-ui/react/field'
import { expect, test, vi } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-react'

import { NumberSlider } from '../src/main.ts'
import { ControlledNumberSlider } from './helpers/number_slider.tsx'

/*
 * The slider is a native range input. Its `min` and `max` attributes give the
 * accessible minimum and maximum, so it has no `aria-valuemin` and no
 * `aria-valuemax`.
 */
test.each([
  { attribute: 'min', value: '0' },
  { attribute: 'max', value: '40' },
])('a number slider from 0 to 40 gives $value as its $attribute', async ({ attribute, value }) => {
  await render(
    <Field.Root>
      <Field.Label>Hours</Field.Label>
      <NumberSlider value={12} onValueChange={() => {}} min={0} max={40} />
    </Field.Root>
  )

  await expect
    .element(page.getByRole('slider', { name: 'Hours' }))
    .toHaveAttribute(attribute, value)
})

test('a slider exposes its value of 12 through aria-valuenow', async () => {
  await render(
    <Field.Root>
      <Field.Label>Hours</Field.Label>
      <NumberSlider value={12} onValueChange={() => {}} min={0} max={40} />
    </Field.Root>
  )

  await expect
    .element(page.getByRole('slider', { name: 'Hours' }))
    .toHaveAttribute('aria-valuenow', '12')
})

test('a number slider shows its value text', async () => {
  await render(
    <Field.Root>
      <Field.Label>Hours</Field.Label>
      <NumberSlider value={12} onValueChange={() => {}} min={0} max={40} valueText="12 h" />
    </Field.Root>
  )

  await expect.element(page.getByText('12 h', { exact: true })).toBeVisible()
})

test('a slider with no value reports min through aria-valuenow', async () => {
  await render(
    <Field.Root>
      <Field.Label>Hours</Field.Label>
      <NumberSlider value={null} onValueChange={() => {}} min={10} max={40} />
    </Field.Root>
  )

  await expect
    .element(page.getByRole('slider', { name: 'Hours' }))
    .toHaveAttribute('aria-valuenow', '10')
})

test('a slider with no value text shows no value row text', async () => {
  await render(
    <Field.Root>
      <Field.Label>Hours</Field.Label>
      <NumberSlider value={null} onValueChange={() => {}} min={10} max={40} />
    </Field.Root>
  )

  await expect.element(page.getByRole('group', { name: 'Hours' })).toHaveTextContent('')
})

test('an empty slider does not call onValueChange on mount', async () => {
  const onValueChange = vi.fn()
  await render(
    <Field.Root>
      <Field.Label>Hours</Field.Label>
      <NumberSlider value={null} onValueChange={onValueChange} min={10} max={40} />
    </Field.Root>
  )

  await expect.element(page.getByRole('slider', { name: 'Hours' })).toBeVisible()
  expect(onValueChange).not.toHaveBeenCalled()
})

test('a slider with value 45 and max 40 reports 40 through aria-valuenow', async () => {
  await render(
    <Field.Root>
      <Field.Label>Hours</Field.Label>
      <NumberSlider value={45} onValueChange={() => {}} min={0} max={40} />
    </Field.Root>
  )

  await expect
    .element(page.getByRole('slider', { name: 'Hours' }))
    .toHaveAttribute('aria-valuenow', '40')
})

test('a slider with value 45 and max 40 shows "45 h"', async () => {
  await render(
    <Field.Root>
      <Field.Label>Hours</Field.Label>
      <NumberSlider value={45} onValueChange={() => {}} min={0} max={40} valueText="45 h" />
    </Field.Root>
  )

  await expect.element(page.getByText('45 h', { exact: true })).toBeVisible()
})

test('a slider with value 45 and max 40 does not call onValueChange on mount', async () => {
  const onValueChange = vi.fn()
  await render(
    <Field.Root>
      <Field.Label>Hours</Field.Label>
      <NumberSlider value={45} onValueChange={onValueChange} min={0} max={40} />
    </Field.Root>
  )

  await expect.element(page.getByRole('slider', { name: 'Hours' })).toBeVisible()
  expect(onValueChange).not.toHaveBeenCalled()
})

test('a slider with a value below min reports min through aria-valuenow', async () => {
  await render(
    <Field.Root>
      <Field.Label>Hours</Field.Label>
      <NumberSlider value={-5} onValueChange={() => {}} min={0} max={40} />
    </Field.Root>
  )

  await expect
    .element(page.getByRole('slider', { name: 'Hours' }))
    .toHaveAttribute('aria-valuenow', '0')
})

test('ArrowRight increases the value by the configured step', async () => {
  await render(<ControlledNumberSlider label="Hours" initial={10} min={0} max={40} step={5} />)

  await userEvent.tab()
  await userEvent.keyboard('{ArrowRight}')

  await expect.element(page.getByTestId('value')).toHaveTextContent('15')
})

test('an arrow key sets an empty slider’s value', async () => {
  await render(<ControlledNumberSlider label="Hours" initial={null} min={0} max={40} step={5} />)

  await userEvent.tab()
  await expect.element(page.getByTestId('value')).toHaveTextContent('null')
  await userEvent.keyboard('{ArrowRight}')

  await expect.element(page.getByTestId('value')).toHaveTextContent('5')
})

test('Arrow Left keeps an empty slider’s value null', async () => {
  await render(<ControlledNumberSlider label="Hours" initial={null} min={0} max={40} step={5} />)

  await userEvent.tab()
  await expect.element(page.getByRole('slider', { name: 'Hours' })).toHaveFocus()
  await userEvent.keyboard('{ArrowLeft}')

  await expect.element(page.getByTestId('value')).toHaveTextContent('null')
})

test('a disabled number slider ignores the arrow keys', async () => {
  await render(<ControlledNumberSlider label="Hours" initial={10} min={0} max={40} disabled />)

  await userEvent.tab()
  await userEvent.keyboard('{ArrowRight}')

  await expect.element(page.getByRole('slider', { name: 'Hours' })).toBeDisabled()
  await expect.element(page.getByTestId('value')).toHaveTextContent('10')
})

test('a number slider exposes its slots and class for theming', async () => {
  await render(
    <Field.Root>
      <Field.Label>Hours</Field.Label>
      <NumberSlider value={12} onValueChange={() => {}} min={0} max={40} valueText="12 h" />
    </Field.Root>
  )
  const slider = page.getByRole('group', { name: 'Hours' })

  await expect.element(slider).toHaveAttribute('data-slot', 'number-slider')
  await expect.element(slider).toHaveClass('cn-number-slider')
  await expect
    .element(page.getByText('12 h', { exact: true }))
    .toHaveAttribute('data-slot', 'number-slider-value')
})

test('a number slider calls onBlur when the focus leaves it', async () => {
  const onBlur = vi.fn()
  await render(
    <Field.Root>
      <Field.Label>Hours</Field.Label>
      <NumberSlider value={12} onValueChange={() => {}} min={0} max={40} onBlur={onBlur} />
    </Field.Root>
  )

  await userEvent.tab()
  await expect.element(page.getByRole('slider', { name: 'Hours' })).toHaveFocus()
  await userEvent.tab()

  expect(onBlur).toHaveBeenCalledOnce()
})

test('a slider passes the name "hours" to its input', async () => {
  await render(
    <Field.Root>
      <Field.Label>Hours</Field.Label>
      <NumberSlider value={12} onValueChange={() => {}} min={0} max={40} name="hours" />
    </Field.Root>
  )

  await expect.element(page.getByRole('slider', { name: 'Hours' })).toHaveAttribute('name', 'hours')
})

test('inputRef points to the slider input', async () => {
  const ref = createRef<HTMLInputElement>()
  await render(
    <Field.Root>
      <Field.Label>Hours</Field.Label>
      <NumberSlider value={12} onValueChange={() => {}} min={0} max={40} inputRef={ref} />
    </Field.Root>
  )

  const slider = page.getByRole('slider', { name: 'Hours' })
  await expect.element(slider).toBeVisible()

  expect(ref.current).toBe(slider.element())
})
