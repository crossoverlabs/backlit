import { expect, onTestFinished, test, vi } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-react'

import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '../src/main.ts'
import { moveClock } from './helpers/clock.ts'

test('a tooltip opens when the pointer rests on its trigger', async () => {
  await render(
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger>Save</TooltipTrigger>
        <TooltipContent>Save the record</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )

  await userEvent.hover(page.getByRole('button', { name: 'Save' }))

  await expect.element(page.getByText('Save the record')).toBeVisible()
})

test('a tooltip exposes its slot and class for theming', async () => {
  await render(
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger>Save</TooltipTrigger>
        <TooltipContent>Save the record</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )

  await userEvent.hover(page.getByRole('button', { name: 'Save' }))

  const content = page.getByText('Save the record')
  await expect.element(content).toHaveAttribute('data-slot', 'tooltip-content')
  await expect.element(content).toHaveClass('cn-tooltip-content')
})

/*
 * Switch back to real timers before waiting for the tooltip to appear.
 * Otherwise retries can advance the fake clock past the configured delay.
 */
test('a tooltip opens immediately on hover when the provider sets no delay', async () => {
  vi.useFakeTimers()
  onTestFinished(() => {
    vi.useRealTimers()
  })
  await render(
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger>Save</TooltipTrigger>
        <TooltipContent>Save the record</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )

  await userEvent.hover(page.getByRole('button', { name: 'Save' }))
  vi.useRealTimers()

  await expect.element(page.getByText('Save the record')).toBeVisible()
})

test('a tooltip with a 500 ms delay stays hidden immediately after hover', async () => {
  vi.useFakeTimers()
  onTestFinished(() => {
    vi.useRealTimers()
  })
  await render(
    <TooltipProvider delay={500}>
      <Tooltip>
        <TooltipTrigger>Save</TooltipTrigger>
        <TooltipContent>Save the record</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )

  await userEvent.hover(page.getByRole('button', { name: 'Save' }))
  await moveClock(0)
  vi.useRealTimers()

  await expect.element(page.getByText('Save the record')).not.toBeInTheDocument()
})

test('a tooltip with a 500 ms delay is visible by 500 ms after hover', async () => {
  vi.useFakeTimers()
  onTestFinished(() => {
    vi.useRealTimers()
  })
  await render(
    <TooltipProvider delay={500}>
      <Tooltip>
        <TooltipTrigger>Save</TooltipTrigger>
        <TooltipContent>Save the record</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
  await userEvent.hover(page.getByRole('button', { name: 'Save' }))

  vi.advanceTimersByTime(500)
  vi.useRealTimers()

  await expect.element(page.getByText('Save the record')).toBeVisible()
})
