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

import { TO_NODE } from '../../src/symbols.ts'
import { fields, type NumberFieldBuilder } from '../../src/builders/fields/main.ts'

test.group('Field | number | node', () => {
  test('produce a node with every option set', ({ assert }) => {
    const node = fields
      .number('balance', {
        label: 'Balance',
        displayVariant: { kind: 'currency', currency: 'USD' },
        step: 5,
      })
      [TO_NODE]()

    assert.deepEqual(node, {
      kind: 'number',
      name: 'balance',
      label: 'Balance',
      displayVariant: { kind: 'currency', currency: 'USD' },
      step: 5,
    })
  })

  test('default the label to an empty string', ({ assert }) => {
    assert.deepEqual(fields.number('age')[TO_NODE](), { kind: 'number', name: 'age', label: '' })
  })

  test('omit optionals that were never set', ({ assert }) => {
    const node = fields.number('age', { label: 'Age' })[TO_NODE]()

    assert.notProperty(node, 'displayVariant')
    assert.notProperty(node, 'step')
  })
})

test.group('Field | number | types', () => {
  test('preserve the field name as a literal', ({ expectTypeOf }) => {
    expectTypeOf(fields.number('age')).toEqualTypeOf<NumberFieldBuilder<'age'>>()
  })

  test('emit a node assignable to the contract type', ({ expectTypeOf }) => {
    expectTypeOf(fields.number('age')[TO_NODE]()).toExtend<NumberField>()
  })

  test('reject a display variant outside the allowed union', () => {
    // @ts-expect-error 'bogus' is not a number display variant
    fields.number('age', { displayVariant: 'bogus' })
  })

  test('require one currency source', () => {
    fields.number('price', { displayVariant: { kind: 'currency', currency: 'USD' } })
    fields.number('price', { displayVariant: { kind: 'currency', currencyKey: 'currencyCode' } })

    // @ts-expect-error a currency variant needs a fixed code or a record key
    fields.number('price', { displayVariant: { kind: 'currency' } })
    fields.number('price', {
      // @ts-expect-error a currency variant cannot use both sources
      displayVariant: { kind: 'currency', currency: 'USD', currencyKey: 'currencyCode' },
    })
  })
})

test.group('Field | number | clone', () => {
  test('copy the full configuration', ({ assert }) => {
    const source = fields.number('balance', {
      label: 'Balance',
      displayVariant: 'decimal',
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
})
