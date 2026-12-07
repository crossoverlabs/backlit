import { expect, test } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import type { BooleanField, Field } from '@usebacklit/protocol'

import {
  builtinComponents,
  E_MISSING_BACKLIT_PROVIDER,
  FieldValue,
  type FieldValueProps,
} from '../src/main.ts'
import { booleanField, providerWith } from './helpers/fields.tsx'
import type {} from './helpers/icon_variant.ts'
import type {} from './helpers/print_role.ts'

test.each([
  { value: true, name: 'Yes' },
  { value: false, name: 'No' },
])('a boolean shows $value as a check mark by default', async ({ value, name }) => {
  const { Provider } = providerWith()
  await render(
    <FieldValue field={booleanField({ role: 'summary', variant: 'check' })} value={value} />,
    { wrapper: Provider }
  )
  await expect.element(page.getByRole('img', { name })).toBeVisible()
})

test('a boolean with the badge variant shows a badge', async () => {
  const { Provider } = providerWith()
  await render(
    <FieldValue field={booleanField({ role: 'summary', variant: 'badge' })} value={true} />,
    { wrapper: Provider }
  )
  await expect.element(page.getByText('Yes')).toHaveAttribute('data-slot', 'badge')
})

test('a true boolean with the badge variant shows a badge in the success tone', async () => {
  const { Provider } = providerWith()
  await render(
    <FieldValue field={booleanField({ role: 'summary', variant: 'badge' })} value={true} />,
    { wrapper: Provider }
  )
  await expect.element(page.getByText('Yes')).toHaveAttribute('data-tone', 'success')
})

test('a false boolean with the badge variant shows a badge in the neutral tone', async () => {
  const { Provider } = providerWith()
  await render(
    <FieldValue field={booleanField({ role: 'summary', variant: 'badge' })} value={false} />,
    { wrapper: Provider }
  )
  await expect.element(page.getByText('No')).toHaveAttribute('data-tone', 'neutral')
})

test('a field in the detail role uses the detail component', async () => {
  const { Provider } = providerWith({ booleanDetail: () => <span>detail component</span> })
  await render(
    <FieldValue field={booleanField({ role: 'detail', variant: 'check' })} value={true} />,
    { wrapper: Provider }
  )
  await expect.element(page.getByText('detail component')).toBeVisible()
})

test('a boolean with no value shows nothing', async () => {
  const { Provider } = providerWith()
  await render(
    <span data-testid="cell">
      <FieldValue field={booleanField({ role: 'summary', variant: 'check' })} value={null} />
    </span>,
    { wrapper: Provider }
  )
  await expect.element(page.getByTestId('cell')).toBeEmptyDOMElement()
})

test('an app replaces one component and keeps the others', async () => {
  const { Provider } = providerWith({ booleanSummary: () => <span>custom summary</span> })
  await render(
    <>
      <FieldValue field={booleanField({ role: 'summary', variant: 'check' })} value={true} />
      <FieldValue field={booleanField({ role: 'detail', variant: 'check' })} value={true} />
    </>,
    { wrapper: Provider }
  )
  await expect.element(page.getByText('custom summary')).toBeVisible()
  await expect.element(page.getByRole('img', { name: 'Yes' })).toBeVisible()
})

test('an app adds a variant and hands the other variants to the built-in component', async () => {
  const BuiltinBooleanSummary = builtinComponents.booleanSummary
  function BooleanSummary(props: FieldValueProps<Extract<BooleanField, { role: 'summary' }>>) {
    if (props.field.variant === 'icon') {
      return <span>paid icon</span>
    }
    return <BuiltinBooleanSummary {...props} />
  }

  const { Provider } = providerWith({ booleanSummary: BooleanSummary })
  await render(
    <>
      <FieldValue field={booleanField({ role: 'summary', variant: 'icon' })} value={true} />
      <FieldValue field={booleanField({ role: 'summary', variant: 'badge' })} value={true} />
    </>,
    { wrapper: Provider }
  )
  await expect.element(page.getByText('paid icon')).toBeVisible()
  await expect.element(page.getByText('Yes')).toHaveAttribute('data-slot', 'badge')
})

test('a role with no component shows the value as text and reports a defect', async () => {
  const { Provider, defects } = providerWith()
  await render(<FieldValue field={booleanField({ role: 'print' })} value={true} />, {
    wrapper: Provider,
  })
  await expect.element(page.getByText('true')).toBeVisible()
  expect(defects).toContainEqual({
    message:
      'no component for role "print" and field kind "boolean"; showing the value as plain text.',
  })
})

test('a kind with no component shows the value as text and reports a defect', async () => {
  const { Provider, defects } = providerWith()
  const field = {
    kind: 'rating',
    name: 'stars',
    label: 'Stars',
    role: 'summary',
  } as unknown as Exclude<Field, { role: 'input' }>
  await render(<FieldValue field={field} value={4} />, { wrapper: Provider })
  await expect.element(page.getByText('4')).toBeVisible()
  expect(defects).toContainEqual({
    message:
      'no component for role "summary" and field kind "rating"; showing the value as plain text.',
  })
})

test('a field value outside a provider throws', async () => {
  await expect(
    render(<FieldValue field={booleanField({ role: 'summary', variant: 'check' })} value={true} />)
  ).rejects.toThrow(E_MISSING_BACKLIT_PROVIDER)
})
