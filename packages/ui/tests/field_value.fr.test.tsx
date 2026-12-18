import { expect, test } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'

import { FieldValue } from '../src/main.ts'
import { createBacklitTestProvider } from './helpers/backlit_provider.tsx'

test('a file size shows 318,000 as "318 ko" in French', async () => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <FieldValue
      field={{
        kind: 'number',
        name: 'stock',
        label: 'Stock',
        role: 'summary',
        variant: 'plain',
        format: 'fileSize',
      }}
      value={318000}
    />,
    { wrapper: Provider }
  )

  await expect.element(page.getByText('318 ko', { exact: true })).toBeVisible()
})
