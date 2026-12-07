import { expect, test } from 'vitest'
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
