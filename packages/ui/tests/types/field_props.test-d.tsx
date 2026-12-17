import type React from 'react'
import { expectTypeOf, test } from 'vitest'
import type { BooleanField, Field, NumberField, TextField } from '@usebacklit/protocol'

import {
  FieldInput,
  FieldValue,
  type FieldInputProps,
  type FieldValueProps,
} from '../../src/main.ts'

test('FieldValueProps includes a field and a value of type unknown', () => {
  expectTypeOf<FieldValueProps<BooleanField>>().toEqualTypeOf<{
    field: BooleanField
    value: unknown
  }>()
  expectTypeOf<FieldValueProps>().toEqualTypeOf<{ field: Field; value: unknown }>()
})

test('FieldInputProps includes a field, a form path and an optional disabled flag', () => {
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

test('rejects props for a type that is not a field node', () => {
  // @ts-expect-error the props hold a field node
  expectTypeOf<FieldValueProps<{ kind: 'rating' }>>().toBeObject()
  // @ts-expect-error the props hold a field node
  expectTypeOf<FieldInputProps<{ kind: 'rating' }>>().toBeObject()
})

test('FieldValue accepts summary and detail fields', () => {
  const summary = {} as Extract<TextField, { role: 'summary' }>
  const detail = {} as Extract<NumberField, { role: 'detail' }>

  expectTypeOf(<FieldValue field={summary} value="Paid" />).toEqualTypeOf<React.JSX.Element>()
  expectTypeOf(
    <FieldValue field={detail} value={{ value: 3, max: 5 }} />
  ).toEqualTypeOf<React.JSX.Element>()
})

test('rejects an input field in FieldValue', () => {
  const input = {} as Extract<BooleanField, { role: 'input' }>

  // @ts-expect-error a node in the input role edits a value, so FieldInput renders it
  expectTypeOf(<FieldValue field={input} value />).toEqualTypeOf<React.JSX.Element>()
})

test('FieldInput accepts an input field with or without disabled', () => {
  const input = {} as Extract<NumberField, { role: 'input' }>

  expectTypeOf(<FieldInput field={input} name="stock" />).toEqualTypeOf<React.JSX.Element>()
  expectTypeOf(
    <FieldInput field={input} name="stock" disabled />
  ).toEqualTypeOf<React.JSX.Element>()
})

test('FieldInput rejects a field in the summary role', () => {
  const summary = {} as Extract<BooleanField, { role: 'summary' }>

  // @ts-expect-error a node in the summary role shows a value, so FieldValue renders it
  expectTypeOf(<FieldInput field={summary} name="isPaid" />).toEqualTypeOf<React.JSX.Element>()
})

test('requires a path in FieldInput', () => {
  const input = {} as Extract<BooleanField, { role: 'input' }>

  // @ts-expect-error the input registers its value with the form under its path
  expectTypeOf(<FieldInput field={input} />).toEqualTypeOf<React.JSX.Element>()
})
