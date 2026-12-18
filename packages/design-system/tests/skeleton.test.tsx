import { expect, test } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'

import { Skeleton } from '../src/main.ts'
import { elementBySlot } from './helpers/slots.ts'

test('a skeleton gives a theme its slot and its class', async () => {
  await render(<Skeleton />)
  // beacon-allow ui-design-tests: a decorative skeleton has no role and no text, and `data-slot` is its stable name (docs/packages.md)
  const skeleton = page.elementLocator(elementBySlot('skeleton'))

  await expect.element(skeleton).toHaveClass('cn-skeleton')
})

test('a skeleton hides itself from assistive technology by default', async () => {
  await render(<Skeleton />)
  // beacon-allow ui-design-tests: a decorative skeleton has no role and no text, and `data-slot` is its stable name (docs/packages.md)
  const skeleton = page.elementLocator(elementBySlot('skeleton'))

  await expect.element(skeleton).toHaveAttribute('aria-hidden', 'true')
})

test('a caller can expose a standalone skeleton as a named status', async () => {
  await render(<Skeleton role="status" aria-label="Loading navigation" aria-hidden={false} />)

  await expect.element(page.getByRole('status', { name: 'Loading navigation' })).toBeVisible()
})

test.each([
  { width: 120, height: 14, expectedWidth: '120px', expectedHeight: '14px' },
  { width: '72%', height: '1.25rem', expectedWidth: '72%', expectedHeight: '1.25rem' },
])(
  'a skeleton applies width $width and height $height to its style',
  async ({ width, height, expectedWidth, expectedHeight }) => {
    await render(<Skeleton width={width} height={height} />)
    // beacon-allow ui-design-tests: a decorative skeleton has no role and no text, and `data-slot` is its stable name (docs/packages.md)
    const skeleton = page.elementLocator(elementBySlot('skeleton'))

    // beacon-allow ui-design-tests: `width` and `height` are plain sizing props of `Skeleton` (T-089), so proving the prop behaviour asserts their inline values
    expect((skeleton.element() as HTMLElement).style.width).toBe(expectedWidth)
    // beacon-allow ui-design-tests: `width` and `height` are plain sizing props of `Skeleton` (T-089), so proving the prop behaviour asserts their inline values
    expect((skeleton.element() as HTMLElement).style.height).toBe(expectedHeight)
  }
)

test('a skeleton with no size props or style writes no style attribute', async () => {
  await render(<Skeleton />)
  // beacon-allow ui-design-tests: a decorative skeleton has no role and no text, and `data-slot` is its stable name (docs/packages.md)
  const skeleton = page.elementLocator(elementBySlot('skeleton'))

  await expect.element(skeleton).not.toHaveAttribute('style')
})

test('width and height props override matching style keys', async () => {
  await render(<Skeleton width={96} height={12} style={{ width: 20, height: 4 }} />)
  // beacon-allow ui-design-tests: a decorative skeleton has no role and no text, and `data-slot` is its stable name (docs/packages.md)
  const skeleton = page.elementLocator(elementBySlot('skeleton'))

  // beacon-allow ui-design-tests: `width` and `height` are plain sizing props of `Skeleton` (T-089), so proving their merge precedence over `style` checks inline style properties
  expect((skeleton.element() as HTMLElement).style.width).toBe('96px')
  // beacon-allow ui-design-tests: `width` and `height` are plain sizing props of `Skeleton` (T-089), so proving their merge precedence over `style` checks inline style properties
  expect((skeleton.element() as HTMLElement).style.height).toBe('12px')
})

test('a skeleton keeps unrelated style properties when width and height are set', async () => {
  await render(<Skeleton width={96} height={12} style={{ opacity: 0.5 }} />)
  // beacon-allow ui-design-tests: a decorative skeleton has no role and no text, and `data-slot` is its stable name (docs/packages.md)
  const skeleton = page.elementLocator(elementBySlot('skeleton'))

  // beacon-allow ui-design-tests: proving that `style` properties other than `width` and `height` are preserved checks the inline style property
  expect((skeleton.element() as HTMLElement).style.opacity).toBe('0.5')
})

test('a skeleton forwards style when width and height are omitted', async () => {
  await render(<Skeleton style={{ opacity: 0.5 }} />)
  // beacon-allow ui-design-tests: a decorative skeleton has no role and no text, and `data-slot` is its stable name (docs/packages.md)
  const skeleton = page.elementLocator(elementBySlot('skeleton'))

  // beacon-allow ui-design-tests: proving that `style` is forwarded when `width` and `height` are omitted checks inline style properties
  expect((skeleton.element() as HTMLElement).style.opacity).toBe('0.5')
  // beacon-allow ui-design-tests: proving that omitted `width` writes no inline width checks the inline style property
  expect((skeleton.element() as HTMLElement).style.width).toBe('')
  // beacon-allow ui-design-tests: proving that omitted `height` writes no inline height checks the inline style property
  expect((skeleton.element() as HTMLElement).style.height).toBe('')
})

test.each([
  {
    name: 'width keeps style height',
    props: { width: 96, style: { height: 20 } },
    expectedWidth: '96px',
    expectedHeight: '20px',
  },
  {
    name: 'height keeps style width',
    props: { height: 12, style: { width: 80 } },
    expectedWidth: '80px',
    expectedHeight: '12px',
  },
])('a skeleton with only $name', async ({ props, expectedWidth, expectedHeight }) => {
  await render(<Skeleton {...props} />)
  // beacon-allow ui-design-tests: a decorative skeleton has no role and no text, and `data-slot` is its stable name (docs/packages.md)
  const skeleton = page.elementLocator(elementBySlot('skeleton'))

  // beacon-allow ui-design-tests: `width` and `height` are plain sizing props of `Skeleton` (T-089), so proving single-axis merging checks inline style properties
  expect((skeleton.element() as HTMLElement).style.width).toBe(expectedWidth)
  // beacon-allow ui-design-tests: `width` and `height` are plain sizing props of `Skeleton` (T-089), so proving single-axis merging checks inline style properties
  expect((skeleton.element() as HTMLElement).style.height).toBe(expectedHeight)
})
