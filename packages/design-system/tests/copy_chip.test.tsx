import { useState } from 'react'
import { expect, onTestFinished, test, vi } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-react'

import { CopyChip } from '../src/main.ts'
import { fakeClipboard, removeClipboard } from './helpers/clipboard.ts'

test('a copy chip shows its value', async () => {
  await render(<CopyChip value="104213" />)

  await expect.element(page.getByRole('button', { name: '104213' })).toBeVisible()
})

test('a click on a copy chip puts its value on the clipboard', async () => {
  await render(
    <>
      <CopyChip value="104213" />
      <input aria-label="Target" />
    </>
  )

  await userEvent.click(page.getByRole('button', { name: '104213' }))
  await expect.element(page.getByText('Copied')).toBeVisible()
  await userEvent.click(page.getByLabelText('Target'))
  await userEvent.paste()

  await expect.element(page.getByLabelText('Target')).toHaveValue('104213')
})

test('a copy chip with the prefix "#" shows "#104213"', async () => {
  await render(<CopyChip value="104213" prefix="#" />)

  await expect.element(page.getByRole('button', { name: '#104213' })).toBeVisible()
})

test('a click on a copy chip with a prefix puts only its value on the clipboard', async () => {
  await render(
    <>
      <CopyChip value="104213" prefix="#" />
      <input aria-label="Target" />
    </>
  )

  await userEvent.click(page.getByRole('button', { name: '#104213' }))
  await expect.element(page.getByText('Copied')).toBeVisible()
  await userEvent.click(page.getByLabelText('Target'))
  await userEvent.paste()

  await expect.element(page.getByLabelText('Target')).toHaveValue('104213')
})

test('a copy chip says "Copy" on hover', async () => {
  await render(<CopyChip value="104213" />)

  await userEvent.hover(page.getByRole('button', { name: '104213' }))

  await expect.element(page.getByText('Copy', { exact: true })).toBeVisible()
})

test('a copy chip says "Copied" after a click, and "Copy" again after 1 second', async () => {
  vi.useFakeTimers()
  onTestFinished(() => {
    vi.useRealTimers()
  })
  await render(<CopyChip value="104213" />)

  await userEvent.click(page.getByRole('button', { name: '104213' }))
  await expect.element(page.getByText('Copied', { exact: true })).toBeVisible()

  vi.advanceTimersByTime(1000)

  await expect.element(page.getByText('Copy', { exact: true })).toBeVisible()
})

test('a second click on a copy chip that says "Copied" starts the 1 second again', async () => {
  const clipboard = fakeClipboard()
  vi.useFakeTimers()
  onTestFinished(() => {
    vi.useRealTimers()
  })
  await render(<CopyChip value="104213" />)
  const chip = page.getByRole('button', { name: '104213' })
  await userEvent.click(chip)
  await expect.element(page.getByText('Copied', { exact: true })).toBeVisible()
  vi.advanceTimersByTime(600)

  await userEvent.click(chip)
  await expect.poll(() => clipboard).toEqual(['104213', '104213'])
  vi.advanceTimersByTime(600)
  await userEvent.unhover(chip)

  await expect.element(page.getByText('Copied', { exact: true })).toBeVisible()
})

test('a second click on a copy chip that says "Copy failed" starts the 1 second again', async () => {
  removeClipboard()
  vi.useFakeTimers()
  onTestFinished(() => {
    vi.useRealTimers()
  })
  await render(<CopyChip value="104213" />)
  const chip = page.getByRole('button', { name: '104213' })
  await userEvent.click(chip)
  await expect.element(page.getByText('Copy failed', { exact: true })).toBeVisible()
  vi.advanceTimersByTime(600)

  await userEvent.click(chip)
  vi.advanceTimersByTime(600)
  await userEvent.unhover(chip)

  await expect.element(page.getByText('Copy failed', { exact: true })).toBeVisible()
})

test('a copy chip says "Copy failed" when the browser has no clipboard', async () => {
  removeClipboard()
  await render(<CopyChip value="104213" />)

  await userEvent.click(page.getByRole('button', { name: '104213' }))

  await expect.element(page.getByText('Copy failed', { exact: true })).toBeVisible()
})

test('a copy chip says "Copy failed" when the browser refuses the clipboard', async () => {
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

  await expect.element(page.getByText('Copy failed')).toBeVisible()
})

test('a copy chip takes the labels of the caller', async () => {
  await render(
    <CopyChip value="104213" labels={{ copy: 'Kopieren', copied: 'Kopiert', failed: 'Fehler' }} />
  )

  await userEvent.click(page.getByRole('button', { name: '104213' }))

  await expect.element(page.getByText('Kopiert')).toBeVisible()
})

test('a click on a copy chip calls its onClick', async () => {
  const onClick = vi.fn()
  await render(<CopyChip value="104213" onClick={onClick} />)

  await userEvent.click(page.getByRole('button', { name: '104213' }))

  expect(onClick).toHaveBeenCalled()
})

test('a click on a copy chip does not reach a parent element', async () => {
  function Row() {
    const [opened, setOpened] = useState(0)
    return (
      <div onClick={() => setOpened(opened + 1)}>
        <CopyChip value="104213" />
        <output data-testid="opened">{opened}</output>
      </div>
    )
  }
  await render(<Row />)

  await userEvent.click(page.getByRole('button', { name: '104213' }))
  await expect.element(page.getByText('Copied')).toBeVisible()

  await expect.element(page.getByTestId('opened')).toHaveTextContent('0')
})

test('a copy chip gives a theme its slot and its class', async () => {
  await render(<CopyChip value="104213" />)
  const chip = page.getByRole('button', { name: '104213' })

  await expect.element(chip).toHaveAttribute('data-slot', 'copy-chip')
  await expect.element(chip).toHaveClass('cn-copy-chip cn-copy-chip-status-idle')
})
