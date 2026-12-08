/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'
import type { NumberField } from '@usebacklit/protocol'

import { collectDefects } from '../helpers/defects.ts'
import {
  fields,
  NODE_FOR,
  VALUE_FOR,
  type FieldBuilderContract,
  type NumberFieldBuilder,
} from '../../src/main.ts'

test.group('Field | number | node', () => {
  test('produce a node with each option of the field', ({ assert }) => {
    const node = fields
      .number('stock', {
        label: 'Stock',
        description: 'Units in the warehouse',
        decimals: 2,
        min: 0,
        max: 500,
        step: 5,
        allowOutOfRange: true,
      })
      [NODE_FOR]({ role: 'input' })

    assert.deepEqual(node, {
      kind: 'number',
      name: 'stock',
      label: 'Stock',
      description: 'Units in the warehouse',
      decimals: 2,
      min: 0,
      max: 500,
      step: 5,
      allowOutOfRange: true,
      role: 'input',
      variant: 'input',
    })
  })

  test('carry the integer format on the node', ({ assert }) => {
    const node = fields
      .number('seats', { label: 'Seats', format: 'integer' })
      [NODE_FOR]({ role: 'summary' })

    assert.deepEqual(node, {
      kind: 'number',
      name: 'seats',
      label: 'Seats',
      format: 'integer',
      role: 'summary',
      variant: 'plain',
    })
  })

  test('carry the identifier format on the node', ({ assert }) => {
    const node = fields
      .number('orderId', { label: 'Order', format: 'identifier' })
      [NODE_FOR]({ role: 'detail' })

    assert.deepEqual(node, {
      kind: 'number',
      name: 'orderId',
      label: 'Order',
      format: 'identifier',
      role: 'detail',
      variant: 'plain',
    })
  })

  test('carry the percent format on the node', ({ assert }) => {
    const node = fields
      .number('discount', { label: 'Discount', format: 'percent', max: 1 })
      [NODE_FOR]({ role: 'summary' })

    assert.deepEqual(node, {
      kind: 'number',
      name: 'discount',
      label: 'Discount',
      format: 'percent',
      max: 1,
      role: 'summary',
      variant: 'plain',
    })
  })

  test('carry the currency format and its options on the node', ({ assert }) => {
    const node = fields
      .number('price', { label: 'Price', format: 'currency', currency: 'USD', minorUnits: true })
      [NODE_FOR]({ role: 'summary' })

    assert.deepEqual(node, {
      kind: 'number',
      name: 'price',
      label: 'Price',
      format: 'currency',
      currency: 'USD',
      minorUnits: true,
      role: 'summary',
      variant: 'plain',
    })
  })

  test('keep the format when configure gives other options', ({ assert }) => {
    const node = fields
      .number('seats', { format: 'integer' })
      .configure({ max: 50 })
      [NODE_FOR]({ role: 'input' })

    assert.equal(node.format, 'integer')
    assert.equal(node.max, 50)
  })

  test('use the default variant {variant} of the {role} role')
    .with([
      { role: 'summary', variant: 'plain' },
      { role: 'detail', variant: 'plain' },
      { role: 'input', variant: 'input' },
    ] as const)
    .run(({ assert }, { role, variant }) => {
      assert.deepEqual(fields.number('stock')[NODE_FOR]({ role }), {
        kind: 'number',
        name: 'stock',
        label: '',
        role,
        variant,
      })
    })
})

test.group('Field | number | value', () => {
  test('normalize the {label} to {expected} in the {role} role')
    .with([
      { label: 'integer', raw: 42, expected: 42, role: 'summary' },
      { label: 'negative float', raw: -3.5, expected: -3.5, role: 'detail' },
      { label: 'zero', raw: 0, expected: 0, role: 'input' },
      { label: 'safe bigint', raw: 9007199254740991n, expected: 9007199254740991, role: 'summary' },
      { label: 'string of a number', raw: '12.75', expected: 12.75, role: 'detail' },
      { label: 'string of a number', raw: ' 8 ', expected: 8, role: 'input' },
      { label: 'null', raw: null, expected: null, role: 'summary' },
      { label: 'null', raw: null, expected: null, role: 'input' },
      { label: 'undefined', raw: undefined, expected: null, role: 'input' },
    ] as const)
    .run(({ assert }, { raw, expected, role }) => {
      const field = fields.number('stock')
      const { report, reasons } = collectDefects()

      assert.strictEqual(
        field[VALUE_FOR]({ stock: raw }, field[NODE_FOR]({ role }), report),
        expected
      )
      assert.deepEqual(reasons, [])
    })

  test('report a value that is not a number: {reason}')
    .with([
      { raw: 9007199254740993n, reason: 'expected a number, got 9007199254740993' },
      { raw: 'many', reason: 'expected a number, got "many"' },
      { raw: '', reason: 'expected a number, got ""' },
      { raw: true, reason: 'expected a number, got true' },
      { raw: { amount: 1 }, reason: 'expected a number, got {"amount":1}' },
      { raw: [1], reason: 'expected a number, got [1]' },
      { raw: Number.NaN, reason: 'expected a number, got NaN' },
      { raw: Number.POSITIVE_INFINITY, reason: 'expected a number, got Infinity' },
    ])
    .run(({ assert }, { raw, reason }) => {
      const field = fields.number('stock')
      const node = field[NODE_FOR]({ role: 'summary' })
      const { report, reasons } = collectDefects()

      assert.isUndefined(field[VALUE_FOR]({ stock: raw }, node, report))
      assert.deepEqual(reasons, [reason])
    })

  test('report the string of digits {raw} of the {format} format in the {role} role')
    .with([
      {
        raw: '000123',
        format: 'identifier',
        role: 'summary',
        reason:
          'cannot hold "000123" exactly as a number, because the number is 123. ' +
          'Use fields.text for this value',
      },
      {
        raw: '000123',
        format: undefined,
        role: 'input',
        reason:
          'cannot hold "000123" exactly as a number, because the number is 123. ' +
          'Use fields.text for this value',
      },
      {
        raw: '000123',
        format: 'percent',
        role: 'detail',
        reason:
          'cannot hold "000123" exactly as a number, because the number is 123. ' +
          'Use fields.text for this value',
      },
      {
        raw: '1234567890123456789',
        format: 'identifier',
        role: 'detail',
        reason:
          'cannot hold "1234567890123456789" exactly as a number, because its size is ' +
          'above 9007199254740991. Use fields.text for this value',
      },
      {
        raw: '1234567890123456789',
        format: 'integer',
        role: 'summary',
        reason:
          'cannot hold "1234567890123456789" exactly as a number, because its size is ' +
          'above 9007199254740991. Use fields.text for this value',
      },
      {
        raw: '9007199254740992',
        format: 'identifier',
        role: 'input',
        reason:
          'cannot hold "9007199254740992" exactly as a number, because its size is ' +
          'above 9007199254740991. Use fields.text for this value',
      },
    ] as const)
    .run(({ assert }, { raw, format, role, reason }) => {
      const field = fields.number('orderId', { format })
      const { report, reasons } = collectDefects()

      assert.isUndefined(field[VALUE_FOR]({ orderId: raw }, field[NODE_FOR]({ role }), report))
      assert.deepEqual(reasons, [reason])
    })

  test('read the string {raw} of an identifier as {expected}')
    .with([
      { raw: '104213', expected: 104213 },
      { raw: '1.50', expected: 1.5 },
      { raw: '0', expected: 0 },
      { raw: '9007199254740991', expected: 9007199254740991 },
    ])
    .run(({ assert }, { raw, expected }) => {
      const field = fields.number('orderId', { format: 'identifier' })
      const { report, reasons } = collectDefects()

      assert.strictEqual(
        field[VALUE_FOR]({ orderId: raw }, field[NODE_FOR]({ role: 'summary' }), report),
        expected
      )
      assert.deepEqual(reasons, [])
    })

  test('report a missing key as a defect in the {role} role')
    .with(['summary', 'detail'] as const)
    .run(({ assert }, role) => {
      const field = fields.number('stock')
      const { report, reasons } = collectDefects()

      assert.isUndefined(field[VALUE_FOR]({}, field[NODE_FOR]({ role }), report))
      assert.deepEqual(reasons, ['the field is missing from the record'])
    })

  test('normalize a missing key to null in the input role', ({ assert }) => {
    const field = fields.number('stock')
    const { report, reasons } = collectDefects()

    assert.isNull(field[VALUE_FOR]({}, field[NODE_FOR]({ role: 'input' }), report))
    assert.deepEqual(reasons, [])
  })
})

test.group('Field | number | configure callbacks', () => {
  test('wrap the value with the options of the record in the {role} role')
    .with(['summary', 'detail', 'input'] as const)
    .run(({ assert }, role) => {
      const field = fields
        .number('price')
        .configure((row: { price: number; precise: boolean }) => ({
          decimals: row.precise ? 3 : 1,
          max: 100,
        }))
      const node = field[NODE_FOR]({ role })
      const { report } = collectDefects()

      assert.deepEqual(field[VALUE_FOR]({ price: 12.5, precise: true }, node, report), {
        value: 12.5,
        decimals: 3,
        max: 100,
      })
    })

  test('keep the plain number when a callback returns no option', ({ assert }) => {
    const field = fields.number('price').configure(() => ({ decimals: undefined }))
    const node = field[NODE_FOR]({ role: 'summary' })
    const { report } = collectDefects()

    assert.strictEqual(field[VALUE_FOR]({ price: 12.5 }, node, report), 12.5)
  })

  test('keep null when the value is null even if a callback returns an option', ({ assert }) => {
    const field = fields.number('price').configure(() => ({ decimals: 2 }))
    const node = field[NODE_FOR]({ role: 'summary' })
    const { report } = collectDefects()

    assert.isNull(field[VALUE_FOR]({ price: null }, node, report))
  })

  test('merge the callbacks in order so a later callback wins', ({ assert }) => {
    const field = fields
      .number('price')
      .configure(() => ({ decimals: 1, min: 0 }))
      .configure(() => ({ decimals: 2 }))
    const node = field[NODE_FOR]({ role: 'summary' })
    const { report } = collectDefects()

    assert.deepEqual(field[VALUE_FOR]({ price: 4 }, node, report), {
      value: 4,
      decimals: 2,
      min: 0,
    })
  })

  test('keep the options of the field on the node, not on the value', ({ assert }) => {
    const field = fields.number('price', { decimals: 2 })
    const node = field[NODE_FOR]({ role: 'summary' })
    const { report } = collectDefects()

    assert.equal(node.decimals, 2)
    assert.strictEqual(field[VALUE_FOR]({ price: 4 }, node, report), 4)
  })
})

test.group('Field | number | currency', () => {
  test('send a plain number when the currency is on the field', ({ assert }) => {
    const field = fields.number('price', { format: 'currency', currency: 'USD' })
    const node = field[NODE_FOR]({ role: 'summary' })
    const { report, reasons } = collectDefects()

    assert.strictEqual(field[VALUE_FOR]({ price: 1200 }, node, report), 1200)
    assert.deepEqual(reasons, [])
  })

  test('send the currency of the record with the value in the {role} role')
    .with(['summary', 'detail', 'input'] as const)
    .run(({ assert }, role) => {
      const field = fields
        .number('price', { format: 'currency' })
        .configure((row: { price: number; currency: string }) => ({ currency: row.currency }))
      const node = field[NODE_FOR]({ role })
      const { report, reasons } = collectDefects()

      assert.deepEqual(field[VALUE_FOR]({ price: 940, currency: 'EUR' }, node, report), {
        value: 940,
        currency: 'EUR',
      })
      assert.deepEqual(reasons, [])
    })

  test('prefer the currency of the record over the currency of the field', ({ assert }) => {
    const field = fields
      .number('price', { format: 'currency', currency: 'USD' })
      .configure(() => ({ currency: 'JPY' }))
    const node = field[NODE_FOR]({ role: 'summary' })
    const { report } = collectDefects()

    assert.deepEqual(field[VALUE_FOR]({ price: 15800 }, node, report), {
      value: 15800,
      currency: 'JPY',
    })
  })

  test('send null and report a defect for money with no currency in the {role} role')
    .with(['summary', 'detail', 'input'] as const)
    .run(({ assert }, role) => {
      const field = fields
        .number('price', { format: 'currency' })
        .configure((row: { price: number; currency?: string }) => ({ currency: row.currency }))
      const node = field[NODE_FOR]({ role })
      const { report, reasons } = collectDefects()

      assert.isNull(field[VALUE_FOR]({ price: 1200 }, node, report))
      assert.deepEqual(reasons, ['money has no currency'])
    })

  test('send null and report a defect for the currency code {currency}')
    .with([{ currency: 'US' }, { currency: 'USDX' }, { currency: 'U$D' }, { currency: '' }])
    .run(({ assert }, { currency }) => {
      const field = fields.number('price', { format: 'currency', currency })
      const node = field[NODE_FOR]({ role: 'summary' })
      const { report, reasons } = collectDefects()

      assert.isNull(field[VALUE_FOR]({ price: 1200 }, node, report))
      assert.deepEqual(reasons, [
        `expected a currency code of three letters, got ${JSON.stringify(currency)}`,
      ])
    })

  test('send null and report a defect for a code of the record that is not three letters', ({
    assert,
  }) => {
    const field = fields
      .number('price', { format: 'currency', currency: 'USD' })
      .configure(() => ({ currency: 'US' }))
    const node = field[NODE_FOR]({ role: 'detail' })
    const { report, reasons } = collectDefects()

    assert.isNull(field[VALUE_FOR]({ price: 1200 }, node, report))
    assert.deepEqual(reasons, ['expected a currency code of three letters, got "US"'])
  })

  test('pass a code of three letters that Intl does not know', ({ assert }) => {
    const field = fields.number('price', { format: 'currency', currency: 'USX' })
    const node = field[NODE_FOR]({ role: 'summary' })
    const { report, reasons } = collectDefects()

    assert.strictEqual(field[VALUE_FOR]({ price: 1 }, node, report), 1)
    assert.deepEqual(reasons, [])
  })

  test('send null with no defect when money with no currency has no value', ({ assert }) => {
    const field = fields.number('price', { format: 'currency' })
    const node = field[NODE_FOR]({ role: 'input' })
    const { report, reasons } = collectDefects()

    assert.isNull(field[VALUE_FOR]({}, node, report))
    assert.deepEqual(reasons, [])
  })

  test('send the value in the stored unit with minorUnits', ({ assert }) => {
    const field = fields.number('price', { format: 'currency', currency: 'USD', minorUnits: true })
    const node = field[NODE_FOR]({ role: 'input' })
    const { report } = collectDefects()

    assert.strictEqual(field[VALUE_FOR]({ price: 120050 }, node, report), 120050)
  })
})

test.group('Field | number | types', () => {
  test('preserve the field name as a literal', ({ expectTypeOf }) => {
    expectTypeOf(fields.number('stock')).toEqualTypeOf<NumberFieldBuilder<'stock'>>()
  })

  test('emit a node assignable to the protocol type', ({ expectTypeOf }) => {
    expectTypeOf(fields.number('stock')[NODE_FOR]({ role: 'summary' })).toExtend<NumberField>()
  })

  test('accept the rows of the field in VALUE_FOR, and refuse other rows', () => {
    type Product = { stock: number }
    const field: FieldBuilderContract<'stock', number, Product> = fields
      .number('stock')
      .configure((row: Product) => ({ max: row.stock > 10 ? 100 : 10 }))
    const node = field[NODE_FOR]({ role: 'summary' })
    const { report } = collectDefects()

    field[VALUE_FOR]({ stock: 4 }, node, report)
    // @ts-expect-error a customer is not the row of this field
    field[VALUE_FOR]({ name: 'Ada' }, node, report)
  })

  test('reject a variant outside the allowed union', () => {
    // @ts-expect-error 'badge' is not a Summary role variant of a number field
    fields.number('stock', { summaryVariant: 'badge' })
    // @ts-expect-error 'compact' is not a Detail role variant of a number field
    fields.number('stock', { detailVariant: 'compact' })
    // @ts-expect-error 'textarea' is not an Input role variant of a number field
    fields.number('stock', { inputVariant: 'textarea' })
  })

  test('refuse format from a configure callback', () => {
    fields.number('price').configure(() => ({ decimals: 2 }))
    // @ts-expect-error format is set only on the field
    fields.number('price').configure(() => ({ format: 'percent' }))
  })

  test('accept currency and minorUnits with the currency format', ({ expectTypeOf }) => {
    const field = fields.number('price', { format: 'currency', currency: 'USD', minorUnits: true })
    expectTypeOf(field).toEqualTypeOf<NumberFieldBuilder<'price', unknown, 'currency'>>()

    fields
      .number('price', { format: 'currency' })
      .configure((row: { currency: string }) => ({ currency: row.currency, minorUnits: true }))
    fields.number('price').configure({ format: 'currency', currency: 'EUR' })
  })

  test('refuse currency and minorUnits with another format in the options', () => {
    // @ts-expect-error currency applies only to the currency format
    fields.number('price', { currency: 'USD' })
    // @ts-expect-error minorUnits applies only to the currency format
    fields.number('price', { minorUnits: true })
    // @ts-expect-error currency applies only to the currency format
    fields.number('price').configure({ currency: 'USD' })
  })

  test('refuse currency and minorUnits with another format in a configure callback', () => {
    // @ts-expect-error currency applies only to the currency format
    fields.number('price').configure(() => ({ currency: 'USD' }))
    // @ts-expect-error minorUnits applies only to the currency format
    fields.number('price').configure(() => ({ minorUnits: true }))
  })

  test('refuse decimals with the integer format in the options', () => {
    fields.number('seats', { format: 'integer', max: 50 })
    // @ts-expect-error a whole number has no fraction digits
    fields.number('seats', { format: 'integer', decimals: 2 })
    // @ts-expect-error a whole number has no fraction digits
    fields.number('seats', { format: 'integer' }).configure({ decimals: 2 })
  })

  test('refuse decimals with the integer format in a configure callback', () => {
    fields.number('seats', { format: 'integer' }).configure(() => ({ max: 50 }))
    // @ts-expect-error a whole number has no fraction digits
    fields.number('seats', { format: 'integer' }).configure(() => ({ decimals: 2, max: 50 }))
    fields
      .number('seats')
      .configure({ format: 'integer' })
      // @ts-expect-error a whole number has no fraction digits
      .configure(() => ({ decimals: 2 }))
  })
})

test.group('Field | number | clone', () => {
  test('copy the full configuration and callbacks', ({ assert }) => {
    const source = fields
      .number('price', { label: 'Price', decimals: 2 })
      .configure(() => ({ max: 10 }))
    const copy = source.clone()
    const node = copy[NODE_FOR]({ role: 'summary' })
    const { report } = collectDefects()

    assert.deepEqual(node, source[NODE_FOR]({ role: 'summary' }))
    assert.deepEqual(copy[VALUE_FOR]({ price: 4 }, node, report), { value: 4, max: 10 })
  })

  test('detach the configured copy from the source', ({ assert }) => {
    const source = fields.number('price', { decimals: 1 })
    const copy = source.configure({ decimals: 3 }).configure(() => ({ max: 9 }))
    const sourceNode = source[NODE_FOR]({ role: 'summary' })
    const copyNode = copy[NODE_FOR]({ role: 'summary' })
    const { report } = collectDefects()

    assert.equal(sourceNode.decimals, 1)
    assert.equal(copyNode.decimals, 3)
    assert.strictEqual(source[VALUE_FOR]({ price: 4 }, sourceNode, report), 4)
    assert.deepEqual(copy[VALUE_FOR]({ price: 4 }, copyNode, report), { value: 4, max: 9 })
  })
})
