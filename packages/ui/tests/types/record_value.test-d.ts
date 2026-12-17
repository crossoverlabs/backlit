import { expectTypeOf, test } from 'vitest'
import type { BooleanField, Field, NumberField, TextField } from '@usebacklit/protocol'

import { RecordValue } from '../../src/main.ts'

test('preserves the field type and exposes the value as unknown', () => {
  const node = {} as NumberField
  const record = new RecordValue(node, { value: 3, max: 5 })

  expectTypeOf(record).toEqualTypeOf<RecordValue<NumberField>>()
  expectTypeOf(record.field).toEqualTypeOf<NumberField>()
  expectTypeOf(record.value).toEqualTypeOf<unknown>()
})

test('keeps the narrowed role of the field', () => {
  const node = {} as Extract<TextField, { role: 'input' }>

  expectTypeOf(new RecordValue(node, 'Paid').field).toEqualTypeOf<
    Extract<TextField, { role: 'input' }>
  >()
})

test('defaults its field type parameter to Field', () => {
  expectTypeOf<RecordValue['field']>().toEqualTypeOf<Field>()
  expectTypeOf<RecordValue['value']>().toEqualTypeOf<unknown>()
  expectTypeOf<RecordValue<BooleanField>['field']>().toEqualTypeOf<BooleanField>()
})

test('RecordValue requires a field node as its first argument', () => {
  // @ts-expect-error a field node has a kind, a name, a label and a role
  expectTypeOf(() => new RecordValue({ name: 'stock' }, 3)).toBeFunction()
})

test('rejects a type parameter that is not a field node', () => {
  // @ts-expect-error a record value holds a field node
  expectTypeOf<RecordValue<{ kind: 'rating' }>>().toBeObject()
})

test('makes field and value read-only', () => {
  const record = new RecordValue({} as BooleanField, true)

  expectTypeOf(() => {
    // @ts-expect-error field is read-only
    record.field = {} as BooleanField
  }).toBeFunction()
  expectTypeOf(() => {
    // @ts-expect-error value is read-only
    record.value = false
  }).toBeFunction()
})
