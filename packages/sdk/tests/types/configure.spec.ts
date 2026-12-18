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
  test('allow a configure callback to set a tone per record', ({ expectTypeOf }) => {
    expectTypeOf<TextFieldRecordOptions>().toEqualTypeOf<{ tone?: Tone | undefined }>()
    expectTypeOf<TextFieldConfigureCallback<{ status: string }>>().toEqualTypeOf<
      (row: { status: string }) => TextFieldRecordOptions
    >()
  })

  test('infer the field’s row type from the configure callback', ({ expectTypeOf }) => {
    type Order = { status: string }
    const field = fields
      .text('status', { summaryVariant: 'badge' })
      .configure((row: Order) => ({ tone: row.status === 'paid' ? 'success' : 'neutral' }))

    expectTypeOf(field).toEqualTypeOf<TextFieldBuilder<'status', Order>>()
  })

  test('intersect the row types required by two callbacks', ({ expectTypeOf }) => {
    type Order = { status: string }
    type Payment = { isRefunded: boolean }
    const field = fields
      .text('status')
      .configure((row: Order) => ({ tone: row.status === 'paid' ? 'success' : undefined }))
      .configure((row: Payment) => ({ tone: row.isRefunded ? 'warning' : undefined }))

    expectTypeOf(field).toEqualTypeOf<TextFieldBuilder<'status', Order & Payment>>()
  })

  test('preserve the inferred row type when configure receives an options object', ({
    expectTypeOf,
  }) => {
    type Order = { status: string }
    const field = fields
      .text('status')
      .configure((row: Order) => ({ tone: row.status === 'paid' ? 'success' : undefined }))
      .configure({ summaryVariant: 'badge' })

    expectTypeOf(field).toEqualTypeOf<TextFieldBuilder<'status', Order>>()
  })

  test('reject unregistered tones returned by a callback', () => {
    void (() => {
      // @ts-expect-error 'brand' is not a tone until an app merges it into Tones
      fields.text('status').configure(() => ({ tone: 'brand' }))
    })
  })

  test('reject unsupported text field options returned by a callback', () => {
    void (() => {
      // @ts-expect-error a text field has no option color
      fields.text('status').configure(() => ({ color: 'red' }))
      // @ts-expect-error a text field has no option color
      fields.text('status').configure(() => ({ tone: 'success', color: 'red' }))
    })
  })

  test('represent a value with a per-record tone as { value, tone }', ({ expectTypeOf }) => {
    expectTypeOf<TextRecordValue>().toEqualTypeOf<{ value: string; tone: Tone }>()

    // @ts-expect-error the value of a text field is a string
    const notString: TextRecordValue = { value: 3, tone: 'success' }
    // @ts-expect-error the wrapped value must include the tone returned by the callback
    const noTone: TextRecordValue = { value: 'Paid' }
    void notString
    void noTone
  })
})

test.group('Types | configure | number', () => {
  test('restrict per-record options to the field’s format', ({ expectTypeOf }) => {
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

  test('accept prefix and suffix in configure', ({ expectTypeOf }) => {
    type Exercise = { setCount: number }
    const field = fields
      .number('setCount', { suffix: 'sets' })
      .configure({ prefix: 'approx.' })
      .configure((row: Exercise) => ({ suffix: row.setCount === 1 ? 'set' : 'sets' }))

    expectTypeOf(field).toEqualTypeOf<NumberFieldBuilder<'setCount', Exercise>>()
    void (() => {
      // @ts-expect-error a suffix is text
      fields.number('setCount').configure(() => ({ suffix: 1 }))
    })
  })

  test('infer the field’s row type from the configure callback', ({ expectTypeOf }) => {
    type Product = { stock: number }
    const field = fields
      .number('stock')
      .configure((row: Product) => ({ max: row.stock > 10 ? 100 : 10 }))

    expectTypeOf(field).toEqualTypeOf<NumberFieldBuilder<'stock', Product>>()
  })

  test('intersect callback row types while preserving the format', ({ expectTypeOf }) => {
    type Product = { currency: string }
    type Store = { usingMinorUnits: boolean }
    const field = fields
      .number('price', { format: 'currency' })
      .configure((row: Product) => ({ currency: row.currency }))
      .configure((row: Store) => ({ minorUnits: row.usingMinorUnits }))

    expectTypeOf(field).toEqualTypeOf<NumberFieldBuilder<'price', Product & Store, 'currency'>>()
  })

  test('preserve the format when configure omits it', ({ expectTypeOf }) => {
    const field = fields.number('seats', { format: 'integer' }).configure({ max: 50 })

    expectTypeOf(field).toEqualTypeOf<NumberFieldBuilder<'seats', unknown, 'integer'>>()
  })

  test('update the format type when configure switches formats', ({ expectTypeOf }) => {
    const field = fields.number('price').configure({ format: 'currency', currency: 'EUR' })

    expectTypeOf(field).toEqualTypeOf<NumberFieldBuilder<'price', unknown, 'currency'>>()
  })

  test('accept currency and minorUnits from currency callbacks', () => {
    fields
      .number('price', { format: 'currency' })
      .configure((row: { currency: string }) => ({ currency: row.currency, minorUnits: true }))
  })

  test('accept unit from measurement callbacks', ({ expectTypeOf }) => {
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

    fields.number('speed', { format: 'unit' }).configure((row: { usingMetricUnits: boolean }) => ({
      unit: row.usingMetricUnits ? ('kilometer-per-hour' as const) : ('mile-per-hour' as const),
    }))
  })

  test('reject unsupported unit names returned by a callback', () => {
    void (() => {
      // @ts-expect-error 'kgs' is not a unit of Intl.NumberFormat
      fields.number('weight', { format: 'unit' }).configure(() => ({ unit: 'kgs' }))
      fields
        .number('weight', { format: 'unit' })
        // @ts-expect-error the unit must be a supported name, not an arbitrary string
        .configure((row: { unit: string }) => ({ unit: row.unit }))
    })
  })

  test('reject unit from callbacks for other formats', () => {
    void (() => {
      // @ts-expect-error unit applies only to the unit format
      fields.number('weight').configure(() => ({ unit: 'kilogram' }))
      fields
        .number('weight', { format: 'currency' })
        // @ts-expect-error unit applies only to the unit format
        .configure(() => ({ unit: 'kilogram', max: 3 }))
    })
  })

  test('accept binary and inputUnit from file size callbacks', () => {
    fields
      .number('size', { format: 'fileSize' })
      .configure((row: { usingBinaryUnits: boolean }) => ({
        binary: row.usingBinaryUnits,
        inputUnit: 'gigabyte',
      }))
  })

  test('reject file size options on other formats', () => {
    void (() => {
      // @ts-expect-error binary applies only to the fileSize format
      fields.number('size').configure({ binary: true })
      // @ts-expect-error inputUnit applies only to the fileSize and duration formats
      fields.number('size', { format: 'percent' }).configure({ inputUnit: 'megabyte' })
    })
  })

  test('reject file size options from callbacks for other formats', () => {
    void (() => {
      // @ts-expect-error binary applies only to the fileSize format
      fields.number('size').configure(() => ({ binary: true }))
      // @ts-expect-error inputUnit applies only to the fileSize and duration formats
      fields.number('size').configure(() => ({ inputUnit: 'megabyte' }))
      // @ts-expect-error binary applies only to the fileSize format
      fields.number('size', { format: 'currency' }).configure(() => ({ binary: true, max: 3 }))
    })
  })

  test('accept storedUnit and inputUnit from duration callbacks', () => {
    fields
      .number('callLength', { format: 'duration' })
      .configure((row: { isStoredInMilliseconds: boolean }) => ({
        storedUnit: row.isStoredInMilliseconds ? 'millisecond' : 'second',
        inputUnit: 'hour',
      }))
  })

  test('reject decimals and unsupported units in duration callbacks', () => {
    void (() => {
      // @ts-expect-error durations use whole stored units and do not accept decimals
      fields.number('callLength', { format: 'duration' }).configure(() => ({ decimals: 2 }))
      // @ts-expect-error duration inputs support seconds, minutes, hours and days
      fields.number('callLength', { format: 'duration' }).configure(() => ({ inputUnit: 'week' }))
      fields
        .number('callLength', { format: 'duration' })
        // @ts-expect-error duration inputs support seconds, minutes, hours and days
        .configure(() => ({ inputUnit: 'megabyte' }))
    })
  })

  test('reject duration options on other formats', () => {
    void (() => {
      // @ts-expect-error storedUnit applies only to the duration format
      fields.number('callLength').configure({ storedUnit: 'millisecond' })
      // @ts-expect-error inputUnit applies only to the fileSize and duration formats
      fields.number('callLength', { format: 'percent' }).configure({ inputUnit: 'hour' })
    })
  })

  test('reject duration options from callbacks for other formats', () => {
    void (() => {
      // @ts-expect-error storedUnit applies only to the duration format
      fields.number('callLength').configure(() => ({ storedUnit: 'second' }))
      // @ts-expect-error inputUnit applies only to the fileSize and duration formats
      fields.number('callLength').configure(() => ({ inputUnit: 'minute' }))
      const money = fields.number('callLength', { format: 'currency' })
      // @ts-expect-error storedUnit applies only to the duration format
      money.configure(() => ({ storedUnit: 'second', max: 3 }))
    })
  })

  test('reject decimals in integer callbacks', () => {
    fields.number('seats', { format: 'integer' }).configure(() => ({ max: 50 }))
    void (() => {
      // @ts-expect-error a whole number has no fraction digits
      fields.number('seats', { format: 'integer' }).configure(() => ({ decimals: 2, max: 50 }))
      fields
        .number('seats')
        .configure({ format: 'integer' })
        // @ts-expect-error a whole number has no fraction digits
        .configure(() => ({ decimals: 2 }))
    })
  })

  test('reject decimals in integer options', () => {
    void (() => {
      // @ts-expect-error a whole number has no fraction digits
      fields.number('seats', { format: 'integer' }).configure({ decimals: 2 })
    })
  })

  test('reject currency options on other formats', () => {
    void (() => {
      // @ts-expect-error currency applies only to the currency format
      fields.number('price').configure({ currency: 'USD' })
      // @ts-expect-error minorUnits applies only to the currency format
      fields.number('price', { format: 'percent' }).configure({ minorUnits: true })
    })
  })

  test('reject currency options from callbacks for other formats', () => {
    void (() => {
      // @ts-expect-error currency applies only to the currency format
      fields.number('price').configure(() => ({ currency: 'USD' }))
      // @ts-expect-error minorUnits applies only to the currency format
      fields.number('price').configure(() => ({ minorUnits: true }))
      // @ts-expect-error currency applies only to the currency format
      fields.number('price').configure(() => ({ currency: 'USD', max: 3 }))
      // @ts-expect-error minorUnits applies only to the currency format
      fields.number('price', { format: 'percent' }).configure(() => ({ minorUnits: true, max: 1 }))
    })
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

  test('reject tone in identifier callbacks', () => {
    void (() => {
      // @ts-expect-error identifier fields do not support tones
      fields.number('orderNumber', { format: 'identifier' }).configure(() => ({ tone: 'warning' }))
    })
  })

  test('prevent callbacks from changing the field format', () => {
    fields.number('price').configure(() => ({ decimals: 2 }))
    void (() => {
      // @ts-expect-error format is set only on the field
      fields.number('price').configure(() => ({ format: 'percent' }))
      // @ts-expect-error format is set only on the field
      fields.number('price').configure(() => ({ format: 'percent', max: 3 }))
    })
  })

  test('represent a value with per-record overrides as { value, ...options }', ({
    expectTypeOf,
  }) => {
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
    // @ts-expect-error record options belong alongside the value
    const noValue: NumberRecordValue<'currency'> = { currency: 'USD' }
    void money
    void notNumber
    void noValue
  })

  test('limit record overrides to options for the current format', () => {
    // @ts-expect-error currency applies only to the currency format
    const share: NumberRecordValue<'percent'> = { value: 0.4, currency: 'USD' }
    // @ts-expect-error durations use whole stored units and do not accept decimals
    const callDuration: NumberRecordValue<'duration'> = { value: 90, decimals: 2 }
    // @ts-expect-error file size inputs support kilobytes, megabytes, gigabytes and terabytes
    const upload: NumberRecordValue<'fileSize'> = { value: 5e6, inputUnit: 'hour' }
    void share
    void callDuration
    void upload
  })
})
