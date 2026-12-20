import type React from 'react'
import { expectTypeOf, test } from 'vitest'
import type { BooleanField, NumberField, TextField } from '@usebacklit/protocol'

import {
  builtinFields,
  type FieldInputProps,
  type FieldRegistry,
  type FieldRoleComponentMap,
  type FieldValueProps,
  type GetFieldComponentFor,
} from '../../src/main.ts'

test('infers component props from the field kind and role in the registry key', () => {
  expectTypeOf<NonNullable<FieldRegistry['booleanSummary']>>().toEqualTypeOf<
    React.ComponentType<FieldValueProps<Extract<BooleanField, { role: 'summary' }>>>
  >()
  expectTypeOf<NonNullable<FieldRegistry['textDetail']>>().toEqualTypeOf<
    React.ComponentType<FieldValueProps<Extract<TextField, { role: 'detail' }>>>
  >()
  expectTypeOf<NonNullable<FieldRegistry['numberInput']>>().toEqualTypeOf<
    React.ComponentType<FieldInputProps<Extract<NumberField, { role: 'input' }>>>
  >()
})

test('types the fallbacks for any field', () => {
  expectTypeOf<NonNullable<FieldRegistry['fallbackValue']>>().toEqualTypeOf<
    React.ComponentType<FieldValueProps>
  >()
  expectTypeOf<NonNullable<FieldRegistry['fallbackInput']>>().toEqualTypeOf<
    React.ComponentType<FieldInputProps>
  >()
})

test('makes each key optional', () => {
  const registry: FieldRegistry = {}
  expectTypeOf(registry).toEqualTypeOf<FieldRegistry>()
})

test('selects the component type for a field kind and role', () => {
  expectTypeOf<GetFieldComponentFor<'summary', 'boolean'>>().toEqualTypeOf<
    React.ComponentType<FieldValueProps<Extract<BooleanField, { role: 'summary' }>>>
  >()
  expectTypeOf<GetFieldComponentFor<'input', 'text'>>().toEqualTypeOf<
    React.ComponentType<FieldInputProps<Extract<TextField, { role: 'input' }>>>
  >()
  expectTypeOf<FieldRoleComponentMap<'detail'>>().toEqualTypeOf<{
    booleanDetail: GetFieldComponentFor<'detail', 'boolean'>
    textDetail: GetFieldComponentFor<'detail', 'text'>
    numberDetail: GetFieldComponentFor<'detail', 'number'>
  }>()
})

test('rejects a component with props for a different role', () => {
  function NumberSlider(_props: FieldInputProps<Extract<NumberField, { role: 'input' }>>) {
    return null
  }

  // @ts-expect-error an input component edits a value, and a detail component shows it
  const registry: FieldRegistry = { numberDetail: NumberSlider }
  expectTypeOf(registry).toEqualTypeOf<FieldRegistry>()
})

test('exposes all built-in field components', () => {
  expectTypeOf<keyof typeof builtinFields>().toEqualTypeOf<
    | 'booleanSummary'
    | 'booleanDetail'
    | 'booleanInput'
    | 'textSummary'
    | 'textDetail'
    | 'textInput'
    | 'numberSummary'
    | 'numberDetail'
    | 'numberInput'
    | 'fallbackValue'
    | 'fallbackInput'
  >()
  expectTypeOf(builtinFields).toExtend<FieldRegistry>()
})

test('infers built-in component props from the field kind and role in the key', () => {
  expectTypeOf(builtinFields.textSummary)
    .parameter(0)
    .toEqualTypeOf<FieldValueProps<Extract<TextField, { role: 'summary' }>>>()
  expectTypeOf(builtinFields.booleanInput)
    .parameter(0)
    .toEqualTypeOf<FieldInputProps<Extract<BooleanField, { role: 'input' }>>>()
})

test('accepts a component that handles one variant and delegates others to the built-in component', () => {
  function StatusSummary(props: FieldValueProps<Extract<TextField, { role: 'summary' }>>) {
    if (props.field.variant === 'badge') {
      return <strong>{String(props.value)}</strong>
    }
    return <builtinFields.textSummary {...props} />
  }

  const registry: FieldRegistry = { textSummary: StatusSummary }
  expectTypeOf(registry.textSummary).toEqualTypeOf<FieldRegistry['textSummary']>()
})
