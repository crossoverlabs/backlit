import { expectTypeOf, test } from 'vitest'
import type {
  Field,
  FieldRole,
  GetFieldRoleAndVariantFor,
  GetFieldVariantsFor,
  TextField,
  Tone,
} from '@usebacklit/protocol'
import {
  builtinRemappers,
  fields,
  FieldRemappers,
  NODE_FOR,
  type FieldBuilderContract,
  type FieldRemapperEntry,
  type FieldRemapperMap,
  type GetFieldRoleOptionsFor,
} from '@usebacklit/sdk'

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
  expectTypeOf<keyof FieldRemapperMap<'print'>>().toEqualTypeOf<'boolean' | 'text'>()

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
