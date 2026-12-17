import { expect, test } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'

import { FieldValue } from '../src/main.ts'
import { numberField, createFieldTestProvider } from './helpers/fields.tsx'

test('a file size shows 318,000 as "318 ko" in French', async () => {
  const { Provider } = createFieldTestProvider()
  await render(
    <span data-testid="cell">
      <FieldValue
        field={numberField({ role: 'summary', variant: 'plain', format: 'fileSize' })}
        value={318000}
      />
    </span>,
    { wrapper: Provider }
  )

  await expect.element(page.getByTestId('cell')).toHaveTextContent('318 ko')
})
