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
  NumberIdentifierOptions,
  NumberIntegerOptions,
  NumberPlainOptions,
  NumberSimpleUnit,
  NumberUnit,
  TextField,
  Tone,
} from '@usebacklit/protocol'

import {
  fields,
  type BooleanFieldBuilder,
  type FieldsFactory,
  type BooleanFieldOptions,
  type FieldLabelOptions,
  type GetFieldRoleOptionsFor,
  type NumberOptionsFor,
  type NumberVariantOptions,
  type NumberFieldBuilder,
  type NumberFieldFormat,
  type NumberFieldOptions,
  type TextFieldBuilder,
  type TextFieldOptions,
} from '../../src/main.ts'
import { NODE_FOR, VALUE_FOR, FIELD_NAME, type FIELD_VALUE } from '../../src/symbols.ts'
import type {} from '../helpers/rank_format.ts'

test.group('Types | fields', () => {
  test('expose the built-in field factory as fields', ({ expectTypeOf }) => {
    expectTypeOf(fields).toEqualTypeOf<FieldsFactory>()
  })

  test('derive variant options from the roles that support the field kind', ({ expectTypeOf }) => {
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

  test('omit variant options for a field kind with no supported roles', ({ expectTypeOf }) => {
    expectTypeOf<GetFieldRoleOptionsFor<'rating'>>().toEqualTypeOf<{}>()
  })

  test('accept the label and the description as options', ({ expectTypeOf }) => {
    expectTypeOf<FieldLabelOptions>().toEqualTypeOf<{
      label?: string
      description?: string
    }>()

    const options: FieldLabelOptions = { label: 'Paid', description: 'The invoice is paid' }
    expectTypeOf(options).toEqualTypeOf<FieldLabelOptions>()
  })

  test('reject options other than label and description', () => {
    // @ts-expect-error name is not an option of the label
    const options: FieldLabelOptions = { name: 'isPaid' }
    void options
  })
})

test.group('Types | fields | boolean', () => {
  test('preserve the field name as a literal', ({ expectTypeOf }) => {
    const field = fields.boolean('active')

    expectTypeOf(field).toEqualTypeOf<BooleanFieldBuilder<'active'>>()
    expectTypeOf(field[FIELD_NAME]).toEqualTypeOf<'active'>()
  })

  test('use boolean as the field value type', ({ expectTypeOf }) => {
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

  test('accept all supported variants for each role', () => {
    fields.boolean('active', { summaryVariant: 'check' })
    fields.boolean('active', { summaryVariant: 'badge' })
    fields.boolean('active', { detailVariant: 'check' })
    fields.boolean('active', { detailVariant: 'badge' })
    fields.boolean('active', { inputVariant: 'checkbox' })
    fields.boolean('active', { inputVariant: 'toggle' })
  })

  test('reject variants unsupported by the selected role', () => {
    void (() => {
      // @ts-expect-error 'bogus' is not a Summary role variant of a boolean
      fields.boolean('active', { summaryVariant: 'bogus' })
      // @ts-expect-error 'toggle' is not a Detail role variant of a boolean
      fields.boolean('active', { detailVariant: 'toggle' })
      // @ts-expect-error 'badge' is not an Input role variant of a boolean
      fields.boolean('active', { inputVariant: 'badge' })
    })
  })

  test('reject options for other field kinds', () => {
    void (() => {
      // @ts-expect-error a boolean has no tone
      fields.boolean('active', { tone: 'success' })
      // @ts-expect-error a boolean has no format
      fields.boolean('active', { format: 'integer' })
    })
  })

  test('require a string field name', () => {
    void (() => {
      // @ts-expect-error field names must be strings
      fields.boolean(1)
    })
  })

  test('emit a boolean node', ({ expectTypeOf }) => {
    expectTypeOf(
      fields.boolean('active')[NODE_FOR]({ role: 'summary' })
    ).toEqualTypeOf<BooleanField>()
  })

  test('return unknown for a record value', ({ expectTypeOf }) => {
    const field = fields.boolean('active')

    expectTypeOf(field[VALUE_FOR]).returns.toEqualTypeOf<unknown>()
  })

  test('preserve the field name when configuring or cloning a field', ({ expectTypeOf }) => {
    const field = fields.boolean('active')

    expectTypeOf(field.configure({ summaryVariant: 'badge' })).toEqualTypeOf<
      BooleanFieldBuilder<'active'>
    >()
    expectTypeOf(field.clone()).toEqualTypeOf<BooleanFieldBuilder<'active'>>()
  })

  test('reject variants unsupported by the selected role in configure', () => {
    void (() => {
      // @ts-expect-error 'toggle' is not a Summary role variant of a boolean
      fields.boolean('active').configure({ summaryVariant: 'toggle' })
    })
  })
})

test.group('Types | fields | text', () => {
  test('preserve the field name as a literal', ({ expectTypeOf }) => {
    const field = fields.text('name')

    expectTypeOf(field).toEqualTypeOf<TextFieldBuilder<'name'>>()
    expectTypeOf(field[FIELD_NAME]).toEqualTypeOf<'name'>()
  })

  test('use string as the field value type', ({ expectTypeOf }) => {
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

  test('accept all supported variants for each role', () => {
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

  test('reject variants unsupported by the selected role', () => {
    void (() => {
      // @ts-expect-error 'bogus' is not a Summary role variant of a text field
      fields.text('status', { summaryVariant: 'bogus' })
      // @ts-expect-error 'textarea' is not a Detail role variant of a text field
      fields.text('status', { detailVariant: 'textarea' })
      // @ts-expect-error 'badge' is not an Input role variant of a text field
      fields.text('status', { inputVariant: 'badge' })
    })
  })

  test('reject unregistered tones', () => {
    void (() => {
      // @ts-expect-error 'brand' is not a tone until an app merges it into Tones
      fields.text('status', { tone: 'brand' })
    })
  })

  test('reject options for other field kinds', () => {
    void (() => {
      // @ts-expect-error a text field has no decimals
      fields.text('status', { decimals: 2 })
    })
  })

  test('emit a text node', ({ expectTypeOf }) => {
    expectTypeOf(fields.text('name')[NODE_FOR]({ role: 'summary' })).toEqualTypeOf<TextField>()
  })

  test('return unknown for a record value', ({ expectTypeOf }) => {
    expectTypeOf(fields.text('name')[VALUE_FOR]).returns.toEqualTypeOf<unknown>()
  })

  test('preserve the field name when configuring or cloning a field', ({ expectTypeOf }) => {
    const field = fields.text('status')

    expectTypeOf(field.configure({ tone: 'danger' })).toEqualTypeOf<TextFieldBuilder<'status'>>()
    expectTypeOf(field.clone()).toEqualTypeOf<TextFieldBuilder<'status'>>()
  })

  test('reject unregistered tones in configure', () => {
    void (() => {
      // @ts-expect-error 'brand' is not a tone until an app merges it into Tones
      fields.text('status').configure({ tone: 'brand' })
    })
  })
})

test.group('Types | fields | number', () => {
  test('preserve the field name as a literal when no format is specified', ({ expectTypeOf }) => {
    const field = fields.number('stock')

    expectTypeOf(field).toEqualTypeOf<NumberFieldBuilder<'stock'>>()
    expectTypeOf(field).toEqualTypeOf<NumberFieldBuilder<'stock', unknown, undefined>>()
    expectTypeOf(field[FIELD_NAME]).toEqualTypeOf<'stock'>()
  })

  test('use number as the field value type', ({ expectTypeOf }) => {
    expectTypeOf<NumberFieldBuilder[typeof FIELD_VALUE]>().toEqualTypeOf<number | undefined>()
  })

  test('preserve the format in the builder type', ({ expectTypeOf }) => {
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

  test('expose the supported number formats', ({ expectTypeOf }) => {
    expectTypeOf<NumberFieldFormat>().toEqualTypeOf<
      | 'integer'
      | 'identifier'
      | 'percent'
      | 'currency'
      | 'unit'
      | 'fileSize'
      | 'duration'
      | 'rank'
      | undefined
    >()
  })

  test('reject unregistered formats', () => {
    void (() => {
      // @ts-expect-error 'distance' is not a format of a number
      fields.number('route', { format: 'distance' })
    })
  })

  test('accept each option of a plain number', ({ expectTypeOf }) => {
    expectTypeOf<NumberOptionsFor<undefined>>().toEqualTypeOf<NumberPlainOptions>()
    expectTypeOf<NumberOptionsFor<undefined>>().toEqualTypeOf<{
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

  test('exclude decimals from integer options', ({ expectTypeOf }) => {
    expectTypeOf<NumberOptionsFor<'integer'>>().toEqualTypeOf<NumberIntegerOptions>()
    expectTypeOf<NumberOptionsFor<'integer'>>().toEqualTypeOf<{
      min?: number
      max?: number
      step?: number
      allowOutOfRange?: boolean
      tone?: Tone
      prefix?: string
      suffix?: string
    }>()

    fields.number('seats', { format: 'integer', min: 1, max: 50, step: 1, allowOutOfRange: true })
    void (() => {
      // @ts-expect-error a whole number has no fraction digits
      fields.number('seats', { format: 'integer', decimals: 2 })
    })
  })

  test('accept plain number options for percentages', ({ expectTypeOf }) => {
    expectTypeOf<NumberOptionsFor<'percent'>>().toEqualTypeOf<NumberOptionsFor<undefined>>()

    fields.number('discount', { format: 'percent', decimals: 1, min: 0, max: 1, step: 5 })
  })

  test('exclude tone and suffix from identifier options', ({ expectTypeOf }) => {
    expectTypeOf<NumberOptionsFor<'identifier'>>().toEqualTypeOf<NumberIdentifierOptions>()
    expectTypeOf<NumberOptionsFor<'identifier'>>().toEqualTypeOf<{
      decimals?: number
      min?: number
      max?: number
      step?: number
      allowOutOfRange?: boolean
      prefix?: string
    }>()

    fields.number('orderNumber', { format: 'identifier', min: 1, prefix: '#' })
  })

  test('reject a suffix on an identifier', () => {
    void (() => {
      // @ts-expect-error identifier fields support a prefix but no suffix
      fields.number('orderNumber', { format: 'identifier', suffix: 'th' })
      // @ts-expect-error identifier fields support a prefix but no suffix
      fields.number('orderNumber', { format: 'identifier' }).configure({ suffix: 'th' })
      // @ts-expect-error identifier fields support a prefix but no suffix
      fields.number('orderNumber', { format: 'identifier' }).configure(() => ({ suffix: 'th' }))
    })
  })

  test('accept a fixed tone for every format except identifier', () => {
    fields.number('stock', { tone: 'warning' })
    fields.number('seats', { format: 'integer', tone: 'info' })
    fields.number('discount', { format: 'percent', tone: 'success' })
    fields.number('balance', { format: 'currency', currency: 'USD', tone: 'danger' })
    fields.number('weight', { format: 'unit', unit: 'kilogram', tone: 'neutral' })
    fields.number('upload', { format: 'fileSize', tone: 'warning' })
    fields.number('call', { format: 'duration', tone: 'warning' })
    fields.number('stock').configure({ tone: 'warning' })
  })

  test('reject a tone on an identifier', () => {
    void (() => {
      // @ts-expect-error identifier fields do not support tones
      fields.number('orderNumber', { format: 'identifier', tone: 'warning' })
      // @ts-expect-error identifier fields do not support tones
      fields.number('orderNumber', { format: 'identifier' }).configure({ tone: 'warning' })
    })
  })

  test('add currency and minorUnits to the currency format', ({ expectTypeOf }) => {
    expectTypeOf<NumberOptionsFor<'currency'>>().toEqualTypeOf<{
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

  test('reject currency and minorUnits on other formats', () => {
    void (() => {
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
  })

  test('reject currency on percentages', () => {
    void (() => {
      // @ts-expect-error currency applies only to the currency format
      fields.number('discount', { format: 'percent', currency: 'USD' })
      // @ts-expect-error currency applies only to the currency format
      fields.number('discount', { format: 'percent' }).configure({ currency: 'USD' })
    })
  })

  test('allow prefixes and suffixes where the format supports them', () => {
    fields.number('setCount', { suffix: 'sets' })
    fields.number('price', {
      format: 'currency',
      currency: 'USD',
      prefix: 'approx.',
      suffix: '/ month',
    })
    fields.number('orderId', { format: 'identifier', prefix: '#' })
    fields.number('callLength', { format: 'duration', suffix: 'per week' })
    void (() => {
      // @ts-expect-error a prefix is text
      fields.number('setCount', { prefix: 3 })
    })
  })

  test('add unit to the unit format', ({ expectTypeOf }) => {
    expectTypeOf<NumberOptionsFor<'unit'>>().toEqualTypeOf<{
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

  test('accept simple Intl.NumberFormat units and pairs joined by -per-', ({ expectTypeOf }) => {
    expectTypeOf<'kilogram'>().toExtend<NumberSimpleUnit>()
    expectTypeOf<'fluid-ounce'>().toExtend<NumberSimpleUnit>()
    expectTypeOf<'kilometer-per-hour'>().toExtend<NumberUnit>()
    expectTypeOf<'kilometer-per-hour'>().not.toExtend<NumberSimpleUnit>()
    expectTypeOf<'kilometer-per-hour-per-second'>().not.toExtend<NumberUnit>()
  })

  test('reject units unsupported by Intl.NumberFormat', () => {
    void (() => {
      // @ts-expect-error 'kgs' is not a unit of Intl.NumberFormat
      fields.number('weight', { format: 'unit', unit: 'kgs' })
      // @ts-expect-error 'kgs' is not a unit of Intl.NumberFormat
      fields.number('speed', { format: 'unit', unit: 'kgs-per-hour' })
      // @ts-expect-error a unit joins only two units with -per-
      fields.number('speed', { format: 'unit', unit: 'kilometer-per-hour-per-second' })
    })
  })

  test('reject unit on other formats', () => {
    void (() => {
      // @ts-expect-error unit applies only to the unit format
      fields.number('weight', { unit: 'kilogram' })
      // @ts-expect-error unit applies only to the unit format
      fields.number('weight', { format: 'currency', currency: 'USD', unit: 'kilogram' })
      // @ts-expect-error unit applies only to the unit format
      fields.number('weight', { format: 'integer', unit: 'kilogram', max: 2 })
    })
  })

  test('add binary and inputUnit to the fileSize format', ({ expectTypeOf }) => {
    expectTypeOf<NumberOptionsFor<'fileSize'>>().toEqualTypeOf<{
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

  test('reject unsupported file size input units', () => {
    void (() => {
      // @ts-expect-error file size inputs support kilobytes, megabytes, gigabytes and terabytes
      fields.number('size', { format: 'fileSize', inputUnit: 'byte' })
      // @ts-expect-error file size inputs support kilobytes, megabytes, gigabytes and terabytes
      fields.number('size', { format: 'fileSize', inputUnit: 'MB' })
      // @ts-expect-error file size inputs support kilobytes, megabytes, gigabytes and terabytes
      fields.number('size', { format: 'fileSize', inputUnit: 'hour' })
    })
  })

  test('reject file size options on other formats', () => {
    void (() => {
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
  })

  test('include storedUnit and inputUnit in duration options and exclude decimals', ({
    expectTypeOf,
  }) => {
    expectTypeOf<NumberOptionsFor<'duration'>>().toEqualTypeOf<{
      min?: number
      max?: number
      step?: number
      allowOutOfRange?: boolean
      tone?: Tone
      prefix?: string
      suffix?: string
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
    void (() => {
      // @ts-expect-error durations use whole stored units and do not accept decimals
      fields.number('callLength', { format: 'duration', decimals: 2 })
    })
  })

  test('reject unsupported duration units', () => {
    void (() => {
      // @ts-expect-error duration inputs support seconds, minutes, hours and days
      fields.number('callLength', { format: 'duration', inputUnit: 'megabyte' })
      // @ts-expect-error duration inputs support seconds, minutes, hours and days
      fields.number('callLength', { format: 'duration', inputUnit: 'millisecond' })
      // @ts-expect-error durations use seconds or milliseconds for storage
      fields.number('callLength', { format: 'duration', storedUnit: 'minute' })
    })
  })

  test('reject duration options on other formats', () => {
    void (() => {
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
  })

  test('include format-specific options in the NumberFieldOptions union', ({ expectTypeOf }) => {
    expectTypeOf<NumberFieldOptions<'currency'>>().toExtend<NumberFieldOptions>()
    expectTypeOf<NumberFieldOptions<'integer'>>().toExtend<NumberFieldOptions>()
    expectTypeOf<NumberFieldOptions<'currency'>['format']>().toEqualTypeOf<'currency' | undefined>()
  })

  test('reject variants unsupported by the selected role', () => {
    void (() => {
      // @ts-expect-error 'badge' is not a Summary role variant of a number field
      fields.number('stock', { summaryVariant: 'badge' })
      // @ts-expect-error 'compact' is not a Detail role variant of a number field
      fields.number('stock', { detailVariant: 'compact' })
      // @ts-expect-error 'textarea' is not an Input role variant of a number field
      fields.number('stock', { inputVariant: 'textarea' })
    })
  })

  test('accept a bar with a maximum in summary and detail roles', () => {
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

  test('allow bar declarations to omit max', () => {
    fields.number('sent', { summaryVariant: 'bar' })
    fields.number('sent', { detailVariant: 'bar' })
    fields.number('raised', { format: 'currency', currency: 'USD', summaryVariant: 'bar' })
    fields.number('storage', { format: 'fileSize', binary: true, detailVariant: 'bar' })
    fields.number('callLength', { format: 'duration', summaryVariant: 'bar' })
    fields.number('sent', { summaryVariant: 'plain', detailVariant: 'bar' })
    fields.number('sent', { max: 500 }).configure({ summaryVariant: 'bar' })
  })

  test('allow percentage bars to omit max', () => {
    fields.number('done', { format: 'percent', summaryVariant: 'bar' })
    fields.number('done', { format: 'percent', detailVariant: 'bar' })
  })

  test('reject the bar variant for identifiers', ({ expectTypeOf }) => {
    expectTypeOf<NumberVariantOptions<'identifier'>>().toEqualTypeOf<{
      summaryVariant?: 'plain'
      detailVariant?: 'plain'
      inputVariant?: 'input'
    }>()

    fields.number('orderId', { format: 'identifier', summaryVariant: 'plain' })
    void (() => {
      // @ts-expect-error identifier fields do not support bars
      fields.number('orderId', { format: 'identifier', summaryVariant: 'bar', max: 500 })
      // @ts-expect-error identifier fields do not support bars
      fields.number('orderId', { format: 'identifier', detailVariant: 'bar', max: 500 })
    })
  })

  test('accept sliders with both limits', () => {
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

  test('allow slider declarations to omit either limit', () => {
    fields.number('hours', { inputVariant: 'slider' })
    fields.number('hours', { inputVariant: 'slider', min: 0 })
    fields.number('hours', { inputVariant: 'slider', max: 40 })
    fields.number('budget', { format: 'currency', currency: 'USD', inputVariant: 'slider', max: 9 })
    fields.number('callLength', { format: 'duration', inputVariant: 'slider', min: 0 })
    fields.number('hours', { max: 40 }).configure({ inputVariant: 'slider' })
  })

  test('allow percentage sliders to omit both limits', () => {
    fields.number('discount', { format: 'percent', inputVariant: 'slider' })
    fields.number('discount', { format: 'percent' }).configure({ inputVariant: 'slider' })
  })

  test('reject the slider variant for identifiers', () => {
    fields.number('orderId', { format: 'identifier', inputVariant: 'input' })
    void (() => {
      // @ts-expect-error identifier fields do not support sliders
      fields.number('orderId', { format: 'identifier', inputVariant: 'slider', min: 0, max: 9 })
    })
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

  test('reject compact summaries for identifiers, file sizes and durations', ({ expectTypeOf }) => {
    expectTypeOf<NumberVariantOptions<'fileSize'>>().toEqualTypeOf<{
      summaryVariant?: 'plain' | 'bar'
      detailVariant?: 'plain' | 'bar'
      inputVariant?: 'input' | 'slider'
    }>()

    void (() => {
      // @ts-expect-error an identifier has no short form
      fields.number('orderNumber', { format: 'identifier', summaryVariant: 'compact' })
      // @ts-expect-error a file size has no short form
      fields.number('upload', { format: 'fileSize', summaryVariant: 'compact' })
      // @ts-expect-error a duration has no short form
      fields.number('call', { format: 'duration', summaryVariant: 'compact' })
      fields
        .number('orderNumber', { format: 'identifier' })
        // @ts-expect-error an identifier has no short form
        .configure({ summaryVariant: 'compact' })
      // @ts-expect-error a file size has no short form
      fields.number('visits').configure({ format: 'fileSize', summaryVariant: 'compact' })
    })
  })

  test('accept supported summary variants for identifiers, file sizes and durations', () => {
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

  test('allow a compact summary and a detail bar on the same field', () => {
    fields.number('visits', { summaryVariant: 'compact', detailVariant: 'bar', max: 50_000 })
  })

  test('emit a number node', ({ expectTypeOf }) => {
    expectTypeOf(fields.number('stock')[NODE_FOR]({ role: 'summary' })).toEqualTypeOf<NumberField>()
  })

  test('restrict number node options to the selected format', () => {
    const share: NumberField = {
      kind: 'number',
      name: 'discount',
      label: 'Discount',
      role: 'summary',
      variant: 'plain',
      format: 'percent',
      max: 1,
    }
    const upload: NumberField = {
      kind: 'number',
      name: 'upload',
      label: 'Upload',
      role: 'input',
      variant: 'input',
      format: 'fileSize',
      inputUnit: 'gigabyte',
    }
    const percentWithCurrency: NumberField = {
      kind: 'number',
      name: 'discount',
      label: 'Discount',
      role: 'summary',
      variant: 'plain',
      format: 'percent',
      // @ts-expect-error currency applies only to the currency format
      currency: 'USD',
    }
    const fileSizeInHours: NumberField = {
      kind: 'number',
      name: 'upload',
      label: 'Upload',
      role: 'input',
      variant: 'input',
      format: 'fileSize',
      // @ts-expect-error file size inputs support kilobytes, megabytes, gigabytes and terabytes
      inputUnit: 'hour',
    }
    void share
    void upload
    void percentWithCurrency
    void fileSizeInHours
  })

  test('return unknown for a record value', ({ expectTypeOf }) => {
    expectTypeOf(fields.number('stock')[VALUE_FOR]).returns.toEqualTypeOf<unknown>()
  })

  test('preserve the format when cloning a field', ({ expectTypeOf }) => {
    expectTypeOf(fields.number('price', { format: 'currency' }).clone()).toEqualTypeOf<
      NumberFieldBuilder<'price', unknown, 'currency'>
    >()
  })
})
