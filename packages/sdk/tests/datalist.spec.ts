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
import { captureConsoleWarn, captureDefects, viewContext } from './helpers.ts'

const ctx = viewContext({ resource: 'orders', name: 'list', params: [] })

test.group('Datalist | structure', () => {
  test('emit a properties node carrying its fields', ({ assert }) => {
    const node = datalist()
      .setFields([fields.text('number'), fields.number('total')])
      .withData({ number: 'A-1', total: 12 })
      [TO_NODE](ctx)

    assert.equal(node.kind, 'datalist')
    assert.deepEqual(
      node.fields.map((field) => field.name),
      ['number', 'total']
    )
    assert.deepEqual(node.data, { number: 'A-1', total: 12 })
  })

  test('emit an empty record when there are no fields', ({ assert }) => {
    const node = datalist().setFields([]).withData({ number: 'A-1' })[TO_NODE](ctx)

    assert.deepEqual(node.data, {})
  })

  test('emit a node assignable to the contract type', ({ expectTypeOf }) => {
    expectTypeOf(datalist().setFields([]).withData({})[TO_NODE](ctx)).toExtend<DatalistNode>()
  })

  test('carry field role selections', ({ assert }) => {
    const node = datalist()
      .setFields([fields.text('number'), fields.number('total')])
      .setRoles({ total: 'input' })
      .withData({ number: 'A-1', total: '12' })
      [TO_NODE](ctx)

    assert.deepEqual(node.roles, { total: 'input' })
  })
})

test.group('Datalist | data remapping', () => {
  test('remap every value through the display remapper', ({ assert }) => {
    const node = datalist()
      .setFields([fields.number('id'), fields.date('placedAt'), fields.boolean('paid')])
      .withData({ id: '1', placedAt: 0, paid: 1 })
      .onDefect(() => {})
      [TO_NODE](ctx)

    assert.deepEqual(node.data, { id: 1, placedAt: new Date(0).toISOString(), paid: true })
  })

  test('nest a group under its own key', ({ assert }) => {
    const node = datalist()
      .setFields([
        fields.text('recipient'),
        fields.group('address', [fields.text('line1'), fields.text('city')], {
          label: 'Address',
        }),
      ])
      .withData({ recipient: 'Jane', line1: '12 Baker St', city: 'London' })
      .onDefect(() => {})
      [TO_NODE](ctx)

    assert.deepEqual(node.data, {
      recipient: 'Jane',
      address: { line1: '12 Baker St', city: 'London' },
    })
  })

  test('report a field missing from the record, with no row index', ({ assert }) => {
    const { defects, reporter } = captureDefects()

    datalist()
      .setFields([fields.text('number')])
      .withData({})
      .onDefect(reporter)
      [TO_NODE](ctx)

    assert.lengthOf(defects, 1)
    assert.deepInclude(defects[0]!, { field: 'number', kind: 'text', value: undefined })
    assert.include(defects[0]!.reason, 'missing')
  })

  test('leave out a value that could not be remapped', ({ assert }) => {
    const { defects, reporter } = captureDefects()

    const node = datalist()
      .setFields([fields.number('total')])
      .withData({ total: 'oops' })
      .onDefect(reporter)
      [TO_NODE](ctx)

    assert.deepEqual(node.data, {})
    assert.deepInclude(defects[0]!, { field: 'total', kind: 'number', value: 'oops' })
  })

  test('warn on a defect when no reporter was set', ({ assert }) => {
    const messages = captureConsoleWarn(() => {
      datalist()
        .setFields([fields.text('number')])
        .withData({})
        [TO_NODE](ctx)
    })

    assert.lengthOf(messages, 1)
    assert.include(messages[0]!, 'number')
  })
})
