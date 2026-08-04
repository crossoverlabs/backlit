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
      .number('balance')
      .useLabel('Balance')
      .useFormat('currency')
      .useStep(5)
      [TO_NODE]()

    assert.deepEqual(node, {
      kind: 'number',
      name: 'balance',
      label: 'Balance',
      format: 'currency',
      step: 5,
    })
  })

  test('default the label to an empty string', ({ assert }) => {
    assert.deepEqual(fields.number('age')[TO_NODE](), { kind: 'number', name: 'age', label: '' })
  })

  test('omit optionals that were never set', ({ assert }) => {
    const node = fields.number('age').useLabel('Age')[TO_NODE]()

    assert.notProperty(node, 'format')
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

  test('reject a format outside the allowed union', () => {
    // @ts-expect-error 'bogus' is not a NumberFormats
    fields.number('age').useFormat('bogus')
  })
})

test.group('Field | number | clone', () => {
  test('copy the full configuration', ({ assert }) => {
    const source = fields.number('balance').useLabel('Balance').useFormat('decimal').useStep(2)

    assert.deepEqual(source.clone()[TO_NODE](), source[TO_NODE]())
  })

  test('detach the clone from the source', ({ assert }) => {
    const source = fields.number('balance').useStep(1)
    const clone = source.clone().useStep(10)

    assert.equal(source[TO_NODE]().step, 1)
    assert.equal(clone[TO_NODE]().step, 10)
  })
})
