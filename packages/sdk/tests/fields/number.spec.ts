/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'
import type { NumberField } from '@backlit/contract'

import { TO_NODE, VALUE_FOR } from '../../src/symbols.ts'
import { fields, type NumberFieldBuilder } from '../../src/builders/fields/main.ts'

/** Collects the defects a value build reports, in place of the value. */
function collect() {
  const defects: string[] = []
  const report = (message: string) => {
    defects.push(message)
    return undefined
  }
  return { defects, report }
}

test.group('Field | number | node', () => {
  test('produce a node with every option set', ({ assert }) => {
    const node = fields
      .number('balance', {
        label: 'Balance',
        format: 'currency',
        currency: 'USD',
        step: 5,
      })
      [TO_NODE]()

    assert.deepEqual(node, {
      kind: 'number',
      name: 'balance',
      label: 'Balance',
      format: 'currency',
      currency: 'USD',
      step: 5,
    })
  })

  test('produce a node with a display variant and pinned decimals', ({ assert }) => {
    const node = fields
      .number('revenue', {
        label: 'Revenue',
        format: 'currency',
        currency: 'USD',
        displayVariant: 'compact',
        decimals: 0,
      })
      [TO_NODE]()

    assert.deepEqual(node, {
      kind: 'number',
      name: 'revenue',
      label: 'Revenue',
      format: 'currency',
      currency: 'USD',
      displayVariant: 'compact',
      decimals: 0,
    })
  })

  test('produce a progress node with a static total', ({ assert }) => {
    const node = fields.number('sent', { label: 'Sent', format: 'progress', max: 100 })[TO_NODE]()

    assert.deepEqual(node, {
      kind: 'number',
      name: 'sent',
      label: 'Sent',
      format: 'progress',
      max: 100,
    })
  })

  test('default the label to an empty string', ({ assert }) => {
    assert.deepEqual(fields.number('age')[TO_NODE](), { kind: 'number', name: 'age', label: '' })
  })

  test('omit optionals that were never set', ({ assert }) => {
    const node = fields.number('age', { label: 'Age' })[TO_NODE]()

    assert.notProperty(node, 'format')
    assert.notProperty(node, 'displayVariant')
    assert.notProperty(node, 'step')
  })
})

test.group('Field | number | value', () => {
  test('carry a per-record currency code beside the amount', ({ assert }) => {
    const price = fields
      .number('price', { format: 'currency' })
      .configure((row: { price: string; currency: string }) => ({ currency: row.currency }))
    const { defects, report } = collect()

    const value = price[VALUE_FOR]({ price: '53.98', currency: 'BRL' }, price[TO_NODE](), report)

    assert.deepEqual(value, { value: 53.98, currency: 'BRL' })
    assert.deepEqual(defects, [])
  })

  test('carry a per-record total beside the count', ({ assert }) => {
    const sent = fields
      .number('sent', { format: 'progress' })
      .configure((row: { sent: number; total: number }) => ({ max: row.total }))
    const { defects, report } = collect()

    const value = sent[VALUE_FOR]({ sent: 4200, total: 12480 }, sent[TO_NODE](), report)

    assert.deepEqual(value, { value: 4200, max: 12480 })
    assert.deepEqual(defects, [])
  })

  test('keep the value a plain number when the option is static', ({ assert }) => {
    const sent = fields.number('sent', { format: 'progress', max: 100 })
    const { report } = collect()

    assert.equal(sent[VALUE_FOR]({ sent: 42 }, sent[TO_NODE](), report), 42)
  })

  test('report a per-record option for a format the field does not declare', ({ assert }) => {
    const price = fields
      .number('price', { format: 'progress' })
      .configure((row: { price: number; currency: string }) => ({ currency: row.currency }) as {})
    const { defects, report } = collect()

    const value = price[VALUE_FOR]({ price: 1, currency: 'BRL' }, price[TO_NODE](), report)

    assert.isUndefined(value)
    assert.deepEqual(defects, [
      'a per-record currency code needs the currency format declared on the field',
    ])
  })

  test('report an invalid currency code', ({ assert }) => {
    const price = fields
      .number('price', { format: 'currency' })
      .configure((row: { price: number; currency: string }) => ({ currency: row.currency }))
    const { defects, report } = collect()

    price[VALUE_FOR]({ price: 1, currency: 'brl' }, price[TO_NODE](), report)

    assert.deepEqual(defects, ['expected an ISO 4217 currency code with three uppercase letters'])
  })

  test('report a total that is not a finite number of zero or more', ({ assert }) => {
    const sent = fields
      .number('sent', { format: 'progress' })
      .configure((row: { sent: number; total: number }) => ({ max: row.total }))
    const { defects, report } = collect()

    sent[VALUE_FOR]({ sent: 1, total: -1 }, sent[TO_NODE](), report)

    assert.deepEqual(defects, ['expected a finite total of zero or more'])
  })
})

test.group('Field | number | types', () => {
  test('preserve the field name as a literal', ({ expectTypeOf }) => {
    expectTypeOf(fields.number('age')).toEqualTypeOf<NumberFieldBuilder<'age'>>()
  })

  test('carry the declared format on the builder', ({ expectTypeOf }) => {
    expectTypeOf(fields.number('price', { format: 'currency' })).toEqualTypeOf<
      NumberFieldBuilder<'price', unknown, 'currency'>
    >()
  })

  test('emit a node assignable to the contract type', ({ expectTypeOf }) => {
    expectTypeOf(fields.number('age')[TO_NODE]()).toExtend<NumberField>()
  })

  test('reject a format outside the allowed union', () => {
    // @ts-expect-error 'bogus' is not a number format
    fields.number('age', { format: 'bogus' })
  })

  test('reject a display variant outside the allowed union', () => {
    // @ts-expect-error 'integer' is a format, not a display variant
    fields.number('age', { displayVariant: 'integer' })
  })

  test('accept an option only with its format', () => {
    fields.number('price', { format: 'currency', currency: 'USD' })
    fields.number('sent', { format: 'progress', max: 100 })

    // @ts-expect-error a code belongs to the currency format
    fields.number('sent', { format: 'progress', currency: 'USD' })

    // @ts-expect-error a total belongs to the progress format
    fields.number('count', { format: 'integer', max: 10 })

    // @ts-expect-error an option needs its format declared
    fields.number('price', { currency: 'USD' })
  })

  test('accept decimals only where a value can carry a fraction', () => {
    fields.number('weight', { decimals: 1 })
    fields.number('rate', { format: 'percent', decimals: 0 })
    fields.number('total', { format: 'currency', currency: 'USD', decimals: 2 })

    // @ts-expect-error a count has no fraction
    fields.number('count', { format: 'integer', decimals: 0 })

    // @ts-expect-error a progress count has no fraction
    fields.number('sent', { format: 'progress', decimals: 0 })

    fields
      .number('total', { format: 'currency' })
      // @ts-expect-error decimals is static, never per record
      .configure((row: { total: number; digits: number }) => ({ decimals: row.digits }))
  })

  test('let a per-record callback return only the options of the declared format', () => {
    fields
      .number('price', { format: 'currency' })
      .configure((row: { price: number; currency: string }) => ({ currency: row.currency }))

    fields
      .number('sent', { format: 'progress' })
      // @ts-expect-error a code belongs to the currency format
      .configure((row: { price: number; currency: string }) => ({ currency: row.currency }))

    fields
      .number('age')
      // @ts-expect-error a field with no format has no per-record options
      .configure((row: { sent: number; total: number }) => ({ max: row.total }))
  })
})

test.group('Field | number | clone', () => {
  test('copy the full configuration', ({ assert }) => {
    const source = fields.number('balance', {
      label: 'Balance',
      format: 'integer',
      step: 2,
    })

    assert.deepEqual(source.clone()[TO_NODE](), source[TO_NODE]())
  })

  test('detach the clone from the source', ({ assert }) => {
    const source = fields.number('balance', { step: 1 })
    const clone = source.configure({ step: 10 })

    assert.equal(source[TO_NODE]().step, 1)
    assert.equal(clone[TO_NODE]().step, 10)
  })

  test('keep the format through a static configure that does not change it', ({ expectTypeOf }) => {
    const price = fields.number('price', { format: 'currency' }).configure({ label: 'Price' })

    expectTypeOf(price).toEqualTypeOf<NumberFieldBuilder<'price', unknown, 'currency'>>()
  })
})
