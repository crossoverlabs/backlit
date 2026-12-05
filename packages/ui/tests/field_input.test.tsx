import { expect, test } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import type { Field } from '@usebacklit/protocol'

import { FieldInput, type FieldInputProps } from '../src/main.ts'
import { TestForm } from './helpers/form.tsx'
import { booleanField, providerWith } from './helpers/fields.tsx'

test('a boolean edits its value with a checkbox by default', async () => {
  const { Provider } = providerWith()
  await render(
    <TestForm values={{ isPaid: true }}>
      <FieldInput field={booleanField({ role: 'input', variant: 'checkbox' })} name="isPaid" />
    </TestForm>,
    { wrapper: Provider }
  )

  const checkbox = page.getByRole('checkbox')
  await expect.element(checkbox).toBeChecked()

  await checkbox.click()
  await expect.element(checkbox).not.toBeChecked()
  await expect.element(page.getByTestId('values')).toHaveTextContent('{"isPaid":false}')
})

test('a boolean with the toggle variant edits its value with a switch', async () => {
  const { Provider } = providerWith()
  await render(
    <TestForm values={{ isPaid: false }}>
      <FieldInput field={booleanField({ role: 'input', variant: 'toggle' })} name="isPaid" />
    </TestForm>,
    { wrapper: Provider }
  )

  const toggle = page.getByRole('switch')
  await toggle.click()
  await expect.element(toggle).toBeChecked()
  await expect.element(page.getByTestId('values')).toHaveTextContent('{"isPaid":true}')
})

test('a disabled boolean ignores a click', async () => {
  const { Provider } = providerWith()
  await render(
    <TestForm values={{ isPaid: false }}>
      <FieldInput
        field={booleanField({ role: 'input', variant: 'checkbox' })}
        name="isPaid"
        disabled
      />
    </TestForm>,
    { wrapper: Provider }
  )

  const checkbox = page.getByRole('checkbox')
  await expect.element(checkbox).toBeDisabled()
  await checkbox.click({ force: true })
  await expect.element(checkbox).not.toBeChecked()
})

test('an app replaces the input component of a kind', async () => {
  function YesNoInput({ name }: FieldInputProps) {
    return <span>{`yes or no for ${name}`}</span>
  }
  const { Provider } = providerWith({ booleanInput: YesNoInput })
  await render(
    <TestForm values={{ isPaid: false }}>
      <FieldInput field={booleanField({ role: 'input', variant: 'checkbox' })} name="isPaid" />
    </TestForm>,
    { wrapper: Provider }
  )

  await expect.element(page.getByText('yes or no for isPaid')).toBeVisible()
})

test('a kind with no input component shows the value as text and reports a defect', async () => {
  const { Provider, defects } = providerWith()
  const field = {
    kind: 'rating',
    name: 'score',
    label: 'Score',
    role: 'input',
  } as unknown as Extract<Field, { role: 'input' }>
  await render(
    <span data-testid="cell">
      <TestForm values={{ score: 3 }}>
        <FieldInput field={field} name="score" />
      </TestForm>
    </span>,
    { wrapper: Provider }
  )

  await expect.element(page.getByTestId('cell')).toHaveTextContent('3{"score":3}')
  expect(defects).toEqual([
    { message: 'no input component for field kind "rating"; showing the value as plain text.' },
  ])
})
