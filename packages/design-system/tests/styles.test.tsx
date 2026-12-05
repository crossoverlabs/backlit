import { expect, test } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'

test('a utility reads the token of the default theme', async () => {
  await render(<div data-testid="surface" className="bg-background text-foreground" />)
  await expect.element(page.getByTestId('surface')).toHaveStyle({
    backgroundColor: 'rgb(255, 255, 255)',
    color: 'rgb(48, 48, 48)',
  })
})

test('a utility inside a dark element reads the token of the dark mode', async () => {
  await render(
    <div className="dark">
      <div data-testid="surface" className="bg-background text-foreground" />
    </div>
  )
  await expect.element(page.getByTestId('surface')).toHaveStyle({
    backgroundColor: 'rgb(26, 26, 26)',
    color: 'rgb(241, 241, 241)',
  })
})
