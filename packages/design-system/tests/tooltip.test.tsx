import { expect, onTestFinished, test, vi } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-react'

import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '../src/main.ts'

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

test('a tooltip gives a theme its slot and its class', async () => {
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
 * `expect.element` moves a fake clock forward each time it retries, so a
 * tooltip that waits longer than the test says would still open. Each test of
 * the delay moves the clock itself, then goes back to real timers before it
 * waits for the tooltip. A timer that is still on the fake clock then never
 * runs, and the tooltip opens only when its delay is the one that the test
 * gives.
 */
test('a tooltip under a provider with no delay opens on hover before the clock moves', async () => {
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

test('a tooltip under a provider with delay={500} is absent after the hover', async () => {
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

  await expect.element(page.getByText('Save the record')).not.toBeInTheDocument()
})

test('a tooltip under a provider with delay={500} opens 500 ms after the hover', async () => {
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
