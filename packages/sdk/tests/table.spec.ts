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
import { zone } from '../src/builders/zone.ts'
import { view } from '../src/builders/view.ts'
import { defineSorter } from '../src/sorter.ts'
import { definePaginator } from '../src/paginator.ts'
import { fields } from '../src/builders/fields/main.ts'
import { RequestContext } from '../src/request_context.ts'
import { captureConsoleWarn, captureDefects, ORG_LINK, ORG_LINK_NODE, viewContext } from './helpers.ts'
import { E_FOOTER_LABEL_HAS_NO_ROOM, E_UNKNOWN_FOOTER_FIELD } from '../src/errors.ts'

const ctx = viewContext({ resource: 'orders', name: 'list', params: [] })

test.group('Table | structure', () => {
  test('emit a table node carrying its fields', ({ assert }) => {
    const node = table()
      .setFields([fields.number('id'), fields.text('email')])
      .withData([])
      [TO_NODE](ctx)

    assert.equal(node.kind, 'table')
    assert.deepEqual(
      node.fields.map((field) => field.name),
      ['id', 'email']
    )
    assert.deepEqual(node.data, [])
  })

  test('emit an empty object per row when there are no columns', ({ assert }) => {
    const node = table()
      .setFields([])
      .withData([{ a: 1 }, { b: 2 }])
      [TO_NODE](ctx)

    assert.deepEqual(node.data, [{}, {}])
  })
})

test.group('Table | data remapping', () => {
  test('remap every cell of a valid row through the display remapper', ({ assert }) => {
    const node = table()
      .setFields([fields.number('id'), fields.date('joined'), fields.boolean('active')])
      .withData([{ id: '1', joined: 0, active: 1 }])
      .onDefect(() => {})
      [TO_NODE](ctx)

    assert.deepEqual(node.data, [{ id: 1, joined: new Date(0).toISOString(), active: true }])
  })

  test('emit null for an explicit null and for a present undefined', ({ assert }) => {
    const node = table()
      .setFields([fields.text('a'), fields.text('b')])
      .withData([{ a: null, b: undefined }])
      .onDefect(() => {})
      [TO_NODE](ctx)

    assert.deepEqual(node.data, [{ a: null, b: null }])
  })

  test('omit a cell whose value could not be remapped', ({ assert }) => {
    const node = table()
      .setFields([fields.number('balance')])
      .withData([{ balance: 'oops' }])
      .onDefect(() => {})
      [TO_NODE](ctx)

    assert.deepEqual(node.data, [{}])
  })

  test('omit a cell whose column is absent from the row', ({ assert }) => {
    const node = table()
      .setFields([fields.text('email')])
      .withData([{}])
      .onDefect(() => {})
      [TO_NODE](ctx)

    assert.deepEqual(node.data, [{}])
  })
})

test.group('Table | row click', () => {
  test('emit the target and retain a hidden target key on every row', ({ assert }) => {
    const node = table()
      .setFields([fields.text('name')])
      .withData([{ id: '7', name: 'Acme' }])
      .onRowClick(ORG_LINK)
      [TO_NODE](ctx)

    assert.deepEqual(node.rowClick, ORG_LINK_NODE)
    assert.deepEqual(node.data, [{ id: '7', name: 'Acme' }])
  })

  test('keep the remapped field value when a target key is visible', ({ assert }) => {
    const node = table()
      .setFields([fields.number('id'), fields.text('name')])
      .withData([{ id: '7', name: 'Acme' }])
      .onRowClick(ORG_LINK)
      [TO_NODE](ctx)

    assert.deepEqual(node.data, [{ id: 7, name: 'Acme' }])
  })

  test('leave target keys out when a row cannot fill the complete target', ({ assert }) => {
    const node = table()
      .setFields([fields.text('name')])
      .withData([{ name: 'Acme' }])
      .onRowClick(ORG_LINK)
      [TO_NODE](ctx)

    assert.deepEqual(node.data, [{ name: 'Acme' }])
  })

  test('leave the target off when no row click was declared', ({ assert }) => {
    const node = table().setFields([]).withData([])[TO_NODE](ctx)

    assert.notProperty(node, 'rowClick')
  })
})

test.group('Table | defect reporting', () => {
  test('report an absent column with row context', ({ assert }) => {
    const { defects, reporter } = captureDefects()

    table()
      .setFields([fields.text('email')])
      .withData([{}])
      .onDefect(reporter)
      [TO_NODE](ctx)

    assert.lengthOf(defects, 1)
    assert.deepInclude(defects[0]!, { index: 0, field: 'email', kind: 'text', value: undefined })
    assert.include(defects[0]!.reason, 'missing')
  })

  test('report a remapping failure with the raw value', ({ assert }) => {
    const { defects, reporter } = captureDefects()

    table()
      .setFields([fields.number('balance')])
      .withData([{ balance: 'oops' }])
      .onDefect(reporter)
      [TO_NODE](ctx)

    assert.lengthOf(defects, 1)
    assert.deepInclude(defects[0]!, { index: 0, field: 'balance', kind: 'number', value: 'oops' })
    assert.include(defects[0]!.reason, 'oops')
  })

  test('locate each defect by its row index', ({ assert }) => {
    const { defects, reporter } = captureDefects()

    table()
      .setFields([fields.number('n')])
      .withData([{ n: 1 }, { n: 'bad' }, {}])
      .onDefect(reporter)
      [TO_NODE](ctx)

    assert.deepEqual(
      defects.map((defect) => defect.index),
      [1, 2]
    )
  })

  test('warn to the console by default without throwing', ({ assert }) => {
    const builder = table()
      .setFields([fields.number('n')])
      .withData([{ n: 'x' }])

    let data: Record<string, unknown>[] = []
    const messages = captureConsoleWarn(() => {
      data = builder[TO_NODE](ctx).data
    })

    assert.lengthOf(messages, 1)
    assert.include(messages[0]!, 'field "n"')
    assert.deepEqual(data, [{}])
  })
})

test.group('Table | types', () => {
  test('emit a node assignable to the contract type', ({ expectTypeOf }) => {
    expectTypeOf(table().setFields([]).withData([])[TO_NODE](ctx)).toExtend<TableNode>()
  })
})

test.group('Table | footer', () => {
  const columns = [
    fields.text('item'),
    fields.number('quantity', { displayVariant: 'integer' }),
    fields.number('unitPrice', {
      displayVariant: { kind: 'currency', currency: 'USD' },
    }),
    fields.number('lineTotal', {
      displayVariant: { kind: 'currency', currency: 'USD' },
    }),
  ]

  test('leave the footer off entirely when the table summarises nothing', ({ assert }) => {
    const node = table().setFields(columns).withData([])[TO_NODE](ctx)

    assert.notProperty(node, 'footer')
  })

  test('emit each line with its values under the columns they belong to', ({ assert }) => {
    const node = table()
      .setFields(columns)
      .withData([])
      .withFooter([
        { label: 'Subtotal', values: { lineTotal: 896.97 } },
        { label: 'Total', values: { quantity: 6, lineTotal: 986.67 } },
      ])
      [TO_NODE](ctx)

    assert.deepEqual(node.footer, [
      {
        label: 'Subtotal',
        values: { lineTotal: { value: 896.97, currency: 'USD' } },
      },
      {
        label: 'Total',
        values: { quantity: 6, lineTotal: { value: 986.67, currency: 'USD' } },
      },
    ])
  })

  test('convert a footer value against its own column', ({ assert }) => {
    const node = table()
      .setFields(columns)
      .withData([])
      .withFooter([{ label: 'Subtotal', values: { lineTotal: '896.97' } }])
      [TO_NODE](ctx)

    // The column is a number, so the string arrives as one — the same
    // conversion the rows above it get.
    assert.deepEqual(node.footer?.[0]!.values, {
      lineTotal: { value: 896.97, currency: 'USD' },
    })
  })

  test('take a value left undefined as nothing to show rather than a mistake', ({ assert }) => {
    const node = table()
      .setFields(columns)
      .withData([])
      .onDefect(() => {})
      .withFooter([{ label: 'Tax', values: { lineTotal: undefined } }])
      [TO_NODE](ctx)

    assert.deepEqual(node.footer?.[0]!.values, { lineTotal: null })
  })

  test('throw when a footer row names a field the table does not have', ({ assert }) => {
    assert.throws(
      () =>
        table()
          .setFields(columns)
          .withData([])
          // @ts-expect-error a name that is not a column does not compile either
          .withFooter([{ label: 'Total', values: { nonesuch: 1 } }])
          [TO_NODE](ctx),
      E_UNKNOWN_FOOTER_FIELD,
      /field "nonesuch"/
    )
  })

  test('throw when a footer row leaves its label nowhere to sit', ({ assert }) => {
    assert.throws(
      () =>
        table()
          .setFields(columns)
          .withData([])
          .withFooter([{ label: 'Total', values: { item: 'x' } }])
          [TO_NODE](ctx),
      E_FOOTER_LABEL_HAS_NO_ROOM,
      /first field/
    )
  })

  test('replace the footer rather than adding to it', ({ assert }) => {
    const node = table()
      .setFields(columns)
      .withData([])
      .withFooter([{ label: 'Subtotal', values: { lineTotal: 1 } }])
      .withFooter([{ label: 'Total', values: { lineTotal: 2 } }])
      [TO_NODE](ctx)

    assert.lengthOf(node.footer!, 1)
    assert.equal(node.footer![0]!.label, 'Total')
  })

  test('accept only the names this table has', ({ expectTypeOf }) => {
    expectTypeOf(table().setFields(columns).withFooter).toBeCallableWith([
      { label: 'Total', values: { lineTotal: 1 } },
    ])
  })
})

test.group('Table | state members', () => {
  test('emit pagination with the address and the resolved values', ({ assert }) => {
    const paginator = definePaginator({ perPage: 50 })
    const owner = view('list', { paginator })
    const searchCtx = new RequestContext({
      kind: 'view',
      resource: 'orders',
      name: 'list',
      search: { p: { page: '3' } },
    })

    const node = table()
      .setFields([fields.number('id')])
      .withData([])
      .setPaginator(owner.state.paginator, { total: 120 })
      [TO_NODE](searchCtx)

    assert.deepEqual(node.pagination, {
      resource: 'orders',
      view: 'list',
      param: 'page',
      page: 3,
      perPage: 50,
      total: 120,
    })
  })

  test('emit the zone scope and no total when neither was given', ({ assert }) => {
    const paginator = definePaginator({ perPage: 20, param: 'customers_page' })
    const owner = zone('activity', { paginator }, () => table().setFields([]).withData([]))

    const node = table()
      .setFields([fields.number('id')])
      .withData([])
      .setPaginator(owner.state.paginator)
      [TO_NODE](ctx)

    assert.deepEqual(node.pagination, {
      resource: 'orders',
      view: 'list',
      zone: 'activity',
      param: 'customers_page',
      page: 1,
      perPage: 20,
    })
  })

  test('emit sorting with the declared columns and the applied sorts', ({ assert }) => {
    const sorter = defineSorter({ columns: ['created', 'title'] })
    const owner = view('list', { sorter })
    const searchCtx = new RequestContext({
      kind: 'view',
      resource: 'orders',
      name: 'list',
      search: { s: { by: '-created,title' } },
    })

    const node = table()
      .setFields([fields.number('id')])
      .withData([])
      .setSorter(owner.state.sorter)
      [TO_NODE](searchCtx)

    assert.deepEqual(node.sorting, {
      resource: 'orders',
      view: 'list',
      param: 'by',
      columns: ['created', 'title'],
      applied: [
        { column: 'created', direction: 'desc' },
        { column: 'title', direction: 'asc' },
      ],
    })
  })

  test('emit the args the view was addressed with, on both members', ({ assert }) => {
    const paginator = definePaginator({ perPage: 50 })
    const sorter = defineSorter({ columns: ['created'] })
    const owner = view('detail', { paginator, sorter })
    const searchCtx = new RequestContext({
      kind: 'view',
      resource: 'orders',
      name: 'detail',
      args: ['42'],
    })

    const node = table()
      .setFields([fields.number('id')])
      .withData([])
      .setPaginator(owner.state.paginator)
      .setSorter(owner.state.sorter)
      [TO_NODE](searchCtx)

    assert.deepEqual(node.pagination, {
      resource: 'orders',
      view: 'detail',
      args: ['42'],
      param: 'page',
      page: 1,
      perPage: 50,
    })
    assert.deepEqual(node.sorting, {
      resource: 'orders',
      view: 'detail',
      args: ['42'],
      param: 'by',
      columns: ['created'],
      applied: [],
    })
  })

  test('leave both members off entirely when no binding was placed', ({ assert }) => {
    const node = table().setFields([fields.number('id')]).withData([])[TO_NODE](ctx)

    assert.notProperty(node, 'pagination')
    assert.notProperty(node, 'sorting')
  })
})
