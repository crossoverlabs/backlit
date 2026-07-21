/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'
import type { TableNode } from '@backlit/contract'

import { TO_NODE } from '../src/symbols.ts'
import { table } from '../src/builders/table.ts'
import { fields } from '../src/builders/fields/main.ts'
import { captureConsoleWarn, captureDefects } from './helpers.ts'

test.group('Table | structure', () => {
  test('emit a table node carrying its columns', ({ assert }) => {
    const node = table()
      .setColumns([fields.number('id'), fields.text('email')])
      .withData([])
      [TO_NODE]()

    assert.equal(node.kind, 'table')
    assert.deepEqual(
      node.meta.columns.map((column) => column.key),
      ['id', 'email']
    )
    assert.deepEqual(node.data, [])
  })

  test('include the title when set and omit it otherwise', ({ assert }) => {
    const titled = table().useTitle('Users').setColumns([]).withData([])[TO_NODE]()
    const untitled = table().setColumns([]).withData([])[TO_NODE]()

    assert.equal(titled.meta.title, 'Users')
    assert.notProperty(untitled.meta, 'title')
  })

  test('emit an empty object per row when there are no columns', ({ assert }) => {
    const node = table()
      .setColumns([])
      .withData([{ a: 1 }, { b: 2 }])
      [TO_NODE]()

    assert.deepEqual(node.data, [{}, {}])
  })
})

test.group('Table | data coercion', () => {
  test('coerce every cell of a valid row through the default remapper', ({ assert }) => {
    const node = table()
      .setColumns([fields.number('id'), fields.date('joined'), fields.boolean('active')])
      .withData([{ id: '1', joined: 0, active: 1 }])
      .onDefect(() => {})
      [TO_NODE]()

    assert.deepEqual(node.data, [{ id: 1, joined: new Date(0).toISOString(), active: true }])
  })

  test('emit null for an explicit null and for a present undefined', ({ assert }) => {
    const node = table()
      .setColumns([fields.text('a'), fields.text('b')])
      .withData([{ a: null, b: undefined }])
      .onDefect(() => {})
      [TO_NODE]()

    assert.deepEqual(node.data, [{ a: null, b: null }])
  })

  test('omit a cell whose value could not be coerced', ({ assert }) => {
    const node = table()
      .setColumns([fields.number('balance')])
      .withData([{ balance: 'oops' }])
      .onDefect(() => {})
      [TO_NODE]()

    assert.deepEqual(node.data, [{}])
  })

  test('omit a cell whose column is absent from the row', ({ assert }) => {
    const node = table()
      .setColumns([fields.text('email')])
      .withData([{}])
      .onDefect(() => {})
      [TO_NODE]()

    assert.deepEqual(node.data, [{}])
  })
})

test.group('Table | defect reporting', () => {
  test('report an absent column with row context', ({ assert }) => {
    const { defects, reporter } = captureDefects()

    table()
      .setColumns([fields.text('email')])
      .withData([{}])
      .onDefect(reporter)
      [TO_NODE]()

    assert.lengthOf(defects, 1)
    assert.deepInclude(defects[0]!, { rowIndex: 0, key: 'email', kind: 'text', value: undefined })
    assert.include(defects[0]!.reason, 'missing')
  })

  test('report a coercion failure with the raw value', ({ assert }) => {
    const { defects, reporter } = captureDefects()

    table()
      .setColumns([fields.number('balance')])
      .withData([{ balance: 'oops' }])
      .onDefect(reporter)
      [TO_NODE]()

    assert.lengthOf(defects, 1)
    assert.deepInclude(defects[0]!, { rowIndex: 0, key: 'balance', kind: 'number', value: 'oops' })
    assert.include(defects[0]!.reason, 'oops')
  })

  test('locate each defect by its row index', ({ assert }) => {
    const { defects, reporter } = captureDefects()

    table()
      .setColumns([fields.number('n')])
      .withData([{ n: 1 }, { n: 'bad' }, {}])
      .onDefect(reporter)
      [TO_NODE]()

    assert.deepEqual(
      defects.map((defect) => defect.rowIndex),
      [1, 2]
    )
  })

  test('warn to the console by default without throwing', ({ assert }) => {
    const builder = table()
      .setColumns([fields.number('n')])
      .withData([{ n: 'x' }])

    let data: Record<string, unknown>[] = []
    const messages = captureConsoleWarn(() => {
      data = builder[TO_NODE]().data
    })

    assert.lengthOf(messages, 1)
    assert.include(messages[0]!, 'column "n"')
    assert.deepEqual(data, [{}])
  })
})

test.group('Table | remapper override', () => {
  test('apply an override for one kind while others stay default', ({ assert }) => {
    const node = table()
      .setColumns([fields.date('d'), fields.number('n')])
      .withData([{ d: 1_700_000_000, n: '5' }])
      .useRemapper({
        date: (value) => (typeof value === 'number' ? new Date(value * 1000).toISOString() : null),
      })
      .onDefect(() => {})
      [TO_NODE]()

    assert.equal(node.data[0]!.d, new Date(1_700_000_000 * 1000).toISOString())
    assert.equal(node.data[0]!.n, 5)
  })
})

test.group('Table | types', () => {
  test('emit a node assignable to the contract type', ({ expectTypeOf }) => {
    expectTypeOf(table().setColumns([]).withData([])[TO_NODE]()).toExtend<TableNode>()
  })

  test('accept a partial remapper', () => {
    table().useRemapper({
      number: (value) => (typeof value === 'number' ? value : null),
    })
  })
})
