import { expect, test } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import type { BooleanField, Field } from '@backlit/protocol'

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
  await render(<FieldValue field={booleanField()} value={value} />, { wrapper: Provider })
  await expect.element(page.getByRole('img', { name })).toBeVisible()
})

test('a boolean with the badge variant shows a badge', async () => {
  const { Provider } = providerWith()
  await render(<FieldValue field={booleanField({ summaryVariant: 'badge' })} value={true} />, {
    wrapper: Provider,
  })
  await expect.element(page.getByText('Yes')).toHaveAttribute('data-slot', 'badge')
})

test('the detail role reads the detail variant, not the summary variant', async () => {
  const { Provider } = providerWith()
  const field = booleanField({ summaryVariant: 'badge', detailVariant: 'check' })
  await render(<FieldValue field={field} value={true} role="detail" />, { wrapper: Provider })
  await expect.element(page.getByRole('img', { name: 'Yes' })).toBeVisible()
})

test('a boolean with no value shows nothing', async () => {
  const { Provider } = providerWith()
  await render(
    <span data-testid="cell">
      <FieldValue field={booleanField()} value={null} />
    </span>,
    { wrapper: Provider }
  )
  await expect.element(page.getByTestId('cell')).toBeEmptyDOMElement()
})

test('an app replaces one component and keeps the others', async () => {
  const { Provider } = providerWith({ booleanSummary: () => <span>custom summary</span> })
  await render(
    <>
      <FieldValue field={booleanField()} value={true} />
      <FieldValue field={booleanField()} value={true} role="detail" />
    </>,
    { wrapper: Provider }
  )
  await expect.element(page.getByText('custom summary')).toBeVisible()
  await expect.element(page.getByRole('img', { name: 'Yes' })).toBeVisible()
})

test('an app adds a variant and hands the other variants to the built-in component', async () => {
  const BuiltinBooleanSummary = builtinComponents.booleanSummary
  // oxlint-disable-next-line typescript/no-unnecessary-type-arguments -- `Field` is only `BooleanField` until more kinds come; the props name the kind on purpose.
  function BooleanSummary(props: FieldValueProps<BooleanField>) {
    if (props.field.summaryVariant === 'icon') {
      return <span>paid icon</span>
    }
    return <BuiltinBooleanSummary {...props} />
  }

  const { Provider } = providerWith({ booleanSummary: BooleanSummary })
  await render(
    <>
      <FieldValue field={booleanField({ summaryVariant: 'icon' })} value={true} />
      <FieldValue field={booleanField({ summaryVariant: 'badge' })} value={true} />
    </>,
    { wrapper: Provider }
  )
  await expect.element(page.getByText('paid icon')).toBeVisible()
  await expect.element(page.getByText('Yes')).toHaveAttribute('data-slot', 'badge')
})

test('a role with no component uses the summary component and reports a defect', async () => {
  const { Provider, defects } = providerWith()
  await render(<FieldValue field={booleanField()} value={true} role="print" />, {
    wrapper: Provider,
  })
  await expect.element(page.getByRole('img', { name: 'Yes' })).toBeVisible()
  expect(defects).toContainEqual({
    message: 'no component for role "print" and field kind "boolean"; using the summary component.',
  })
})

test('a kind with no component shows the value as text and reports a defect', async () => {
  const { Provider, defects } = providerWith()
  const field = { kind: 'rating', name: 'stars', label: 'Stars' } as unknown as Field
  await render(<FieldValue field={field} value={4} />, { wrapper: Provider })
  await expect.element(page.getByText('4')).toBeVisible()
  expect(defects).toContainEqual({
    message: 'no summary component for field kind "rating"; showing the value as plain text.',
  })
})

test('a field value outside a provider throws', async () => {
  await expect(render(<FieldValue field={booleanField()} value={true} />)).rejects.toThrow(
    E_MISSING_BACKLIT_PROVIDER
  )
})
