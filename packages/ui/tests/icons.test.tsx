import { expect, test } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'

import { FieldValue, Icon } from '../src/main.ts'
import type {} from './helpers/app_icons.ts'
import { createBacklitTestProvider } from './helpers/backlit_provider.tsx'

test('an app replaces an icon through the provider', async () => {
  const { Provider } = createBacklitTestProvider({
    icons: {
      check: (props) => <svg data-testid="app-check" {...props} />,
    },
  })
  await render(
    <FieldValue
      field={{ kind: 'boolean', name: 'isPaid', label: 'Paid', role: 'summary', variant: 'check' }}
      value={true}
    />,
    { wrapper: Provider }
  )
  await expect.element(page.getByTestId('app-check')).toBeInTheDocument()
})

test('an app that adds an icon keeps the default icons', async () => {
  const { Provider } = createBacklitTestProvider({
    icons: {
      close: (props) => <svg data-testid="app-close" {...props} />,
    },
  })
  await render(
    <FieldValue
      field={{ kind: 'boolean', name: 'isPaid', label: 'Paid', role: 'summary', variant: 'check' }}
      value={true}
    />,
    { wrapper: Provider }
  )
  await expect.element(page.getByRole('img', { name: 'Yes' })).not.toBeEmptyDOMElement()
})

test('an app component renders a custom icon by name', async () => {
  const { Provider } = createBacklitTestProvider({
    icons: {
      logo: (props) => <svg data-testid="app-logo" {...props} />,
    },
  })
  function Brand() {
    return (
      <span>
        <Icon name="logo" aria-hidden /> Acme
      </span>
    )
  }

  await render(<Brand />, { wrapper: Provider })

  await expect.element(page.getByTestId('app-logo')).toBeInTheDocument()
})
