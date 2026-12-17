import type React from 'react'
import { expectTypeOf, test } from 'vitest'
import type { BooleanField, NumberField, TextField } from '@usebacklit/protocol'

import {
  builtinComponents,
  type ComponentRegistry,
  type FieldInputProps,
  type FieldRoleComponentMap,
  type FieldValueProps,
  type GetFieldComponentFor,
} from '../../src/main.ts'

test('infers component props from the field kind and role in the registry key', () => {
  expectTypeOf<NonNullable<ComponentRegistry['booleanSummary']>>().toEqualTypeOf<
    React.ComponentType<FieldValueProps<Extract<BooleanField, { role: 'summary' }>>>
  >()
  expectTypeOf<NonNullable<ComponentRegistry['textDetail']>>().toEqualTypeOf<
    React.ComponentType<FieldValueProps<Extract<TextField, { role: 'detail' }>>>
  >()
  expectTypeOf<NonNullable<ComponentRegistry['numberInput']>>().toEqualTypeOf<
    React.ComponentType<FieldInputProps<Extract<NumberField, { role: 'input' }>>>
  >()
})

test('types the fallbacks for any field', () => {
  expectTypeOf<NonNullable<ComponentRegistry['fallbackValue']>>().toEqualTypeOf<
    React.ComponentType<FieldValueProps>
  >()
  expectTypeOf<NonNullable<ComponentRegistry['fallbackInput']>>().toEqualTypeOf<
    React.ComponentType<FieldInputProps>
  >()
})

test('makes each key optional', () => {
  const registry: ComponentRegistry = {}
  expectTypeOf(registry).toEqualTypeOf<ComponentRegistry>()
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
  const registry: ComponentRegistry = { numberDetail: NumberSlider }
  expectTypeOf(registry).toEqualTypeOf<ComponentRegistry>()
})

test('exposes all built-in components', () => {
  expectTypeOf<keyof typeof builtinComponents>().toEqualTypeOf<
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
  expectTypeOf(builtinComponents).toExtend<ComponentRegistry>()
})

test('infers built-in component props from the field kind and role in the key', () => {
  expectTypeOf(builtinComponents.textSummary)
    .parameter(0)
    .toEqualTypeOf<FieldValueProps<Extract<TextField, { role: 'summary' }>>>()
  expectTypeOf(builtinComponents.booleanInput)
    .parameter(0)
    .toEqualTypeOf<FieldInputProps<Extract<BooleanField, { role: 'input' }>>>()
})

test('accepts a component that handles one variant and delegates others to the built-in component', () => {
  function StatusSummary(props: FieldValueProps<Extract<TextField, { role: 'summary' }>>) {
    if (props.field.variant === 'badge') {
      return <strong>{String(props.value)}</strong>
    }
    return <builtinComponents.textSummary {...props} />
  }

  const registry: ComponentRegistry = { textSummary: StatusSummary }
  expectTypeOf(registry.textSummary).toEqualTypeOf<ComponentRegistry['textSummary']>()
})
