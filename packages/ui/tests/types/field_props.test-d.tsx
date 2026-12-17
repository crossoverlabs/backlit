import type React from 'react'
import { expectTypeOf, test } from 'vitest'
import type { BooleanField, Field, NumberField, TextField } from '@usebacklit/protocol'

import {
  FieldInput,
  FieldValue,
  type FieldInputProps,
  type FieldValueProps,
} from '../../src/main.ts'

test('gives a field value its field and the value of the record', () => {
  expectTypeOf<FieldValueProps<BooleanField>>().toEqualTypeOf<{
    field: BooleanField
    value: unknown
  }>()
  expectTypeOf<FieldValueProps>().toEqualTypeOf<{ field: Field; value: unknown }>()
})

test('gives a field input its field, the path of its value and its disabled state', () => {
  expectTypeOf<FieldInputProps<NumberField>>().toEqualTypeOf<{
    field: NumberField
    name: string
    disabled?: boolean
  }>()
  expectTypeOf<FieldInputProps>().toEqualTypeOf<{
    field: Field
    name: string
    disabled?: boolean
  }>()
})

test('refuses props for a type that is not a field node', () => {
  // @ts-expect-error the props hold a field node
  expectTypeOf<FieldValueProps<{ kind: 'rating' }>>().toBeObject()
  // @ts-expect-error the props hold a field node
  expectTypeOf<FieldInputProps<{ kind: 'rating' }>>().toBeObject()
})

test('shows the value of a node in a role that shows a value', () => {
  const summary = {} as Extract<TextField, { role: 'summary' }>
  const detail = {} as Extract<NumberField, { role: 'detail' }>

  expectTypeOf(<FieldValue field={summary} value="Paid" />).toEqualTypeOf<React.JSX.Element>()
  expectTypeOf(
    <FieldValue field={detail} value={{ value: 3, max: 5 }} />
  ).toEqualTypeOf<React.JSX.Element>()
})

test('refuses a node in the input role in FieldValue', () => {
  const input = {} as Extract<BooleanField, { role: 'input' }>

  // @ts-expect-error a node in the input role edits a value, so FieldInput renders it
  expectTypeOf(<FieldValue field={input} value />).toEqualTypeOf<React.JSX.Element>()
})

test('edits the value of a node in the input role', () => {
  const input = {} as Extract<NumberField, { role: 'input' }>

  expectTypeOf(<FieldInput field={input} name="stock" />).toEqualTypeOf<React.JSX.Element>()
  expectTypeOf(
    <FieldInput field={input} name="stock" disabled />
  ).toEqualTypeOf<React.JSX.Element>()
})

test('refuses a node in another role in FieldInput', () => {
  const summary = {} as Extract<BooleanField, { role: 'summary' }>

  // @ts-expect-error a node in the summary role shows a value, so FieldValue renders it
  expectTypeOf(<FieldInput field={summary} name="isPaid" />).toEqualTypeOf<React.JSX.Element>()
})

test('refuses no path in FieldInput', () => {
  const input = {} as Extract<BooleanField, { role: 'input' }>

  // @ts-expect-error the input registers its value with the form under its path
  expectTypeOf(<FieldInput field={input} />).toEqualTypeOf<React.JSX.Element>()
})
