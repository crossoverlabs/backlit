/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'
import type {
  BooleanField,
  NumberField,
  NumberSimpleUnit,
  NumberUnit,
  TextField,
  Tone,
} from '@usebacklit/protocol'

import {
  fields,
  NODE_FOR,
  VALUE_FOR,
  FIELD_NAME,
  type BooleanFieldBuilder,
  type FIELD_VALUE,
  type FieldsFactory,
  type BooleanFieldOptions,
  type GetFieldRoleOptionsFor,
  type GetNumberOptionsFor,
  type NumberBarMax,
  type NumberSliderRange,
  type NumberVariantOptions,
  type NumberFieldBuilder,
  type NumberFieldFormat,
  type NumberFieldOptions,
  type NumberFormatOptions,
  type TextFieldBuilder,
  type TextFieldOptions,
} from '../../src/main.ts'

test.group('Types | fields', () => {
  test('give the factory of the built-in kinds as fields', ({ expectTypeOf }) => {
    expectTypeOf(fields).toEqualTypeOf<FieldsFactory>()
  })

  test('make the variant options of a kind from its roles', ({ expectTypeOf }) => {
    expectTypeOf<GetFieldRoleOptionsFor<'boolean'>>().toEqualTypeOf<{
      summaryVariant?: 'check' | 'badge'
      detailVariant?: 'check' | 'badge'
      inputVariant?: 'checkbox' | 'toggle'
    }>()
    expectTypeOf<GetFieldRoleOptionsFor<'text'>>().toEqualTypeOf<{
      summaryVariant?: 'plain' | 'badge' | 'indicator'
      detailVariant?: 'plain' | 'badge' | 'indicator'
      inputVariant?: 'input' | 'textarea'
    }>()
    expectTypeOf<GetFieldRoleOptionsFor<'number'>>().toEqualTypeOf<{
      summaryVariant?: 'plain' | 'bar' | 'compact'
      detailVariant?: 'plain' | 'bar'
      inputVariant?: 'input' | 'slider'
    }>()
  })

  test('make no variant options for a kind that no role supports', ({ expectTypeOf }) => {
    expectTypeOf<GetFieldRoleOptionsFor<'rating'>>().toEqualTypeOf<{}>()
  })
})

test.group('Types | fields | boolean', () => {
  test('preserve the field name as a literal', ({ expectTypeOf }) => {
    const field = fields.boolean('active')

    expectTypeOf(field).toEqualTypeOf<BooleanFieldBuilder<'active'>>()
    expectTypeOf(field[FIELD_NAME]).toEqualTypeOf<'active'>()
  })

  test('declare a boolean as the value of the kind', ({ expectTypeOf }) => {
    expectTypeOf<BooleanFieldBuilder[typeof FIELD_VALUE]>().toEqualTypeOf<boolean | undefined>()
  })

  test('accept each option of a boolean field', ({ expectTypeOf }) => {
    expectTypeOf<BooleanFieldOptions>().toEqualTypeOf<{
      label?: string
      description?: string
      summaryVariant?: 'check' | 'badge'
      detailVariant?: 'check' | 'badge'
      inputVariant?: 'checkbox' | 'toggle'
    }>()

    fields.boolean('active', {
      label: 'Active',
      description: 'The account can sign in',
      summaryVariant: 'badge',
      detailVariant: 'check',
      inputVariant: 'toggle',
    })
  })

  test('accept each variant of each role', () => {
    fields.boolean('active', { summaryVariant: 'check' })
    fields.boolean('active', { summaryVariant: 'badge' })
    fields.boolean('active', { detailVariant: 'check' })
    fields.boolean('active', { detailVariant: 'badge' })
    fields.boolean('active', { inputVariant: 'checkbox' })
    fields.boolean('active', { inputVariant: 'toggle' })
  })

  test('refuse a variant outside the variants of its role', () => {
    // @ts-expect-error 'bogus' is not a Summary role variant of a boolean
    fields.boolean('active', { summaryVariant: 'bogus' })
    // @ts-expect-error 'toggle' is not a Detail role variant of a boolean
    fields.boolean('active', { detailVariant: 'toggle' })
    // @ts-expect-error 'badge' is not an Input role variant of a boolean
    fields.boolean('active', { inputVariant: 'badge' })
  })

  test('accept slider with min and max', () => {
    fields.number('hours', { inputVariant: 'slider', min: 0, max: 40 })
    fields.number('seats', { format: 'integer', inputVariant: 'slider', min: 1, max: 50 })
    fields.number('budget', {
      format: 'currency',
      currency: 'USD',
      inputVariant: 'slider',
      min: 0,
      max: 5000,
    })
    fields.number('weight', {
      format: 'unit',
      unit: 'kilogram',
      inputVariant: 'slider',
      min: 0,
      max: 20,
    })
    fields.number('quota', { format: 'fileSize', inputVariant: 'slider', min: 0, max: 5e9 })
    fields.number('callLength', { format: 'duration', inputVariant: 'slider', min: 0, max: 3600 })
    fields.number('hours', { max: 40 }).configure({ inputVariant: 'slider', min: 0, max: 40 })
  })

  test('require min and max when a variant is slider', ({ expectTypeOf }) => {
    expectTypeOf<NumberSliderRange<undefined, 'slider'>>().toEqualTypeOf<{
      min: number
      max: number
    }>()
    expectTypeOf<NumberSliderRange<'currency', 'plain' | 'slider'>>().toEqualTypeOf<{
      min: number
      max: number
    }>()
    expectTypeOf<NumberSliderRange<undefined, 'input'>>().toEqualTypeOf<unknown>()
    expectTypeOf<NumberSliderRange<undefined, never>>().toEqualTypeOf<unknown>()
  })

  test('refuse slider with no min or no max', () => {
    // @ts-expect-error a slider picks a number between min and max
    fields.number('hours', { inputVariant: 'slider' })
    // @ts-expect-error a slider picks a number between min and max
    fields.number('hours', { inputVariant: 'slider', min: 0 })
    // @ts-expect-error a slider picks a number between min and max
    fields.number('hours', { inputVariant: 'slider', max: 40 })
    // @ts-expect-error a slider picks a number between min and max
    fields.number('budget', { format: 'currency', currency: 'USD', inputVariant: 'slider', max: 9 })
    // @ts-expect-error a slider picks a number between min and max
    fields.number('callLength', { format: 'duration', inputVariant: 'slider', min: 0 })
    // @ts-expect-error a slider picks a number between min and max
    fields.number('hours', { max: 40 }).configure({ inputVariant: 'slider' })
  })

  test('accept a percentage in slider with no min and no max', ({ expectTypeOf }) => {
    expectTypeOf<NumberSliderRange<'percent', 'slider'>>().toEqualTypeOf<unknown>()

    fields.number('discount', { format: 'percent', inputVariant: 'slider' })
    fields.number('discount', { format: 'percent' }).configure({ inputVariant: 'slider' })
  })

  test('refuse slider with the identifier format', () => {
    fields.number('orderId', { format: 'identifier', inputVariant: 'input' })
    // @ts-expect-error an identifier has no range to pick from
    fields.number('orderId', { format: 'identifier', inputVariant: 'slider', min: 0, max: 9 })
  })

  test('refuse an option of another kind', () => {
    // @ts-expect-error a boolean has no tone
    fields.boolean('active', { tone: 'success' })
    // @ts-expect-error a boolean has no format
    fields.boolean('active', { format: 'integer' })
  })

  test('refuse a name that is not a string', () => {
    // @ts-expect-error the name of a field is the key of its value, a string
    fields.boolean(1)
  })

  test('emit a boolean node', ({ expectTypeOf }) => {
    expectTypeOf(
      fields.boolean('active')[NODE_FOR]({ role: 'summary' })
    ).toEqualTypeOf<BooleanField>()
  })

  test('return an unknown value for one record', ({ expectTypeOf }) => {
    const field = fields.boolean('active')

    expectTypeOf(field[VALUE_FOR]).returns.toEqualTypeOf<unknown>()
  })

  test('return a copy with the same name from configure and clone', ({ expectTypeOf }) => {
    const field = fields.boolean('active')

    expectTypeOf(field.configure({ summaryVariant: 'badge' })).toEqualTypeOf<
      BooleanFieldBuilder<'active'>
    >()
    expectTypeOf(field.clone()).toEqualTypeOf<BooleanFieldBuilder<'active'>>()
  })

  test('refuse a variant outside the variants of its role in configure', () => {
    // @ts-expect-error 'toggle' is not a Summary role variant of a boolean
    fields.boolean('active').configure({ summaryVariant: 'toggle' })
  })
})

test.group('Types | fields | text', () => {
  test('preserve the field name as a literal', ({ expectTypeOf }) => {
    const field = fields.text('name')

    expectTypeOf(field).toEqualTypeOf<TextFieldBuilder<'name'>>()
    expectTypeOf(field[FIELD_NAME]).toEqualTypeOf<'name'>()
  })

  test('declare a string as the value of the kind', ({ expectTypeOf }) => {
    expectTypeOf<TextFieldBuilder[typeof FIELD_VALUE]>().toEqualTypeOf<string | undefined>()
  })

  test('accept each option of a text field', ({ expectTypeOf }) => {
    expectTypeOf<TextFieldOptions>().toEqualTypeOf<{
      label?: string
      description?: string
      summaryVariant?: 'plain' | 'badge' | 'indicator'
      detailVariant?: 'plain' | 'badge' | 'indicator'
      inputVariant?: 'input' | 'textarea'
      tone?: 'neutral' | 'info' | 'success' | 'warning' | 'danger'
    }>()

    fields.text('status', {
      label: 'Status',
      description: 'Where the order is',
      summaryVariant: 'badge',
      detailVariant: 'indicator',
      inputVariant: 'textarea',
      tone: 'success',
    })
  })

  test('accept each variant of each role', () => {
    fields.text('status', { summaryVariant: 'plain' })
    fields.text('status', { summaryVariant: 'badge' })
    fields.text('status', { summaryVariant: 'indicator' })
    fields.text('status', { detailVariant: 'plain' })
    fields.text('status', { detailVariant: 'badge' })
    fields.text('status', { detailVariant: 'indicator' })
    fields.text('status', { inputVariant: 'input' })
    fields.text('status', { inputVariant: 'textarea' })
  })

  test('accept each built-in tone', () => {
    fields.text('status', { tone: 'neutral' })
    fields.text('status', { tone: 'info' })
    fields.text('status', { tone: 'success' })
    fields.text('status', { tone: 'warning' })
    fields.text('status', { tone: 'danger' })
  })

  test('refuse a variant outside the variants of its role', () => {
    // @ts-expect-error 'bogus' is not a Summary role variant of a text field
    fields.text('status', { summaryVariant: 'bogus' })
    // @ts-expect-error 'textarea' is not a Detail role variant of a text field
    fields.text('status', { detailVariant: 'textarea' })
    // @ts-expect-error 'badge' is not an Input role variant of a text field
    fields.text('status', { inputVariant: 'badge' })
  })

  test('refuse a tone that is not registered', () => {
    // @ts-expect-error 'brand' is not a tone until an app merges it into Tones
    fields.text('status', { tone: 'brand' })
  })

  test('accept slider with min and max', () => {
    fields.number('hours', { inputVariant: 'slider', min: 0, max: 40 })
    fields.number('seats', { format: 'integer', inputVariant: 'slider', min: 1, max: 50 })
    fields.number('budget', {
      format: 'currency',
      currency: 'USD',
      inputVariant: 'slider',
      min: 0,
      max: 5000,
    })
    fields.number('weight', {
      format: 'unit',
      unit: 'kilogram',
      inputVariant: 'slider',
      min: 0,
      max: 20,
    })
    fields.number('quota', { format: 'fileSize', inputVariant: 'slider', min: 0, max: 5e9 })
    fields.number('callLength', { format: 'duration', inputVariant: 'slider', min: 0, max: 3600 })
    fields.number('hours', { max: 40 }).configure({ inputVariant: 'slider', min: 0, max: 40 })
  })

  test('require min and max when a variant is slider', ({ expectTypeOf }) => {
    expectTypeOf<NumberSliderRange<undefined, 'slider'>>().toEqualTypeOf<{
      min: number
      max: number
    }>()
    expectTypeOf<NumberSliderRange<'currency', 'plain' | 'slider'>>().toEqualTypeOf<{
      min: number
      max: number
    }>()
    expectTypeOf<NumberSliderRange<undefined, 'input'>>().toEqualTypeOf<unknown>()
    expectTypeOf<NumberSliderRange<undefined, never>>().toEqualTypeOf<unknown>()
  })

  test('refuse slider with no min or no max', () => {
    // @ts-expect-error a slider picks a number between min and max
    fields.number('hours', { inputVariant: 'slider' })
    // @ts-expect-error a slider picks a number between min and max
    fields.number('hours', { inputVariant: 'slider', min: 0 })
    // @ts-expect-error a slider picks a number between min and max
    fields.number('hours', { inputVariant: 'slider', max: 40 })
    // @ts-expect-error a slider picks a number between min and max
    fields.number('budget', { format: 'currency', currency: 'USD', inputVariant: 'slider', max: 9 })
    // @ts-expect-error a slider picks a number between min and max
    fields.number('callLength', { format: 'duration', inputVariant: 'slider', min: 0 })
    // @ts-expect-error a slider picks a number between min and max
    fields.number('hours', { max: 40 }).configure({ inputVariant: 'slider' })
  })

  test('accept a percentage in slider with no min and no max', ({ expectTypeOf }) => {
    expectTypeOf<NumberSliderRange<'percent', 'slider'>>().toEqualTypeOf<unknown>()

    fields.number('discount', { format: 'percent', inputVariant: 'slider' })
    fields.number('discount', { format: 'percent' }).configure({ inputVariant: 'slider' })
  })

  test('refuse slider with the identifier format', () => {
    fields.number('orderId', { format: 'identifier', inputVariant: 'input' })
    // @ts-expect-error an identifier has no range to pick from
    fields.number('orderId', { format: 'identifier', inputVariant: 'slider', min: 0, max: 9 })
  })

  test('refuse an option of another kind', () => {
    // @ts-expect-error a text field has no decimals
    fields.text('status', { decimals: 2 })
  })

  test('emit a text node', ({ expectTypeOf }) => {
    expectTypeOf(fields.text('name')[NODE_FOR]({ role: 'summary' })).toEqualTypeOf<TextField>()
  })

  test('return an unknown value for one record', ({ expectTypeOf }) => {
    expectTypeOf(fields.text('name')[VALUE_FOR]).returns.toEqualTypeOf<unknown>()
  })

  test('return a copy with the same name from configure and clone', ({ expectTypeOf }) => {
    const field = fields.text('status')

    expectTypeOf(field.configure({ tone: 'danger' })).toEqualTypeOf<TextFieldBuilder<'status'>>()
    expectTypeOf(field.clone()).toEqualTypeOf<TextFieldBuilder<'status'>>()
  })

  test('refuse a tone that is not registered in configure', () => {
    // @ts-expect-error 'brand' is not a tone until an app merges it into Tones
    fields.text('status').configure({ tone: 'brand' })
  })
})

test.group('Types | fields | number', () => {
  test('preserve the field name as a literal, with no format', ({ expectTypeOf }) => {
    const field = fields.number('stock')

    expectTypeOf(field).toEqualTypeOf<NumberFieldBuilder<'stock'>>()
    expectTypeOf(field).toEqualTypeOf<NumberFieldBuilder<'stock', unknown, undefined>>()
    expectTypeOf(field[FIELD_NAME]).toEqualTypeOf<'stock'>()
  })

  test('declare a number as the value of the kind', ({ expectTypeOf }) => {
    expectTypeOf<NumberFieldBuilder[typeof FIELD_VALUE]>().toEqualTypeOf<number | undefined>()
  })

  test('carry the format at the type level', ({ expectTypeOf }) => {
    expectTypeOf(fields.number('n', { format: 'integer' })).toEqualTypeOf<
      NumberFieldBuilder<'n', unknown, 'integer'>
    >()
    expectTypeOf(fields.number('n', { format: 'identifier' })).toEqualTypeOf<
      NumberFieldBuilder<'n', unknown, 'identifier'>
    >()
    expectTypeOf(fields.number('n', { format: 'percent' })).toEqualTypeOf<
      NumberFieldBuilder<'n', unknown, 'percent'>
    >()
    expectTypeOf(fields.number('n', { format: 'currency' })).toEqualTypeOf<
      NumberFieldBuilder<'n', unknown, 'currency'>
    >()
    expectTypeOf(fields.number('n', { format: 'unit' })).toEqualTypeOf<
      NumberFieldBuilder<'n', unknown, 'unit'>
    >()
    expectTypeOf(fields.number('n', { format: 'fileSize' })).toEqualTypeOf<
      NumberFieldBuilder<'n', unknown, 'fileSize'>
    >()
    expectTypeOf(fields.number('n', { format: 'duration' })).toEqualTypeOf<
      NumberFieldBuilder<'n', unknown, 'duration'>
    >()
  })

  test('give the formats of a number field', ({ expectTypeOf }) => {
    expectTypeOf<NumberFieldFormat>().toEqualTypeOf<
      | 'integer'
      | 'identifier'
      | 'percent'
      | 'currency'
      | 'unit'
      | 'fileSize'
      | 'duration'
      | undefined
    >()
  })

  test('refuse a format that is not registered', () => {
    // @ts-expect-error 'distance' is not a format of a number
    fields.number('route', { format: 'distance' })
  })

  test('accept each option of a plain number', ({ expectTypeOf }) => {
    expectTypeOf<GetNumberOptionsFor<undefined>>().toEqualTypeOf<{
      decimals?: number
      min?: number
      max?: number
      step?: number
      allowOutOfRange?: boolean
      tone?: Tone
      prefix?: string
      suffix?: string
    }>()

    fields.number('stock', {
      label: 'Stock',
      description: 'Units in the warehouse',
      decimals: 1,
      min: 0,
      max: 100,
      step: 0.5,
      allowOutOfRange: true,
      summaryVariant: 'bar',
      detailVariant: 'bar',
      inputVariant: 'slider',
    })
  })

  test('leave decimals out of the integer format', ({ expectTypeOf }) => {
    expectTypeOf<GetNumberOptionsFor<'integer'>>().toEqualTypeOf<NumberFormatOptions['integer']>()
    expectTypeOf<GetNumberOptionsFor<'integer'>>().toEqualTypeOf<{
      min?: number
      max?: number
      step?: number
      allowOutOfRange?: boolean
      tone?: Tone
      prefix?: string
      suffix?: string
      decimals?: never
    }>()

    fields.number('seats', { format: 'integer', min: 1, max: 50, step: 1, allowOutOfRange: true })
    // @ts-expect-error a whole number has no fraction digits
    fields.number('seats', { format: 'integer', decimals: 2 })
  })

  test('accept each option of a plain number with percent', ({ expectTypeOf }) => {
    expectTypeOf<GetNumberOptionsFor<'percent'>>().toEqualTypeOf<GetNumberOptionsFor<undefined>>()

    fields.number('discount', { format: 'percent', decimals: 1, min: 0, max: 1, step: 5 })
  })

  test('leave tone out of the identifier format', ({ expectTypeOf }) => {
    expectTypeOf<GetNumberOptionsFor<'identifier'>>().toEqualTypeOf<
      NumberFormatOptions['identifier']
    >()
    expectTypeOf<GetNumberOptionsFor<'identifier'>>().toEqualTypeOf<{
      decimals?: number
      min?: number
      max?: number
      step?: number
      allowOutOfRange?: boolean
      tone?: never
      prefix?: string
      suffix?: string
    }>()

    fields.number('orderNumber', { format: 'identifier', min: 1 })
  })

  test('accept a fixed tone with each format but identifier', () => {
    fields.number('stock', { tone: 'warning' })
    fields.number('seats', { format: 'integer', tone: 'info' })
    fields.number('discount', { format: 'percent', tone: 'success' })
    fields.number('balance', { format: 'currency', currency: 'USD', tone: 'danger' })
    fields.number('weight', { format: 'unit', unit: 'kilogram', tone: 'neutral' })
    fields.number('upload', { format: 'fileSize', tone: 'warning' })
    fields.number('call', { format: 'duration', tone: 'warning' })
    fields.number('stock').configure({ tone: 'warning' })
  })

  test('refuse tone with the identifier format', () => {
    // @ts-expect-error a code that names a record has no good or bad meaning
    fields.number('orderNumber', { format: 'identifier', tone: 'warning' })
    // @ts-expect-error a code that names a record has no good or bad meaning
    fields.number('orderNumber', { format: 'identifier' }).configure({ tone: 'warning' })
  })

  test('add currency and minorUnits to the currency format', ({ expectTypeOf }) => {
    expectTypeOf<GetNumberOptionsFor<'currency'>>().toEqualTypeOf<{
      decimals?: number
      min?: number
      max?: number
      step?: number
      allowOutOfRange?: boolean
      tone?: Tone
      prefix?: string
      suffix?: string
      currency?: string
      minorUnits?: boolean
    }>()

    fields.number('price', { format: 'currency', currency: 'USD', minorUnits: true, decimals: 0 })
  })

  test('refuse currency and minorUnits with another format', () => {
    // @ts-expect-error currency applies only to the currency format
    fields.number('price', { currency: 'USD' })
    // @ts-expect-error minorUnits applies only to the currency format
    fields.number('price', { minorUnits: true })
    // @ts-expect-error currency applies only to the currency format
    fields.number('price', { format: 'integer', currency: 'USD', max: 2 })
    // @ts-expect-error minorUnits applies only to the currency format
    fields.number('price', { format: 'percent', minorUnits: true })
    // @ts-expect-error currency applies only to the currency format
    fields.number('price', { format: 'identifier', currency: 'USD' })
  })

  test('accept prefix and suffix on the field with each format', () => {
    fields.number('reps', { suffix: 'sets' })
    fields.number('price', {
      format: 'currency',
      currency: 'USD',
      prefix: 'approx.',
      suffix: '/ month',
    })
    fields.number('orderId', { format: 'identifier', prefix: '#' })
    fields.number('callLength', { format: 'duration', suffix: 'per week' })
    // @ts-expect-error a prefix is text
    fields.number('reps', { prefix: 3 })
  })

  test('add unit to the unit format', ({ expectTypeOf }) => {
    expectTypeOf<GetNumberOptionsFor<'unit'>>().toEqualTypeOf<{
      decimals?: number
      min?: number
      max?: number
      step?: number
      allowOutOfRange?: boolean
      tone?: Tone
      prefix?: string
      suffix?: string
      unit?: NumberUnit
    }>()

    fields.number('weight', { format: 'unit', unit: 'kilogram', decimals: 1 })
    fields.number('speed', { format: 'unit', unit: 'kilometer-per-hour' })
  })

  test('give the 45 units of Intl.NumberFormat, and two of them joined with -per-', ({
    expectTypeOf,
  }) => {
    expectTypeOf<'kilogram'>().toExtend<NumberSimpleUnit>()
    expectTypeOf<'fluid-ounce'>().toExtend<NumberSimpleUnit>()
    expectTypeOf<'kilometer-per-hour'>().toExtend<NumberUnit>()
    expectTypeOf<'kilometer-per-hour'>().not.toExtend<NumberSimpleUnit>()
    expectTypeOf<'kilometer-per-hour-per-second'>().not.toExtend<NumberUnit>()
  })

  test('refuse a name that is not a unit of Intl.NumberFormat', () => {
    // @ts-expect-error 'kgs' is not a unit of Intl.NumberFormat
    fields.number('weight', { format: 'unit', unit: 'kgs' })
    // @ts-expect-error 'kgs' is not a unit of Intl.NumberFormat
    fields.number('speed', { format: 'unit', unit: 'kgs-per-hour' })
    // @ts-expect-error a unit joins only two units with -per-
    fields.number('speed', { format: 'unit', unit: 'kilometer-per-hour-per-second' })
  })

  test('refuse unit with another format', () => {
    // @ts-expect-error unit applies only to the unit format
    fields.number('weight', { unit: 'kilogram' })
    // @ts-expect-error unit applies only to the unit format
    fields.number('weight', { format: 'currency', currency: 'USD', unit: 'kilogram' })
    // @ts-expect-error unit applies only to the unit format
    fields.number('weight', { format: 'integer', unit: 'kilogram', max: 2 })
  })

  test('add binary and inputUnit to the fileSize format', ({ expectTypeOf }) => {
    expectTypeOf<GetNumberOptionsFor<'fileSize'>>().toEqualTypeOf<{
      decimals?: number
      min?: number
      max?: number
      step?: number
      allowOutOfRange?: boolean
      tone?: Tone
      prefix?: string
      suffix?: string
      binary?: boolean
      inputUnit?: 'kilobyte' | 'megabyte' | 'gigabyte' | 'terabyte'
    }>()

    fields.number('size', { format: 'fileSize', binary: true, inputUnit: 'gigabyte', max: 5e9 })
  })

  test('refuse an inputUnit that is not a unit of a file size', () => {
    // @ts-expect-error a file size edits in kilobyte, megabyte, gigabyte or terabyte
    fields.number('size', { format: 'fileSize', inputUnit: 'byte' })
    // @ts-expect-error a file size edits in kilobyte, megabyte, gigabyte or terabyte
    fields.number('size', { format: 'fileSize', inputUnit: 'MB' })
    // @ts-expect-error a file size edits in kilobyte, megabyte, gigabyte or terabyte
    fields.number('size', { format: 'fileSize', inputUnit: 'hour' })
  })

  test('refuse binary and inputUnit with another format', () => {
    // @ts-expect-error binary applies only to the fileSize format
    fields.number('size', { binary: true })
    // @ts-expect-error inputUnit applies only to the fileSize and duration formats
    fields.number('size', { inputUnit: 'megabyte' })
    // @ts-expect-error binary applies only to the fileSize format
    fields.number('size', { format: 'integer', binary: true, max: 2 })
    // @ts-expect-error inputUnit applies only to the fileSize and duration formats
    fields.number('size', { format: 'currency', currency: 'USD', inputUnit: 'megabyte' })
    // @ts-expect-error binary applies only to the fileSize format
    fields.number('size', { format: 'percent', binary: true })
  })

  test('add storedUnit and inputUnit to the duration format, and leave decimals out', ({
    expectTypeOf,
  }) => {
    expectTypeOf<GetNumberOptionsFor<'duration'>>().toEqualTypeOf<{
      min?: number
      max?: number
      step?: number
      allowOutOfRange?: boolean
      tone?: Tone
      prefix?: string
      suffix?: string
      decimals?: never
      storedUnit?: 'second' | 'millisecond'
      inputUnit?: 'second' | 'minute' | 'hour' | 'day'
    }>()

    fields.number('callLength', {
      format: 'duration',
      storedUnit: 'millisecond',
      inputUnit: 'hour',
      min: 0,
      max: 86_400_000,
      step: 0.5,
    })
    // @ts-expect-error a duration rounds to a whole unit, so it has no fraction digits
    fields.number('callLength', { format: 'duration', decimals: 2 })
  })

  test('refuse a unit that a duration does not take', () => {
    // @ts-expect-error a duration edits in second, minute, hour or day
    fields.number('callLength', { format: 'duration', inputUnit: 'megabyte' })
    // @ts-expect-error a duration edits in second, minute, hour or day
    fields.number('callLength', { format: 'duration', inputUnit: 'millisecond' })
    // @ts-expect-error a duration is stored in second or millisecond
    fields.number('callLength', { format: 'duration', storedUnit: 'minute' })
  })

  test('refuse storedUnit and inputUnit with another format', () => {
    // @ts-expect-error storedUnit applies only to the duration format
    fields.number('callLength', { storedUnit: 'second' })
    // @ts-expect-error inputUnit applies only to the fileSize and duration formats
    fields.number('callLength', { inputUnit: 'minute' })
    // @ts-expect-error storedUnit applies only to the duration format
    fields.number('callLength', { format: 'integer', storedUnit: 'millisecond', max: 2 })
    // @ts-expect-error inputUnit applies only to the fileSize and duration formats
    fields.number('callLength', { format: 'currency', currency: 'USD', inputUnit: 'hour' })
    // @ts-expect-error storedUnit applies only to the duration format
    fields.number('callLength', { format: 'percent', storedUnit: 'second' })
  })

  test('give one member of the options for each format', ({ expectTypeOf }) => {
    expectTypeOf<NumberFieldOptions<'currency'>>().toExtend<NumberFieldOptions>()
    expectTypeOf<NumberFieldOptions<'integer'>>().toExtend<NumberFieldOptions>()
    expectTypeOf<NumberFieldOptions<'currency'>['format']>().toEqualTypeOf<'currency' | undefined>()
  })

  test('refuse a variant outside the variants of its role', () => {
    // @ts-expect-error 'badge' is not a Summary role variant of a number field
    fields.number('stock', { summaryVariant: 'badge' })
    // @ts-expect-error 'compact' is not a Detail role variant of a number field
    fields.number('stock', { detailVariant: 'compact' })
    // @ts-expect-error 'textarea' is not an Input role variant of a number field
    fields.number('stock', { inputVariant: 'textarea' })
  })

  test('accept bar with max in each role', () => {
    fields.number('sent', { summaryVariant: 'bar', max: 500 })
    fields.number('sent', { detailVariant: 'bar', max: 500 })
    fields.number('raised', {
      format: 'currency',
      currency: 'USD',
      summaryVariant: 'bar',
      max: 1e4,
    })
    fields.number('seats', { format: 'integer', detailVariant: 'bar', max: 50 })
    fields.number('weight', { format: 'unit', unit: 'kilogram', summaryVariant: 'bar', max: 20 })
    fields.number('storage', {
      format: 'fileSize',
      binary: true,
      inputUnit: 'gigabyte',
      summaryVariant: 'bar',
      detailVariant: 'bar',
      max: 5e9,
    })
    fields.number('callLength', {
      format: 'duration',
      storedUnit: 'millisecond',
      inputUnit: 'hour',
      summaryVariant: 'bar',
      max: 3_600_000,
    })
    fields.number('sent', { summaryVariant: 'plain', detailVariant: 'bar', max: 500 })
  })

  test('require max when a variant is bar', ({ expectTypeOf }) => {
    expectTypeOf<NumberBarMax<undefined, 'bar'>>().toEqualTypeOf<{ max: number }>()
    expectTypeOf<NumberBarMax<'currency', 'plain' | 'bar'>>().toEqualTypeOf<{ max: number }>()
    expectTypeOf<NumberBarMax<'duration', 'bar'>>().toEqualTypeOf<{ max: number }>()
    expectTypeOf<NumberBarMax<undefined, 'plain'>>().toEqualTypeOf<unknown>()
    expectTypeOf<NumberBarMax<undefined, never>>().toEqualTypeOf<unknown>()
  })

  test('refuse bar with no max', () => {
    // @ts-expect-error a bar shows the value against max
    fields.number('sent', { summaryVariant: 'bar' })
    // @ts-expect-error a bar shows the value against max
    fields.number('sent', { detailVariant: 'bar' })
    // @ts-expect-error a bar shows the value against max
    fields.number('raised', { format: 'currency', currency: 'USD', summaryVariant: 'bar' })
    // @ts-expect-error a bar shows the value against max
    fields.number('storage', { format: 'fileSize', binary: true, detailVariant: 'bar' })
    // @ts-expect-error a bar shows the value against max
    fields.number('callLength', { format: 'duration', summaryVariant: 'bar' })
    // @ts-expect-error a bar shows the value against max
    fields.number('sent', { summaryVariant: 'plain', detailVariant: 'bar' })
    // @ts-expect-error a bar shows the value against max
    fields.number('sent', { max: 500 }).configure({ summaryVariant: 'bar' })
  })

  test('accept a percentage in bar with no max', ({ expectTypeOf }) => {
    expectTypeOf<NumberBarMax<'percent', 'bar'>>().toEqualTypeOf<unknown>()

    fields.number('done', { format: 'percent', summaryVariant: 'bar' })
    fields.number('done', { format: 'percent', detailVariant: 'bar' })
  })

  test('refuse bar with the identifier format', ({ expectTypeOf }) => {
    expectTypeOf<NumberVariantOptions<'identifier'>>().toEqualTypeOf<{
      summaryVariant?: 'plain'
      detailVariant?: 'plain'
      inputVariant?: 'input'
    }>()

    fields.number('orderId', { format: 'identifier', summaryVariant: 'plain' })
    // @ts-expect-error an identifier has no total to show a bar against
    fields.number('orderId', { format: 'identifier', summaryVariant: 'bar', max: 500 })
    // @ts-expect-error an identifier has no total to show a bar against
    fields.number('orderId', { format: 'identifier', detailVariant: 'bar', max: 500 })
  })

  test('accept slider with min and max', () => {
    fields.number('hours', { inputVariant: 'slider', min: 0, max: 40 })
    fields.number('seats', { format: 'integer', inputVariant: 'slider', min: 1, max: 50 })
    fields.number('budget', {
      format: 'currency',
      currency: 'USD',
      inputVariant: 'slider',
      min: 0,
      max: 5000,
    })
    fields.number('weight', {
      format: 'unit',
      unit: 'kilogram',
      inputVariant: 'slider',
      min: 0,
      max: 20,
    })
    fields.number('quota', { format: 'fileSize', inputVariant: 'slider', min: 0, max: 5e9 })
    fields.number('callLength', { format: 'duration', inputVariant: 'slider', min: 0, max: 3600 })
    fields.number('hours', { max: 40 }).configure({ inputVariant: 'slider', min: 0, max: 40 })
  })

  test('require min and max when a variant is slider', ({ expectTypeOf }) => {
    expectTypeOf<NumberSliderRange<undefined, 'slider'>>().toEqualTypeOf<{
      min: number
      max: number
    }>()
    expectTypeOf<NumberSliderRange<'currency', 'plain' | 'slider'>>().toEqualTypeOf<{
      min: number
      max: number
    }>()
    expectTypeOf<NumberSliderRange<undefined, 'input'>>().toEqualTypeOf<unknown>()
    expectTypeOf<NumberSliderRange<undefined, never>>().toEqualTypeOf<unknown>()
  })

  test('refuse slider with no min or no max', () => {
    // @ts-expect-error a slider picks a number between min and max
    fields.number('hours', { inputVariant: 'slider' })
    // @ts-expect-error a slider picks a number between min and max
    fields.number('hours', { inputVariant: 'slider', min: 0 })
    // @ts-expect-error a slider picks a number between min and max
    fields.number('hours', { inputVariant: 'slider', max: 40 })
    // @ts-expect-error a slider picks a number between min and max
    fields.number('budget', { format: 'currency', currency: 'USD', inputVariant: 'slider', max: 9 })
    // @ts-expect-error a slider picks a number between min and max
    fields.number('callLength', { format: 'duration', inputVariant: 'slider', min: 0 })
    // @ts-expect-error a slider picks a number between min and max
    fields.number('hours', { max: 40 }).configure({ inputVariant: 'slider' })
  })

  test('accept a percentage in slider with no min and no max', ({ expectTypeOf }) => {
    expectTypeOf<NumberSliderRange<'percent', 'slider'>>().toEqualTypeOf<unknown>()

    fields.number('discount', { format: 'percent', inputVariant: 'slider' })
    fields.number('discount', { format: 'percent' }).configure({ inputVariant: 'slider' })
  })

  test('refuse slider with the identifier format', () => {
    fields.number('orderId', { format: 'identifier', inputVariant: 'input' })
    // @ts-expect-error an identifier has no range to pick from
    fields.number('orderId', { format: 'identifier', inputVariant: 'slider', min: 0, max: 9 })
  })

  test('accept the compact summary variant with each format that has a short form', () => {
    fields.number('visits', { summaryVariant: 'compact' })
    fields.number('seats', { format: 'integer', summaryVariant: 'compact' })
    fields.number('discount', { format: 'percent', summaryVariant: 'compact' })
    fields.number('revenue', { format: 'currency', currency: 'USD', summaryVariant: 'compact' })
    fields.number('weight', { format: 'unit', unit: 'kilogram', summaryVariant: 'compact' })
    fields.number('revenue', { format: 'currency', currency: 'USD' }).configure({
      summaryVariant: 'compact',
    })
  })

  test('refuse the compact summary variant with identifier, fileSize and duration', () => {
    // @ts-expect-error an identifier has no short form
    fields.number('orderNumber', { format: 'identifier', summaryVariant: 'compact' })
    // @ts-expect-error a file size has no short form
    fields.number('upload', { format: 'fileSize', summaryVariant: 'compact' })
    // @ts-expect-error a duration has no short form
    fields.number('call', { format: 'duration', summaryVariant: 'compact' })
    // @ts-expect-error an identifier has no short form
    fields.number('orderNumber', { format: 'identifier' }).configure({ summaryVariant: 'compact' })
    // @ts-expect-error a file size has no short form
    fields.number('visits').configure({ format: 'fileSize', summaryVariant: 'compact' })
  })

  test('accept the other summary variants with identifier, fileSize and duration', () => {
    fields.number('orderNumber', { format: 'identifier', summaryVariant: 'plain' })
    fields.number('upload', {
      format: 'fileSize',
      summaryVariant: 'bar',
      detailVariant: 'bar',
      max: 5_000_000_000,
    })
    fields.number('call', {
      format: 'duration',
      summaryVariant: 'plain',
      inputVariant: 'slider',
      min: 0,
      max: 3600,
    })
  })

  test('accept compact in the summary role with bar in the detail role', ({ expectTypeOf }) => {
    expectTypeOf<NumberVariantOptions<'fileSize'>>().toEqualTypeOf<{
      summaryVariant?: 'plain' | 'bar'
      detailVariant?: 'plain' | 'bar'
      inputVariant?: 'input' | 'slider'
    }>()

    fields.number('visits', { summaryVariant: 'compact', detailVariant: 'bar', max: 50_000 })
    // @ts-expect-error a bar shows the value against max
    fields.number('visits', { summaryVariant: 'compact', detailVariant: 'bar' })
  })

  test('emit a number node', ({ expectTypeOf }) => {
    expectTypeOf(fields.number('stock')[NODE_FOR]({ role: 'summary' })).toEqualTypeOf<NumberField>()
  })

  test('return an unknown value for one record', ({ expectTypeOf }) => {
    expectTypeOf(fields.number('stock')[VALUE_FOR]).returns.toEqualTypeOf<unknown>()
  })

  test('keep the format in clone', ({ expectTypeOf }) => {
    expectTypeOf(fields.number('price', { format: 'currency' }).clone()).toEqualTypeOf<
      NumberFieldBuilder<'price', unknown, 'currency'>
    >()
  })
})
