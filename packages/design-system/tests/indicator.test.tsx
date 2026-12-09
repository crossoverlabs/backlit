import { expect, test } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { Indicator } from '../src/main.ts'
import { computedColour, palette } from './helpers/colours.ts'
import { firstChildOf } from './helpers/elements.ts'

test('an indicator shows its text and gives a theme its slot and dot slot', async () => {
  await render(<Indicator>Active</Indicator>)
  const indicator = page.getByText('Active')

  await expect.element(indicator).toHaveAttribute('data-slot', 'indicator')
  await expect.element(indicator).toHaveClass('cn-indicator')

  const dot = firstChildOf(indicator.element())
  await expect.element(dot).toHaveAttribute('data-slot', 'indicator-dot')
  await expect.element(dot).toHaveClass('cn-indicator-dot')
})

test('an indicator writes data-tone and defaults to neutral', async () => {
  await render(
    <>
      <Indicator>Default</Indicator>
      <Indicator tone="success">Active</Indicator>
    </>
  )
  await expect.element(page.getByText('Default')).toHaveAttribute('data-tone', 'neutral')
  await expect.element(page.getByText('Active')).toHaveAttribute('data-tone', 'success')
})

test('an indicator dot is 8px and aria-hidden', async () => {
  await render(<Indicator tone="success">Active</Indicator>)
  const dot = firstChildOf(page.getByText('Active').element())

  await expect.element(dot).toHaveAttribute('aria-hidden', 'true')
  await expect.element(dot).toHaveStyle({ width: '8px', height: '8px' })
})

test.each([
  { tone: 'neutral', colour: 'rgb(97, 97, 97)' },
  { tone: 'info', colour: palette['blue-500'] },
  { tone: 'success', colour: palette['emerald-500'] },
  { tone: 'warning', colour: palette['amber-500'] },
  { tone: 'danger', colour: palette['rose-500'] },
])('a $tone indicator draws its dot in the colour of --tone', async ({ tone, colour }) => {
  await render(<Indicator tone={tone}>Status</Indicator>)
  const dot = firstChildOf(page.getByText('Status').element())

  await expect.element(dot).toHaveStyle({ backgroundColor: computedColour(colour) })
})

test('an indicator with a tone that has no rule draws its dot as neutral', async () => {
  await render(<Indicator tone="nope">Unknown</Indicator>)
  const dot = firstChildOf(page.getByText('Unknown').element())

  await expect.element(dot).toHaveStyle({ backgroundColor: 'rgb(97, 97, 97)' })
})

test('an indicator with an app-defined tone draws its dot in the colour of the rule', async () => {
  await render(
    <>
      <style>{`[data-tone='brand'] { --tone: rgb(124, 58, 237); --tone-foreground: rgb(109, 40, 217); }`}</style>
      <Indicator tone="brand">Brand</Indicator>
    </>
  )
  const dot = firstChildOf(page.getByText('Brand').element())

  await expect.element(dot).toHaveStyle({ backgroundColor: 'rgb(124, 58, 237)' })
})
