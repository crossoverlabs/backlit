import { expectTypeOf, test } from 'vitest'
import type {
  Field,
  FieldRole,
  GetFieldRoleAndVariantFor,
  GetFieldVariantsFor,
  NumberField,
  NumberFormat,
  NumberRecordValue,
  TextField,
  Tone,
} from '@usebacklit/protocol'
import {
  builtinRemappers,
  fields,
  FieldRemappers,
  type FieldBuilderContract,
  type FieldRemapperEntry,
  type FieldRemapperMap,
  type GetFieldRoleOptionsFor,
  type NumberVariantOptions,
} from '@usebacklit/sdk'
import { NODE_FOR } from '@usebacklit/sdk/symbols'

import type { RatingField } from '../src/protocol.ts'
import type { RatingFieldBuilder } from '../src/sdk.ts'

test('adds the merged kind, role, variant and tone to the protocol', () => {
  expectTypeOf<Field['kind']>().toEqualTypeOf<'boolean' | 'text' | 'number' | 'rating'>()
  expectTypeOf<Extract<Field, { kind: 'rating' }>>().toEqualTypeOf<RatingField>()
  expectTypeOf<FieldRole>().toEqualTypeOf<'summary' | 'detail' | 'input' | 'print'>()
  expectTypeOf<GetFieldVariantsFor<'summary', 'boolean'>>().toEqualTypeOf<
    'check' | 'badge' | 'dot'
  >()
  expectTypeOf<Tone>().toEqualTypeOf<
    'neutral' | 'info' | 'success' | 'warning' | 'danger' | 'brand'
  >()
})

test('gives a node of the merged kind the role and the variant of each role', () => {
  expectTypeOf<GetFieldRoleAndVariantFor<'rating'>>().toEqualTypeOf<
    | { role: 'summary'; variant: 'stars' | 'number' }
    | { role: 'detail'; variant: 'stars' | 'number' }
    | { role: 'input' }
  >()
  expectTypeOf<GetFieldRoleAndVariantFor<'boolean'>>().toEqualTypeOf<
    | { role: 'summary'; variant: 'check' | 'badge' | 'dot' }
    | { role: 'detail'; variant: 'check' | 'badge' }
    | { role: 'input'; variant: 'checkbox' | 'toggle' }
    | { role: 'print'; variant: 'yes_no' | 'check' }
  >()
  expectTypeOf<Extract<TextField, { role: 'print' }>>().not.toHaveProperty('variant')
})

test('gives the variant options of the merged role and variant', () => {
  expectTypeOf<GetFieldRoleOptionsFor<'boolean'>>().toEqualTypeOf<{
    summaryVariant?: 'check' | 'badge' | 'dot'
    detailVariant?: 'check' | 'badge'
    inputVariant?: 'checkbox' | 'toggle'
    printVariant?: 'yes_no' | 'check'
  }>()
  expectTypeOf<GetFieldRoleOptionsFor<'rating'>>().toEqualTypeOf<{
    summaryVariant?: 'stars' | 'number'
    detailVariant?: 'stars' | 'number'
  }>()

  fields.boolean('isPaid', { summaryVariant: 'dot', printVariant: 'yes_no' })
  // @ts-expect-error 'dot' is a Summary role variant, not a Detail role variant
  fields.boolean('isPaid', { detailVariant: 'dot' })
  // @ts-expect-error a text field has no variants in the print role
  fields.text('status', { printVariant: 'plain' })
})

test('accepts the merged tone, and refuses a tone that is not merged', () => {
  fields.text('plan', { tone: 'brand' })
  fields.text('plan').configure(() => ({ tone: 'brand' }))

  // @ts-expect-error 'sky' is not a registered tone
  fields.text('plan', { tone: 'sky' })
  // @ts-expect-error 'sky' is not a registered tone
  fields.text('plan').configure(() => ({ tone: 'sky' }))
})

test('builds a field of the merged kind through the factory', () => {
  const field = fields.rating('stars', { max: 5, summaryVariant: 'number' })

  expectTypeOf(field).toEqualTypeOf<RatingFieldBuilder<'stars'>>()
  expectTypeOf(field).toExtend<FieldBuilderContract<string, unknown, never>>()
  expectTypeOf(field[NODE_FOR]).returns.toEqualTypeOf<RatingField>()
  // @ts-expect-error a rating has no variants in the input role
  fields.rating('stars', { inputVariant: 'slider' })
})

test('asks for the merged role, with a fallback role', () => {
  expectTypeOf(fields.boolean('isPaid')[NODE_FOR]).toBeCallableWith({
    role: 'print',
    fallbackRole: 'summary',
  })
})

test('requires an entry for the merged kind in each role map that supports it', () => {
  expectTypeOf<keyof FieldRemapperMap<'summary'>>().toEqualTypeOf<
    'boolean' | 'text' | 'number' | 'rating'
  >()
  expectTypeOf<keyof FieldRemapperMap<'print'>>().toEqualTypeOf<'boolean' | 'text' | 'number'>()

  const registry = new FieldRemappers()
  // @ts-expect-error the built-in map has no entry for the rating kind of the app
  registry.registerRole('summary', builtinRemappers.summary)
})

test('gives no default variant to a kind with no variants in the role', () => {
  expectTypeOf<FieldRemapperEntry<'input', 'rating'>['defaultVariant']>().toEqualTypeOf<undefined>()
  expectTypeOf<FieldRemapperEntry<'print', 'text'>['defaultVariant']>().toEqualTypeOf<undefined>()

  const registry = new FieldRemappers()
  registry.registerRemappers('input', {
    rating: {
      remap: (value) => value,
      // @ts-expect-error a rating has no variants in the input role
      defaultVariant: 'stars',
    },
  })
})

test('reuses a built-in remapper in the merged role', () => {
  const registry = new FieldRemappers()

  registry.registerRole('print', {
    boolean: { remap: builtinRemappers.detail.boolean.remap, defaultVariant: 'check' },
    text: { remap: builtinRemappers.summary.text.remap },
    number: { remap: builtinRemappers.detail.number.remap, defaultVariant: 'bar' },
  })
  registry.registerRemappers('print', {
    text: { remap: builtinRemappers.summary.text.remap },
  })
})

test('refuses a default variant of another role when it reuses a built-in remapper', () => {
  const registry = new FieldRemappers()

  registry.registerRemappers('print', {
    // @ts-expect-error 'badge' is not a Print role variant of a boolean
    boolean: { remap: builtinRemappers.summary.boolean.remap, defaultVariant: 'badge' },
  })
})

test('accepts bar in the merged role with or with no max, as a variant does not change the options', () => {
  fields.number('pages', { printVariant: 'bar', max: 300 })
  fields.number('pages', { summaryVariant: 'plain', printVariant: 'bar', max: 300 })
  fields.number('done', { format: 'percent', printVariant: 'bar' })
  fields.number('pages', { max: 300 }).configure({ printVariant: 'bar', max: 300 })
  fields.number('pages', { printVariant: 'bar' })
  fields.number('pages', { summaryVariant: 'plain', printVariant: 'bar' })
  fields.number('pages', { max: 300 }).configure({ printVariant: 'bar' })
})

test('adds the merged number format with its options', () => {
  expectTypeOf<NumberFormat>().toEqualTypeOf<
    'integer' | 'identifier' | 'percent' | 'currency' | 'unit' | 'fileSize' | 'duration' | 'rank'
  >()

  fields.number('position', { format: 'rank', ordinal: true, max: 100 })
  fields.number('position', { format: 'rank' }).configure(() => ({ ordinal: false }))
  // @ts-expect-error a position is a whole number, so it has no fraction digits
  fields.number('position', { format: 'rank', decimals: 2 })
  // @ts-expect-error ordinal applies only to the rank format
  fields.number('position', { ordinal: true })
})

test('gives the node and the record value of the merged format only its options', () => {
  const position: NumberField = {
    kind: 'number',
    name: 'position',
    label: 'Position',
    role: 'summary',
    variant: 'plain',
    format: 'rank',
    ordinal: true,
  }
  const share: NumberField = {
    kind: 'number',
    name: 'position',
    label: 'Position',
    role: 'summary',
    variant: 'plain',
    format: 'percent',
    // @ts-expect-error ordinal applies only to the rank format
    ordinal: true,
  }
  const value: NumberRecordValue<'rank'> = { value: 3, ordinal: true }
  // @ts-expect-error a position is a whole number, so it has no fraction digits
  const withDecimals: NumberRecordValue<'rank'> = { value: 3, decimals: 2 }
  void position
  void share
  void value
  void withDecimals
})

test('refuses bar in the merged role with the identifier format', () => {
  expectTypeOf<NumberVariantOptions<'identifier'>>().toEqualTypeOf<{
    summaryVariant?: 'plain'
    detailVariant?: 'plain'
    inputVariant?: 'input'
    printVariant?: 'plain'
  }>()

  fields.number('orderId', { format: 'identifier', printVariant: 'plain' })
  // @ts-expect-error an identifier has no total to show a bar against, in each role
  fields.number('orderId', { format: 'identifier', printVariant: 'bar', max: 500 })
  // @ts-expect-error an identifier has no total to show a bar against, in each role
  fields.number('orderId', { format: 'identifier' }).configure({ printVariant: 'bar', max: 500 })
})
