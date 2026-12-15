import { createRef } from 'react'
import { expect, test, vi } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-react'

import { HoursSlider } from './helpers/number_slider.tsx'

/*
 * The slider is a native range input. Its `min` and `max` attributes give the
 * accessible minimum and maximum, so it has no `aria-valuemin` and no
 * `aria-valuemax`.
 */
test.each([
  { attribute: 'min', value: '0' },
  { attribute: 'max', value: '40' },
])('a number slider from 0 to 40 gives $value as its $attribute', async ({ attribute, value }) => {
  await render(<HoursSlider initial={12} min={0} max={40} />)

  await expect
    .element(page.getByRole('slider', { name: 'Hours' }))
    .toHaveAttribute(attribute, value)
})

test('a number slider with the value 12 gives 12 as its aria-valuenow', async () => {
  await render(<HoursSlider initial={12} min={0} max={40} />)

  await expect
    .element(page.getByRole('slider', { name: 'Hours' }))
    .toHaveAttribute('aria-valuenow', '12')
})

test('a number slider shows its value text on the value row', async () => {
  await render(<HoursSlider initial={12} min={0} max={40} />)

  await expect.element(page.getByText('12 h')).toHaveAttribute('data-slot', 'number-slider-value')
})

test('a number slider with no value puts the thumb at min', async () => {
  await render(<HoursSlider initial={null} min={10} max={40} />)

  await expect
    .element(page.getByRole('slider', { name: 'Hours' }))
    .toHaveAttribute('aria-valuenow', '10')
})

test('a number slider with no value shows an empty value row', async () => {
  await render(<HoursSlider initial={null} min={10} max={40} />)

  await expect.element(page.getByRole('slider', { name: 'Hours' })).toBeVisible()
  await expect.element(page.getByText(/ h$/)).not.toBeInTheDocument()
})

test('a number slider with no value leaves the value of the caller null', async () => {
  await render(<HoursSlider initial={null} min={10} max={40} />)

  await expect.element(page.getByTestId('value')).toHaveTextContent('null')
})

test('a number slider with the value 45 above max 40 puts the thumb at max', async () => {
  await render(<HoursSlider initial={45} min={0} max={40} />)

  await expect
    .element(page.getByRole('slider', { name: 'Hours' }))
    .toHaveAttribute('aria-valuenow', '40')
})

test('a number slider with the value 45 above max 40 shows "45 h" on the value row', async () => {
  await render(<HoursSlider initial={45} min={0} max={40} />)

  await expect.element(page.getByText('45 h')).toBeVisible()
})

test('a number slider with the value 45 above max 40 leaves the value of the caller at 45', async () => {
  await render(<HoursSlider initial={45} min={0} max={40} />)

  await expect.element(page.getByTestId('value')).toHaveTextContent('45')
})

test('a number slider with a value below min puts the thumb at min', async () => {
  await render(<HoursSlider initial={-5} min={0} max={40} />)

  await expect
    .element(page.getByRole('slider', { name: 'Hours' }))
    .toHaveAttribute('aria-valuenow', '0')
})

test('the arrow keys step the value by step', async () => {
  await render(<HoursSlider initial={10} min={0} max={40} step={5} />)

  await userEvent.tab()
  await userEvent.keyboard('{ArrowRight}')

  await expect.element(page.getByTestId('value')).toHaveTextContent('15')
})

test('an arrow key on a slider with no value gives a value', async () => {
  await render(<HoursSlider initial={null} min={0} max={40} step={5} />)

  await userEvent.tab()
  await expect.element(page.getByTestId('value')).toHaveTextContent('null')
  await userEvent.keyboard('{ArrowRight}')

  await expect.element(page.getByTestId('value')).toHaveTextContent('5')
})

test('Arrow Left on a number slider at min does not call onValueChange', async () => {
  await render(<HoursSlider initial={null} min={0} max={40} step={5} />)

  await userEvent.tab()
  await expect.element(page.getByRole('slider', { name: 'Hours' })).toHaveFocus()
  await userEvent.keyboard('{ArrowLeft}')

  await expect.element(page.getByTestId('value')).toHaveTextContent('null')
})

test('a disabled number slider ignores the arrow keys', async () => {
  await render(<HoursSlider initial={10} min={0} max={40} disabled />)

  await userEvent.tab()
  await userEvent.keyboard('{ArrowRight}')

  await expect.element(page.getByRole('slider', { name: 'Hours' })).toBeDisabled()
  await expect.element(page.getByTestId('value')).toHaveTextContent('10')
})

test('a number slider gives a theme its slot and its class', async () => {
  await render(<HoursSlider initial={12} min={0} max={40} />)
  const slider = page.getByRole('group', { name: 'Hours' })

  await expect.element(slider).toHaveAttribute('data-slot', 'number-slider')
  await expect.element(slider).toHaveClass('cn-number-slider')
})

test('a number slider calls onBlur when the focus leaves it', async () => {
  const onBlur = vi.fn()
  await render(<HoursSlider initial={12} min={0} max={40} onBlur={onBlur} />)

  await userEvent.tab()
  await expect.element(page.getByRole('slider', { name: 'Hours' })).toHaveFocus()
  await userEvent.tab()

  expect(onBlur).toHaveBeenCalledOnce()
})

test('a number slider with name="hours" gives its input the name "hours"', async () => {
  await render(<HoursSlider initial={12} min={0} max={40} name="hours" />)

  await expect.element(page.getByRole('slider', { name: 'Hours' })).toHaveAttribute('name', 'hours')
})

test('a ref passed as inputRef points to the input of the number slider', async () => {
  const ref = createRef<HTMLInputElement>()
  await render(<HoursSlider initial={12} min={0} max={40} inputRef={ref} />)

  const slider = page.getByRole('slider', { name: 'Hours' })
  await expect.element(slider).toBeVisible()

  expect(ref.current).toBe(slider.element())
})
