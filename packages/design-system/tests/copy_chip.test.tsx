import { expect, onTestFinished, test, vi } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-react'

import { CopyChip } from '../src/main.ts'
import { captureClipboardWrites, removeClipboard } from './helpers/clipboard.ts'
import { moveClock } from './helpers/clock.ts'

test('a copy chip shows its value', async () => {
  await render(<CopyChip value="104213" />)

  await expect.element(page.getByRole('button', { name: '104213' })).toBeVisible()
})

test('clicking a copy chip copies its value to the clipboard', async () => {
  const clipboardWrites = captureClipboardWrites()
  await render(<CopyChip value="104213" />)

  await userEvent.click(page.getByRole('button', { name: '104213' }))

  await expect.poll(() => clipboardWrites).toEqual(['104213'])
})

test('a copy chip with the prefix "#" shows "#104213"', async () => {
  await render(<CopyChip value="104213" prefix="#" />)

  await expect.element(page.getByRole('button', { name: '#104213' })).toBeVisible()
})

test('clicking a copy chip copies the value without the prefix', async () => {
  const clipboardWrites = captureClipboardWrites()
  await render(<CopyChip value="104213" prefix="#" />)

  await userEvent.click(page.getByRole('button', { name: '#104213' }))

  await expect.poll(() => clipboardWrites).toEqual(['104213'])
})

test('a copy chip says "Copy" on hover', async () => {
  await render(<CopyChip value="104213" />)

  await userEvent.hover(page.getByRole('button', { name: '104213' }))

  await expect.element(page.getByText('Copy', { exact: true })).toBeVisible()
})

test('clicking a copy chip says "Copied"', async () => {
  captureClipboardWrites()
  await render(<CopyChip value="104213" />)

  await userEvent.click(page.getByRole('button', { name: '104213' }))

  await expect.element(page.getByText('Copied', { exact: true })).toBeVisible()
})

test('a copy chip says "Copy" again 1 second after a click', async () => {
  captureClipboardWrites()
  vi.useFakeTimers()
  onTestFinished(() => {
    vi.useRealTimers()
  })
  await render(<CopyChip value="104213" />)

  await userEvent.click(page.getByRole('button', { name: '104213' }))
  await moveClock(0)
  vi.advanceTimersByTime(1000)
  vi.useRealTimers()

  await expect.element(page.getByText('Copy', { exact: true })).toBeVisible()
})

test('a second click on a copy chip that says "Copied" restarts the one-second timer', async () => {
  captureClipboardWrites()
  vi.useFakeTimers()
  onTestFinished(() => {
    vi.useRealTimers()
  })
  await render(<CopyChip value="104213" />)
  const chip = page.getByRole('button', { name: '104213' })
  await userEvent.click(chip)
  await moveClock(600)

  await userEvent.click(chip)
  await moveClock(600)
  vi.useRealTimers()
  await userEvent.unhover(chip)

  await expect.element(page.getByText('Copied', { exact: true })).toBeVisible()
})

test('a second click on a copy chip that says "Copy failed" restarts the one-second timer', async () => {
  removeClipboard()
  vi.useFakeTimers()
  onTestFinished(() => {
    vi.useRealTimers()
  })
  await render(<CopyChip value="104213" />)
  const chip = page.getByRole('button', { name: '104213' })
  await userEvent.click(chip)
  await moveClock(600)

  await userEvent.click(chip)
  await moveClock(600)
  vi.useRealTimers()
  await userEvent.unhover(chip)

  await expect.element(page.getByText('Copy failed', { exact: true })).toBeVisible()
})

test('a copy chip says "Copy failed" when the browser has no clipboard', async () => {
  removeClipboard()
  await render(<CopyChip value="104213" />)

  await userEvent.click(page.getByRole('button', { name: '104213' }))

  await expect.element(page.getByText('Copy failed', { exact: true })).toBeVisible()
})

test('a copy chip says "Copy failed" when the browser blocks clipboard access', async () => {
  const refusingClipboard = {
    writeText: () =>
      Promise.reject(new DOMException('Write permission denied.', 'NotAllowedError')),
  }
  Object.defineProperty(navigator, 'clipboard', { value: refusingClipboard, configurable: true })
  onTestFinished(() => {
    Reflect.deleteProperty(navigator, 'clipboard')
  })

  await render(<CopyChip value="104213" />)
  await userEvent.click(page.getByRole('button', { name: '104213' }))

  await expect.element(page.getByText('Copy failed', { exact: true })).toBeVisible()
})

test('a copy chip shows the supplied success label after a copy', async () => {
  captureClipboardWrites()
  await render(
    <CopyChip value="104213" labels={{ copy: 'Kopieren', copied: 'Kopiert', failed: 'Fehler' }} />
  )

  await userEvent.click(page.getByRole('button', { name: '104213' }))

  await expect.element(page.getByText('Kopiert', { exact: true })).toBeVisible()
})

test('a click on a copy chip calls its onClick', async () => {
  captureClipboardWrites()
  const onClick = vi.fn()
  await render(<CopyChip value="104213" onClick={onClick} />)

  await userEvent.click(page.getByRole('button', { name: '104213' }))

  expect(onClick).toHaveBeenCalled()
})

test('a click on a copy chip does not reach a parent element', async () => {
  captureClipboardWrites()
  const onParentClick = vi.fn()
  await render(
    <div onClick={onParentClick}>
      <CopyChip value="104213" />
    </div>
  )

  await userEvent.click(page.getByRole('button', { name: '104213' }))
  await expect.element(page.getByText('Copied', { exact: true })).toBeVisible()

  expect(onParentClick).not.toHaveBeenCalled()
})

test('a copy chip exposes its slot and class for theming', async () => {
  await render(<CopyChip value="104213" />)
  const chip = page.getByRole('button', { name: '104213' })

  await expect.element(chip).toHaveAttribute('data-slot', 'copy-chip')
  await expect.element(chip).toHaveClass('cn-copy-chip cn-copy-chip-status-idle')
})
