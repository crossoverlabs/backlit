/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'
import type { DatalistNode } from '@backlit/contract'

import { TO_NODE } from '../src/symbols.ts'
import { fields } from '../src/builders/fields/main.ts'
import { datalist } from '../src/builders/datalist.ts'
import { captureConsoleWarn, captureDefects } from './helpers.ts'

test.group('Datalist | structure', () => {
  test('emit a properties node carrying its fields', ({ assert }) => {
    const node = datalist()
      .setFields([fields.text('number'), fields.number('total')])
      .withData({ number: 'A-1', total: 12 })
      [TO_NODE]()

    assert.equal(node.kind, 'datalist')
    assert.deepEqual(
      node.meta.fields.map((field) => field.key),
      ['number', 'total']
    )
    assert.deepEqual(node.data, { number: 'A-1', total: 12 })
  })

  test('emit an empty record when there are no fields', ({ assert }) => {
    const node = datalist().setFields([]).withData({ number: 'A-1' })[TO_NODE]()

    assert.deepEqual(node.data, {})
  })

  test('emit a node assignable to the contract type', ({ expectTypeOf }) => {
    expectTypeOf(datalist().setFields([]).withData({})[TO_NODE]()).toExtend<DatalistNode>()
  })
})

test.group('Datalist | data coercion', () => {
  test('coerce every value through the default remapper', ({ assert }) => {
    const node = datalist()
      .setFields([fields.number('id'), fields.date('placedAt'), fields.boolean('paid')])
      .withData({ id: '1', placedAt: 0, paid: 1 })
      .onDefect(() => {})
      [TO_NODE]()

    assert.deepEqual(node.data, { id: 1, placedAt: new Date(0).toISOString(), paid: true })
  })

  test('nest a group under its own key', ({ assert }) => {
    const node = datalist()
      .setFields([
        fields.text('recipient'),
        fields.group('address', [fields.text('line1'), fields.text('city')]).useLabel('Address'),
      ])
      .withData({ recipient: 'Jane', line1: '12 Baker St', city: 'London' })
      .onDefect(() => {})
      [TO_NODE]()

    assert.deepEqual(node.data, {
      recipient: 'Jane',
      address: { line1: '12 Baker St', city: 'London' },
    })
  })

  test('report a field missing from the record against row zero', ({ assert }) => {
    const { defects, reporter } = captureDefects()

    datalist()
      .setFields([fields.text('number')])
      .withData({})
      .onDefect(reporter)
      [TO_NODE]()

    assert.lengthOf(defects, 1)
    assert.deepInclude(defects[0]!, { rowIndex: 0, key: 'number', kind: 'text', value: undefined })
    assert.include(defects[0]!.reason, 'missing')
  })

  test('leave out a value that could not be coerced', ({ assert }) => {
    const { defects, reporter } = captureDefects()

    const node = datalist()
      .setFields([fields.number('total')])
      .withData({ total: 'oops' })
      .onDefect(reporter)
      [TO_NODE]()

    assert.deepEqual(node.data, {})
    assert.deepInclude(defects[0]!, { rowIndex: 0, key: 'total', kind: 'number', value: 'oops' })
  })

  test('take a remapper override for one kind and keep the defaults for the rest', ({ assert }) => {
    const node = datalist()
      .setFields([fields.text('number'), fields.number('total')])
      .withData({ number: 'A-1', total: 12 })
      .useRemapper({ number: () => 99 })
      .onDefect(() => {})
      [TO_NODE]()

    assert.deepEqual(node.data, { number: 'A-1', total: 99 })
  })

  test('warn on a defect when no reporter was set', ({ assert }) => {
    const messages = captureConsoleWarn(() => {
      datalist()
        .setFields([fields.text('number')])
        .withData({})
        [TO_NODE]()
    })

    assert.lengthOf(messages, 1)
    assert.include(messages[0]!, 'number')
  })
})
