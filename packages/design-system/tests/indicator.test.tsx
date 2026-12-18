import { expect, test } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { Indicator } from '../src/main.ts'
import { computedColour } from './helpers/colours.ts'
import { elementBySlot } from './helpers/slots.ts'

test('an indicator shows its text and exposes its slot for theming', async () => {
  await render(<Indicator>Active</Indicator>)
  const indicator = page.getByText('Active', { exact: true })

  await expect.element(indicator).toHaveAttribute('data-slot', 'indicator')
  await expect.element(indicator).toHaveClass('cn-indicator')
})

test('an indicator with a tone writes the tone', async () => {
  await render(<Indicator tone="success">Active</Indicator>)
  await expect
    .element(page.getByText('Active', { exact: true }))
    .toHaveAttribute('data-tone', 'success')
})

test('an indicator with no tone writes the neutral tone', async () => {
  await render(<Indicator>Default</Indicator>)
  await expect
    .element(page.getByText('Default', { exact: true }))
    .toHaveAttribute('data-tone', 'neutral')
})

test('an indicator hides its dot from assistive technology', async () => {
  await render(<Indicator tone="success">Active</Indicator>)
  // beacon-allow ui-design-tests: the dot has no role and no text, and `data-slot` is its stable name (docs/packages.md)
  const indicatorDot = page.elementLocator(elementBySlot('indicator-dot'))

  await expect.element(indicatorDot).toHaveAttribute('aria-hidden', 'true')
})

test('an indicator uses a neutral dot for a tone without a CSS rule', async () => {
  const neutral = computedColour('var(--muted-foreground)')
  await render(<Indicator tone="nope">Unknown</Indicator>)
  // beacon-allow ui-design-tests: breaks the no-querySelector rule because the dot has no role and no text, and `data-slot` is its stable name (docs/packages.md)
  const indicatorDot = page.elementLocator(elementBySlot('indicator-dot'))

  // beacon-allow ui-design-tests: breaks the no-colour-assertions rule because the dot colour is the only observable result of the neutral tone fallback (decision 0019)
  await expect.element(indicatorDot).toHaveStyle({ backgroundColor: neutral })
})

test('an indicator colors its dot with the custom tone', async () => {
  await render(
    <>
      <style>{`[data-tone='brand'] { --tone: rgb(124, 58, 237); --tone-foreground: rgb(109, 40, 217); }`}</style>
      <Indicator tone="brand">Brand</Indicator>
    </>
  )
  // beacon-allow ui-design-tests: the dot has no role and no text, and `data-slot` is its stable name (docs/packages.md); the colour is the only result of a tone rule (decision 0019)
  const indicatorDot = page.elementLocator(elementBySlot('indicator-dot'))

  await expect.element(indicatorDot).toHaveStyle({ backgroundColor: 'rgb(124, 58, 237)' })
})
