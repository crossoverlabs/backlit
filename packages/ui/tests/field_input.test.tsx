import { expect, test } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import type { Field } from '@usebacklit/protocol'

import { FieldInput, type FieldInputProps } from '../src/main.ts'
import { TestForm } from './helpers/form.tsx'
import { booleanField, providerWith, textField } from './helpers/fields.tsx'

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

test('a text field with the input variant edits its value in a one-line input', async () => {
  const { Provider } = providerWith()
  await render(
    <TestForm values={{ status: 'Ada' }}>
      <FieldInput field={textField({ role: 'input', variant: 'input' })} name="status" />
    </TestForm>,
    { wrapper: Provider }
  )

  const input = page.getByRole('textbox')
  await expect.element(input).toHaveAttribute('data-slot', 'input')
  await expect.element(input).toHaveValue('Ada')

  await userEvent.type(input, ' Lovelace')
  await expect.element(page.getByTestId('values')).toHaveTextContent('{"status":"Ada Lovelace"}')
})

test('a text field with the textarea variant edits its value in a text area', async () => {
  const { Provider } = providerWith()
  await render(
    <TestForm values={{ status: '' }}>
      <FieldInput field={textField({ role: 'input', variant: 'textarea' })} name="status" />
    </TestForm>,
    { wrapper: Provider }
  )

  const textarea = page.getByRole('textbox')
  await expect.element(textarea).toHaveAttribute('data-slot', 'textarea')

  await userEvent.type(textarea, 'Line one{Enter}Line two')
  await expect
    .element(page.getByTestId('values'))
    .toHaveTextContent('{"status":"Line one\\nLine two"}')
})

test('a text input starts empty when the form value is null', async () => {
  const { Provider } = providerWith()
  await render(
    <TestForm values={{ status: null }}>
      <FieldInput field={textField({ role: 'input', variant: 'input' })} name="status" />
    </TestForm>,
    { wrapper: Provider }
  )

  const input = page.getByRole('textbox')
  await expect.element(input).toHaveValue('')

  await userEvent.type(input, 'Pro')
  await expect.element(page.getByTestId('values')).toHaveTextContent('{"status":"Pro"}')
})

test('a disabled text field ignores typing', async () => {
  const { Provider } = providerWith()
  await render(
    <TestForm values={{ status: 'Locked' }}>
      <FieldInput field={textField({ role: 'input', variant: 'input' })} name="status" disabled />
    </TestForm>,
    { wrapper: Provider }
  )

  const input = page.getByRole('textbox')
  await expect.element(input).toBeDisabled()
  await userEvent.type(input, ' more', { skipClick: true })
  await expect.element(page.getByTestId('values')).toHaveTextContent('{"status":"Locked"}')
})
