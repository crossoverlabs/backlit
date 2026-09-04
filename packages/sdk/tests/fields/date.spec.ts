/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'
import type { DateField } from '@backlit/contract'

import { TO_NODE } from '../../src/symbols.ts'
import { fields, type DateFieldBuilder } from '../../src/builders/fields/main.ts'

test.group('Field | date | node', () => {
  test('produce a node with every option set', ({ assert }) => {
    const node = fields
      .date('createdAt', {
        label: 'Created',
        displayVariant: 'relative',
        inputVariant: 'picker',
        precision: 'datetime',
        timeZone: 'Asia/Kolkata',
        min: '2026-01-01T00:00:00.000Z',
        max: '2026-12-31T00:00:00.000Z',
        minuteStep: 15,
      })
      [TO_NODE]()

    assert.deepEqual(node, {
      kind: 'date',
      name: 'createdAt',
      label: 'Created',
      displayVariant: 'relative',
      inputVariant: 'picker',
      precision: 'datetime',
      timeZone: 'Asia/Kolkata',
      min: '2026-01-01T00:00:00.000Z',
      max: '2026-12-31T00:00:00.000Z',
      minuteStep: 15,
    })
  })

  test('default the label to an empty string', ({ assert }) => {
    assert.deepEqual(fields.date('createdAt')[TO_NODE](), {
      kind: 'date',
      name: 'createdAt',
      label: '',
    })
  })

  test('omit optionals that were never set', ({ assert }) => {
    const node = fields.date('createdAt', { label: 'Created' })[TO_NODE]()

    assert.notProperty(node, 'displayVariant')
    assert.notProperty(node, 'inputVariant')
  })
})

test.group('Field | date | types', () => {
  test('preserve the field name as a literal', ({ expectTypeOf }) => {
    expectTypeOf(fields.date('createdAt')).toEqualTypeOf<DateFieldBuilder<'createdAt'>>()
  })

  test('emit a node assignable to the contract type', ({ expectTypeOf }) => {
    expectTypeOf(fields.date('createdAt')[TO_NODE]()).toExtend<DateField>()
  })

  test('reject a display variant outside the allowed union', () => {
    // @ts-expect-error 'bogus' is not a date display variant
    fields.date('createdAt', { displayVariant: 'bogus' })
  })
})

test.group('Field | date | clone', () => {
  test('copy the full configuration', ({ assert }) => {
    const source = fields.date('createdAt', { label: 'Created', displayVariant: 'datetime' })

    assert.deepEqual(source.clone()[TO_NODE](), source[TO_NODE]())
  })

  test('detach the clone from the source', ({ assert }) => {
    const source = fields.date('createdAt', { displayVariant: 'date' })
    const clone = source.configure({ displayVariant: 'relative' })

    assert.equal(source[TO_NODE]().displayVariant, 'date')
    assert.equal(clone[TO_NODE]().displayVariant, 'relative')
  })
})
