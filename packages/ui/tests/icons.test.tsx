import { expect, test } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'

import { FieldValue, Icon } from '../src/main.ts'
import './helpers/app_icons.ts'
import { booleanField, providerWith } from './helpers/fields.tsx'

test('an app replaces an icon through the provider', async () => {
  const { Provider } = providerWith(undefined, {
    check: (props) => <svg data-testid="app-check" {...props} />,
  })
  await render(
    <FieldValue field={booleanField({ role: 'summary', variant: 'check' })} value={true} />,
    { wrapper: Provider }
  )
  await expect.element(page.getByTestId('app-check')).toBeInTheDocument()
})

test('an app that adds an icon keeps the default icons', async () => {
  const { Provider } = providerWith(undefined, {
    close: (props) => <svg data-testid="app-close" {...props} />,
  })
  await render(
    <FieldValue field={booleanField({ role: 'summary', variant: 'check' })} value={true} />,
    { wrapper: Provider }
  )
  await expect.element(page.getByRole('img', { name: 'Yes' })).not.toBeEmptyDOMElement()
})

test('a component of the app draws an icon of the app by its name', async () => {
  const { Provider } = providerWith(undefined, {
    logo: (props) => <svg data-testid="app-logo" {...props} />,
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
