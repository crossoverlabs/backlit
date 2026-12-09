import { expectTypeOf, test } from 'vitest'
import type { BooleanField, Field, NumberField, TextField } from '@usebacklit/protocol'

import { resolveField, type ResolvedField } from '../../src/main.ts'

test('returns the node type that it is given, and an unknown value', () => {
  const node = {} as NumberField

  expectTypeOf(resolveField(node, { value: 3, max: 5 })).toEqualTypeOf<ResolvedField<NumberField>>()
  expectTypeOf(resolveField(node, 3).field).toEqualTypeOf<NumberField>()
  expectTypeOf(resolveField(node, 3).value).toEqualTypeOf<unknown>()
})

test('keeps the role of the node', () => {
  const node = {} as Extract<TextField, { role: 'input' }>

  expectTypeOf(resolveField(node, 'Paid').field).toEqualTypeOf<
    Extract<TextField, { role: 'input' }>
  >()
})

test('refuses a value that is not a field node', () => {
  // @ts-expect-error a field node has a kind, a name, a label and a role
  expectTypeOf(() => resolveField({ name: 'stock' }, 3)).toBeFunction()
})

test('gives a field and a plain value', () => {
  expectTypeOf<ResolvedField>().toEqualTypeOf<{ field: Field; value: unknown }>()
  expectTypeOf<ResolvedField<BooleanField>>().toEqualTypeOf<{
    field: BooleanField
    value: unknown
  }>()
})

test('refuses a type that is not a field node', () => {
  // @ts-expect-error a resolved field holds a field node
  expectTypeOf<ResolvedField<{ kind: 'rating' }>>().toBeObject()
})
