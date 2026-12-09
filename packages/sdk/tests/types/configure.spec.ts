/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'
import type { NumberRecordValue, NumberUnit, TextRecordValue, Tone } from '@usebacklit/protocol'

import {
  fields,
  type NumberFieldBuilder,
  type NumberFieldConfigureCallback,
  type NumberFieldRecordOptions,
  type TextFieldBuilder,
  type TextFieldConfigureCallback,
  type TextFieldRecordOptions,
} from '../../src/main.ts'
import type {} from '../helpers/rank_format.ts'

test.group('Types | configure | text', () => {
  test('give a tone for each record', ({ expectTypeOf }) => {
    expectTypeOf<TextFieldRecordOptions>().toEqualTypeOf<{ tone?: Tone | undefined }>()
    expectTypeOf<TextFieldConfigureCallback<{ status: string }>>().toEqualTypeOf<
      (row: { status: string }) => TextFieldRecordOptions
    >()
  })

  test('accept prefix and suffix in configure', ({ expectTypeOf }) => {
    type Product = { reps: number }
    const field = fields
      .number('reps', { suffix: 'sets' })
      .configure({ prefix: 'approx.' })
      .configure((row: Product) => ({ suffix: row.reps === 1 ? 'set' : 'sets' }))

    expectTypeOf(field).toEqualTypeOf<NumberFieldBuilder<'reps', Product>>()
    // @ts-expect-error a suffix is text
    fields.number('reps').configure(() => ({ suffix: 1 }))
  })

  test('take the row of the callback as the row of the field', ({ expectTypeOf }) => {
    type Order = { status: string }
    const field = fields
      .text('status', { summaryVariant: 'badge' })
      .configure((row: Order) => ({ tone: row.status === 'paid' ? 'success' : 'neutral' }))

    expectTypeOf(field).toEqualTypeOf<TextFieldBuilder<'status', Order>>()
  })

  test('join the rows of two callbacks', ({ expectTypeOf }) => {
    type Order = { status: string }
    type Payment = { refunded: boolean }
    const field = fields
      .text('status')
      .configure((row: Order) => ({ tone: row.status === 'paid' ? 'success' : undefined }))
      .configure((row: Payment) => ({ tone: row.refunded ? 'warning' : undefined }))

    expectTypeOf(field).toEqualTypeOf<TextFieldBuilder<'status', Order & Payment>>()
  })

  test('keep the row of the callbacks when configure gives options', ({ expectTypeOf }) => {
    type Order = { status: string }
    const field = fields
      .text('status')
      .configure((row: Order) => ({ tone: row.status === 'paid' ? 'success' : undefined }))
      .configure({ summaryVariant: 'badge' })

    expectTypeOf(field).toEqualTypeOf<TextFieldBuilder<'status', Order>>()
  })

  test('refuse a tone that is not registered from a callback', () => {
    // @ts-expect-error 'brand' is not a tone until an app merges it into Tones
    fields.text('status').configure(() => ({ tone: 'brand' }))
  })

  test('refuse an option that a text field does not have from a callback', () => {
    // @ts-expect-error a text field has no option color
    fields.text('status').configure(() => ({ color: 'red' }))
    // @ts-expect-error a text field has no option color
    fields.text('status').configure(() => ({ tone: 'success', color: 'red' }))
  })

  test('send the value of a record with a tone as { value, tone }', ({ expectTypeOf }) => {
    expectTypeOf<TextRecordValue>().toEqualTypeOf<{ value: string; tone: Tone }>()

    // @ts-expect-error the value of a text field is a string
    const notString: TextRecordValue = { value: 3, tone: 'success' }
    // @ts-expect-error the value travels with the tone that the callback gives
    const noTone: TextRecordValue = { value: 'Paid' }
    void notString
    void noTone
  })
})

test.group('Types | configure | number', () => {
  test('give the options of the format for each record', ({ expectTypeOf }) => {
    expectTypeOf<NumberFieldRecordOptions>().toEqualTypeOf<
      | NumberFieldRecordOptions<undefined>
      | NumberFieldRecordOptions<'integer'>
      | NumberFieldRecordOptions<'identifier'>
      | NumberFieldRecordOptions<'percent'>
      | NumberFieldRecordOptions<'currency'>
      | NumberFieldRecordOptions<'unit'>
      | NumberFieldRecordOptions<'fileSize'>
      | NumberFieldRecordOptions<'duration'>
      | NumberFieldRecordOptions<'rank'>
    >()
    expectTypeOf<NumberFieldRecordOptions<undefined>>().toEqualTypeOf<{
      decimals?: number | undefined
      min?: number | undefined
      max?: number | undefined
      step?: number | undefined
      allowOutOfRange?: boolean | undefined
      tone?: Tone | undefined
      prefix?: string | undefined
      suffix?: string | undefined
    }>()
    expectTypeOf<NumberFieldRecordOptions<'integer'>>().toEqualTypeOf<{
      min?: number | undefined
      max?: number | undefined
      step?: number | undefined
      allowOutOfRange?: boolean | undefined
      tone?: Tone | undefined
      prefix?: string | undefined
      suffix?: string | undefined
    }>()
    expectTypeOf<NumberFieldRecordOptions<'currency'>>().toEqualTypeOf<{
      decimals?: number | undefined
      min?: number | undefined
      max?: number | undefined
      step?: number | undefined
      allowOutOfRange?: boolean | undefined
      tone?: Tone | undefined
      prefix?: string | undefined
      suffix?: string | undefined
      currency?: string | undefined
      minorUnits?: boolean | undefined
    }>()
    expectTypeOf<NumberFieldRecordOptions<'fileSize'>>().toEqualTypeOf<{
      decimals?: number | undefined
      min?: number | undefined
      max?: number | undefined
      step?: number | undefined
      allowOutOfRange?: boolean | undefined
      tone?: Tone | undefined
      prefix?: string | undefined
      suffix?: string | undefined
      binary?: boolean | undefined
      inputUnit?: 'kilobyte' | 'megabyte' | 'gigabyte' | 'terabyte' | undefined
    }>()
    expectTypeOf<NumberFieldRecordOptions<'duration'>>().toEqualTypeOf<{
      min?: number | undefined
      max?: number | undefined
      step?: number | undefined
      allowOutOfRange?: boolean | undefined
      tone?: Tone | undefined
      prefix?: string | undefined
      suffix?: string | undefined
      storedUnit?: 'second' | 'millisecond' | undefined
      inputUnit?: 'second' | 'minute' | 'hour' | 'day' | undefined
    }>()
    expectTypeOf<NumberFieldConfigureCallback<{ stock: number }, 'percent'>>().toEqualTypeOf<
      (row: { stock: number }) => NumberFieldRecordOptions<'percent'>
    >()
  })

  test('take the row of the callback as the row of the field', ({ expectTypeOf }) => {
    type Product = { stock: number }
    const field = fields
      .number('stock')
      .configure((row: Product) => ({ max: row.stock > 10 ? 100 : 10 }))

    expectTypeOf(field).toEqualTypeOf<NumberFieldBuilder<'stock', Product>>()
  })

  test('join the rows of two callbacks, and keep the format', ({ expectTypeOf }) => {
    type Product = { currency: string }
    type Store = { cents: boolean }
    const field = fields
      .number('price', { format: 'currency' })
      .configure((row: Product) => ({ currency: row.currency }))
      .configure((row: Store) => ({ minorUnits: row.cents }))

    expectTypeOf(field).toEqualTypeOf<NumberFieldBuilder<'price', Product & Store, 'currency'>>()
  })

  test('keep the format when configure gives options with no format', ({ expectTypeOf }) => {
    const field = fields.number('seats', { format: 'integer' }).configure({ max: 50 })

    expectTypeOf(field).toEqualTypeOf<NumberFieldBuilder<'seats', unknown, 'integer'>>()
  })

  test('change the format when configure gives a new format', ({ expectTypeOf }) => {
    const field = fields.number('price').configure({ format: 'currency', currency: 'EUR' })

    expectTypeOf(field).toEqualTypeOf<NumberFieldBuilder<'price', unknown, 'currency'>>()
  })

  test('accept currency and minorUnits from a callback with the currency format', () => {
    fields
      .number('price', { format: 'currency' })
      .configure((row: { currency: string }) => ({ currency: row.currency, minorUnits: true }))
  })

  test('accept unit from a callback with the unit format', ({ expectTypeOf }) => {
    expectTypeOf<NumberFieldRecordOptions<'unit'>>().toEqualTypeOf<{
      decimals?: number | undefined
      min?: number | undefined
      max?: number | undefined
      step?: number | undefined
      allowOutOfRange?: boolean | undefined
      tone?: Tone | undefined
      prefix?: string | undefined
      suffix?: string | undefined
      unit?: NumberUnit | undefined
    }>()

    fields.number('speed', { format: 'unit' }).configure((row: { metric: boolean }) => ({
      unit: row.metric ? ('kilometer-per-hour' as const) : ('mile-per-hour' as const),
    }))
  })

  test('refuse a name that is not a unit from a callback', () => {
    // @ts-expect-error 'kgs' is not a unit of Intl.NumberFormat
    fields.number('weight', { format: 'unit' }).configure(() => ({ unit: 'kgs' }))
    fields
      .number('weight', { format: 'unit' })
      // @ts-expect-error a string is not a unit of Intl.NumberFormat
      .configure((row: { unit: string }) => ({ unit: row.unit }))
  })

  test('refuse unit from a callback with another format', () => {
    // @ts-expect-error unit applies only to the unit format
    fields.number('weight').configure(() => ({ unit: 'kilogram' }))
    // @ts-expect-error unit applies only to the unit format
    fields.number('weight', { format: 'currency' }).configure(() => ({ unit: 'kilogram', max: 3 }))
  })

  test('accept binary and inputUnit from a callback with the fileSize format', () => {
    fields
      .number('size', { format: 'fileSize' })
      .configure((row: { binary: boolean }) => ({ binary: row.binary, inputUnit: 'gigabyte' }))
  })

  test('refuse binary and inputUnit in the options with another format', () => {
    // @ts-expect-error binary applies only to the fileSize format
    fields.number('size').configure({ binary: true })
    // @ts-expect-error inputUnit applies only to the fileSize and duration formats
    fields.number('size', { format: 'percent' }).configure({ inputUnit: 'megabyte' })
  })

  test('refuse binary and inputUnit from a callback with another format', () => {
    // @ts-expect-error binary applies only to the fileSize format
    fields.number('size').configure(() => ({ binary: true }))
    // @ts-expect-error inputUnit applies only to the fileSize and duration formats
    fields.number('size').configure(() => ({ inputUnit: 'megabyte' }))
    // @ts-expect-error binary applies only to the fileSize format
    fields.number('size', { format: 'currency' }).configure(() => ({ binary: true, max: 3 }))
  })

  test('accept storedUnit and inputUnit from a callback with the duration format', () => {
    fields
      .number('callLength', { format: 'duration' })
      .configure((row: { isPrecise: boolean }) => ({
        storedUnit: row.isPrecise ? 'millisecond' : 'second',
        inputUnit: 'hour',
      }))
  })

  test('refuse decimals and other units from a callback with the duration format', () => {
    // @ts-expect-error a duration rounds to a whole unit, so it has no fraction digits
    fields.number('callLength', { format: 'duration' }).configure(() => ({ decimals: 2 }))
    // @ts-expect-error a duration edits in second, minute, hour or day
    fields.number('callLength', { format: 'duration' }).configure(() => ({ inputUnit: 'week' }))
    // @ts-expect-error a duration edits in second, minute, hour or day
    fields.number('callLength', { format: 'duration' }).configure(() => ({ inputUnit: 'megabyte' }))
  })

  test('refuse storedUnit and inputUnit in the options with another format', () => {
    // @ts-expect-error storedUnit applies only to the duration format
    fields.number('callLength').configure({ storedUnit: 'millisecond' })
    // @ts-expect-error inputUnit applies only to the fileSize and duration formats
    fields.number('callLength', { format: 'percent' }).configure({ inputUnit: 'hour' })
  })

  test('refuse storedUnit and inputUnit from a callback with another format', () => {
    // @ts-expect-error storedUnit applies only to the duration format
    fields.number('callLength').configure(() => ({ storedUnit: 'second' }))
    // @ts-expect-error inputUnit applies only to the fileSize and duration formats
    fields.number('callLength').configure(() => ({ inputUnit: 'minute' }))
    const money = fields.number('callLength', { format: 'currency' })
    // @ts-expect-error storedUnit applies only to the duration format
    money.configure(() => ({ storedUnit: 'second', max: 3 }))
  })

  test('refuse decimals from a callback with the integer format', () => {
    fields.number('seats', { format: 'integer' }).configure(() => ({ max: 50 }))
    // @ts-expect-error a whole number has no fraction digits
    fields.number('seats', { format: 'integer' }).configure(() => ({ decimals: 2, max: 50 }))
    fields
      .number('seats')
      .configure({ format: 'integer' })
      // @ts-expect-error a whole number has no fraction digits
      .configure(() => ({ decimals: 2 }))
  })

  test('refuse decimals in the options with the integer format', () => {
    // @ts-expect-error a whole number has no fraction digits
    fields.number('seats', { format: 'integer' }).configure({ decimals: 2 })
  })

  test('refuse currency and minorUnits in the options with another format', () => {
    // @ts-expect-error currency applies only to the currency format
    fields.number('price').configure({ currency: 'USD' })
    // @ts-expect-error minorUnits applies only to the currency format
    fields.number('price', { format: 'percent' }).configure({ minorUnits: true })
  })

  test('refuse currency and minorUnits from a callback with another format', () => {
    // @ts-expect-error currency applies only to the currency format
    fields.number('price').configure(() => ({ currency: 'USD' }))
    // @ts-expect-error minorUnits applies only to the currency format
    fields.number('price').configure(() => ({ minorUnits: true }))
    // @ts-expect-error currency applies only to the currency format
    fields.number('price').configure(() => ({ currency: 'USD', max: 3 }))
    // @ts-expect-error minorUnits applies only to the currency format
    fields.number('price', { format: 'percent' }).configure(() => ({ minorUnits: true, max: 1 }))
  })

  test('accept a tone from a callback', ({ expectTypeOf }) => {
    const field = fields
      .number('stock')
      .configure((row: { stock: number }) => ({ tone: row.stock < 10 ? 'warning' : 'neutral' }))

    expectTypeOf(field).toEqualTypeOf<NumberFieldBuilder<'stock', { stock: number }, undefined>>()
    fields
      .number('balance', { format: 'currency', currency: 'USD' })
      .configure((row: { balance: number }) => ({ tone: row.balance < 0 ? 'danger' : 'success' }))
  })

  test('refuse a tone from a callback with the identifier format', () => {
    // @ts-expect-error a code that names a record has no good or bad meaning
    fields.number('orderNumber', { format: 'identifier' }).configure(() => ({ tone: 'warning' }))
  })

  test('refuse format from a callback', () => {
    fields.number('price').configure(() => ({ decimals: 2 }))
    // @ts-expect-error format is set only on the field
    fields.number('price').configure(() => ({ format: 'percent' }))
    // @ts-expect-error format is set only on the field
    fields.number('price').configure(() => ({ format: 'percent', max: 3 }))
  })

  test('send the value of a record with options as { value, ...options }', ({ expectTypeOf }) => {
    expectTypeOf<NumberRecordValue<undefined>>().toEqualTypeOf<{
      value: number
      decimals?: number
      min?: number
      max?: number
      step?: number
      allowOutOfRange?: boolean
      tone?: Tone
      prefix?: string
      suffix?: string
    }>()
    expectTypeOf<NumberRecordValue<'currency'>>().toEqualTypeOf<{
      value: number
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
    expectTypeOf<NumberRecordValue>().toEqualTypeOf<
      | NumberRecordValue<undefined>
      | NumberRecordValue<'integer'>
      | NumberRecordValue<'identifier'>
      | NumberRecordValue<'percent'>
      | NumberRecordValue<'currency'>
      | NumberRecordValue<'unit'>
      | NumberRecordValue<'fileSize'>
      | NumberRecordValue<'duration'>
      | NumberRecordValue<'rank'>
    >()

    const money: NumberRecordValue<'currency'> = { value: 1200, currency: 'USD' }
    // @ts-expect-error the value of a number field is a number
    const notNumber: NumberRecordValue<'currency'> = { value: '1200', currency: 'USD' }
    // @ts-expect-error the options travel with the value of the record
    const noValue: NumberRecordValue<'currency'> = { currency: 'USD' }
    void money
    void notNumber
    void noValue
  })

  test('give the value of a record only the options of its format', () => {
    // @ts-expect-error currency applies only to the currency format
    const share: NumberRecordValue<'percent'> = { value: 0.4, currency: 'USD' }
    // @ts-expect-error a duration rounds to a whole unit, so it has no fraction digits
    const call: NumberRecordValue<'duration'> = { value: 90, decimals: 2 }
    // @ts-expect-error a file size edits in kilobyte, megabyte, gigabyte or terabyte
    const upload: NumberRecordValue<'fileSize'> = { value: 5e6, inputUnit: 'hour' }
    void share
    void call
    void upload
  })
})
