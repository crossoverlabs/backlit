import { expect, test } from 'vitest'
import { render } from 'vitest-browser-react'
import { screen } from '@testing-library/react' // expect: no-restricted-imports
import { Button } from '../src/components/button/button.tsx'

test.only('renders', async () => { // expect: vitest/no-focused-tests
  const { container } = await render(<Button />) // expect: backlit/no-dom-queries
  const root = await render(<Button />)
  expect(container.querySelector('button')).toBeTruthy() // expect: backlit/no-dom-queries
  expect(root.baseElement).toBeTruthy() // expect: backlit/no-dom-queries
  expect(screen).toBeTruthy()
  await expect.element(root.getByRole('button')).toBeVisible()
})
