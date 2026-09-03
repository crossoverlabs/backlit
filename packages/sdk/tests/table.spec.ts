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
import { linkTo } from '../src/builders/link_target.ts'
import { visitTo } from '../src/builders/visit_target.ts'
import { RequestContext } from '../src/request_context.ts'
import {
  captureConsoleWarn,
  captureDefects,
  nodeOfField,
  ORG_DETAIL,
  ORG_LINK,
  ORG_LINK_NODE,
  viewContext,
} from './helpers.ts'
import {
  E_FOOTER_LABEL_HAS_NO_ROOM,
  E_TARGET_ARG_UNDEFINED,
  E_VIEW_TARGET_ARGS_MISMATCH,
  E_UNKNOWN_FOOTER_FIELD,
} from '../src/errors.ts'

const ctx = viewContext({ resource: 'orders', name: 'list', params: [] })

test.group('Table | structure', () => {
  test('emit a table node carrying its fields', ({ assert }) => {
    const node = table([])
      .setFields([fields.number('id'), fields.text('email')])
      [TO_NODE](ctx)

    assert.equal(node.kind, 'table')
    assert.deepEqual(
      node.fields.map((field) => field.name),
      ['id', 'email']
    )
    assert.deepEqual(node.data, [])
  })

  test('emit an empty object per row when there are no columns', ({ assert }) => {
    const node = table([{ a: 1 }, { b: 2 }])
      .setFields([])
      [TO_NODE](ctx)

    assert.deepEqual(node.data, [{}, {}])
  })

  test('carry only declared field values, nothing undeclared', ({ assert }) => {
    const node = table([{ name: 'Acme', internal: 'secret' }])
      .setFields([fields.text('name')])
      [TO_NODE](ctx)

    assert.deepEqual(node.data, [{ name: 'Acme' }])
  })
})

test.group('Table | data values', () => {
  test('build every value of a valid row through its field', ({ assert }) => {
    const node = table([{ id: '1', joined: 0, active: 1 }])
      .setFields([fields.number('id'), fields.date('joined'), fields.boolean('active')])
      .onDefect(() => {})
      [TO_NODE](ctx)

    assert.deepEqual(node.data, [{ id: 1, joined: new Date(0).toISOString(), active: true }])
  })

  test('emit null for an explicit null and for a present undefined', ({ assert }) => {
    const node = table([{ a: null, b: undefined }])
      .setFields([fields.text('a'), fields.text('b')])
      .onDefect(() => {})
      [TO_NODE](ctx)

    assert.deepEqual(node.data, [{ a: null, b: null }])
  })

  test('omit a value that could not be built', ({ assert }) => {
    const node = table([{ balance: 'oops' }])
      .setFields([fields.number('balance')])
      .onDefect(() => {})
      [TO_NODE](ctx)

    assert.deepEqual(node.data, [{}])
  })

  test('omit a value whose field is absent from the row', ({ assert }) => {
    const node = table([{}])
      .setFields([fields.text('email')])
      .onDefect(() => {})
      [TO_NODE](ctx)

    assert.deepEqual(node.data, [{}])
  })

  test('carry a per-record currency code beside the amount', ({ assert }) => {
    const node = table([{ price: '53.98', currency: 'BRL' }])
      .setFields([
        // The callback is unannotated: the table's rows type it.
        fields
          .number('price', { displayVariant: { kind: 'currency' } })
          .configure((row) => ({ displayVariant: { currency: row.currency } })),
      ])
      [TO_NODE](ctx)

    assert.deepEqual(node.data, [{ price: { value: 53.98, currency: 'BRL' } }])
  })
})

test.group('Table | row click', () => {
  test('hoist the target once and reference it from every row', ({ assert }) => {
    const node = table([{ id: '7', name: 'Acme' }])
      .setFields([fields.text('name')])
      .onRowClick(ORG_LINK)
      [TO_NODE](ctx)

    assert.deepEqual(node.targets, [ORG_LINK_NODE])
    assert.deepEqual(node.data, [{ name: 'Acme', $click: { target: 0, args: ['7'] } }])
  })

  test('throws when an active link does not resolve its declared args', ({ assert }) => {
    const missingArgs = (() => undefined) as unknown as (row: { id: string }) => readonly [string]

    assert.throws(
      () =>
        table([{ id: '7', name: 'Acme' }])
          .setFields([fields.text('name')])
          .onRowClick(linkTo(() => ORG_DETAIL, missingArgs))
          [TO_NODE](ctx),
      E_VIEW_TARGET_ARGS_MISMATCH
    )
  })

  test('does not accept an args callback that can return undefined', () => {
    linkTo(
      () => ORG_DETAIL,
      // @ts-expect-error A link args callback must always return its complete tuple.
      (_row: { id?: string }) => undefined
    )
  })

  test('throws when one link arg resolves to undefined', ({ assert }) => {
    const undefinedArgs = (() => [undefined]) as unknown as (row: {
      id?: string
    }) => readonly [string]
    const rows: { id?: string; name: string }[] = [{ name: 'Acme' }]

    assert.throws(
      () =>
        table(rows)
          .setFields([fields.text('name')])
          .onRowClick(linkTo(() => ORG_DETAIL, undefinedArgs))
          [TO_NODE](ctx),
      E_TARGET_ARG_UNDEFINED
    )
  })

  test('split registry members by the surface they open in', ({ assert }) => {
    const node = table([{ id: '7', name: 'Acme' }])
      .setFields([fields.text('name')])
      .onRowClick(ORG_LINK)
      .setRowActions([
        visitTo(ORG_DETAIL, (row: { id: string }) => [row.id], {
          text: 'Edit org',
          mode: 'drawer',
        }),
      ])
      [TO_NODE](ctx)

    // The same view opened as a page and as a drawer are two identities.
    assert.deepEqual(node.targets, [
      ORG_LINK_NODE,
      { ...ORG_LINK_NODE, kind: 'visit', mode: 'drawer' },
    ])
  })

  test('leave the registry off when no target was declared', ({ assert }) => {
    const node = table([]).setFields([])[TO_NODE](ctx)

    assert.notProperty(node, 'targets')
  })
})

test.group('Table | row actions', () => {
  test('does not accept a view thunk for a visit control', () => {
    // @ts-expect-error visitTo is called inside a view resolver and takes the view directly.
    visitTo(() => ORG_DETAIL, ['7'], { text: 'View org' })
  })

  test('emit the row targets in declared order with their per-record halves', ({ assert }) => {
    const node = table([{ id: '7', name: 'Acme' }])
      .setFields([fields.text('name')])
      .setRowActions([
        visitTo(ORG_DETAIL, (row: { id: string }) => [row.id], {
          text: 'View org',
          icon: 'eye',
        }),
      ])
      [TO_NODE](ctx)

    assert.deepEqual(node.targets, [{ ...ORG_LINK_NODE, kind: 'visit' }])
    assert.deepEqual(node.data, [
      {
        name: 'Acme',
        $actions: [{ target: 0, args: ['7'], text: 'View org', icon: 'eye' }],
      },
    ])
  })

  test('separate a link attachment from a visit control in the registry', ({ assert }) => {
    const node = table([{ id: '7', name: 'Acme' }])
      .setFields([fields.text('name')])
      .onRowClick(ORG_LINK)
      .setRowActions([visitTo(ORG_DETAIL, (row: { id: string }) => [row.id], { text: 'View org' })])
      [TO_NODE](ctx)

    assert.deepEqual(node.targets, [ORG_LINK_NODE, { ...ORG_LINK_NODE, kind: 'visit' }])
    assert.deepEqual(node.data[0]!.$click, { target: 0, args: ['7'] })
    assert.deepEqual(node.data[0]!.$actions, [{ target: 1, args: ['7'], text: 'View org' }])
  })

  test('resolve per-record presentation through its callback', ({ assert }) => {
    const node = table([
      { id: '1', refunds: 0 },
      { id: '2', refunds: 2 },
    ])
      .setFields([fields.number('refunds')])
      .setRowActions([
        visitTo(
          ORG_DETAIL,
          (row: { id: string; refunds: number }) => [row.id],
          (row) => ({
            text: row.refunds > 0 ? 'Refund again' : 'Refund',
          })
        ),
      ])
      [TO_NODE](ctx)

    assert.deepEqual(node.data[0]!.$actions, [{ target: 0, args: ['1'], text: 'Refund' }])
    assert.deepEqual(node.data[1]!.$actions, [{ target: 0, args: ['2'], text: 'Refund again' }])
  })

  test('leave a skipped action absent, not null', ({ assert }) => {
    let argsCalls = 0
    const conditional = visitTo(
      ORG_DETAIL,
      (row: { id?: string }) => {
        argsCalls++
        return [row.id!]
      },
      (row) => ({ text: 'View org', skip: row.id === undefined })
    )

    const rows: { id?: string; name: string }[] = [{ name: 'Acme' }]
    const node = table(rows)
      .setFields([fields.text('name')])
      .setRowActions([conditional])
      [TO_NODE](ctx)

    assert.equal(argsCalls, 0)
    assert.deepEqual(node.data, [{ name: 'Acme' }])
  })

  test('drop and report an action resolving with no text and no icon', ({ assert }) => {
    const { defects, reporter } = captureDefects()

    const node = table([{ id: '7', name: 'Acme' }])
      .setFields([fields.text('name')])
      .setRowActions([visitTo(ORG_DETAIL, (row: { id: string }) => [row.id])])
      .onDefect(reporter)
      [TO_NODE](ctx)

    assert.deepEqual(node.data, [{ name: 'Acme' }])
    assert.lengthOf(defects, 1)
    assert.include(defects[0]!.reason, 'no text and no icon')
  })

  test('validate visit args before reporting missing presentation', ({ assert }) => {
    const missingArgs = (() => undefined) as unknown as (row: { id: string }) => readonly [string]

    assert.throws(
      () =>
        table([{ id: '7' }])
          .setFields([fields.text('id')])
          .setRowActions([visitTo(ORG_DETAIL, missingArgs)])
          [TO_NODE](ctx),
      E_VIEW_TARGET_ARGS_MISMATCH
    )
  })
})

test.group('Table | field links', () => {
  test('complete a link on the field itself, outside the registry', ({ assert }) => {
    const node = table([{ id: '7', name: 'Acme' }])
      .setFields([
        fields.text('name').configure({
          link: linkTo(
            () => ORG_DETAIL,
            (row: { id: string }) => [row.id]
          ),
        }),
      ])
      [TO_NODE](ctx)

    assert.notProperty(node, 'targets')
    assert.deepEqual(nodeOfField(node.fields[0], 'text').link, ORG_LINK_NODE)
    assert.deepEqual(node.data, [{ name: { value: 'Acme', args: ['7'] } }])
  })

  test('keeps the display variant inside the link', ({ assert }) => {
    const node = table([{ id: '7', status: 'active' }])
      .setFields([
        fields
          .enum('status', [{ value: 'active', label: 'Active', tone: 'success' }], {
            displayVariant: 'badge',
          })
          .configure({
            link: linkTo(
              () => ORG_DETAIL,
              (row: { id: string }) => [row.id]
            ),
          }),
      ])
      [TO_NODE](ctx)

    const field = nodeOfField(node.fields[0], 'enum')
    assert.equal(field.displayVariant, 'badge')
    assert.deepEqual(field.link, ORG_LINK_NODE)
    assert.deepEqual(node.data, [{ status: { value: 'active', args: ['7'] } }])
  })

  test('can link a complete group display', ({ assert }) => {
    const node = table([{ id: '7', city: 'London', country: 'UK' }])
      .setFields([
        fields.group('place', [fields.text('city'), fields.text('country')]).configure({
          link: linkTo(
            () => ORG_DETAIL,
            (row: { id: string }) => [row.id]
          ),
        }),
      ])
      [TO_NODE](ctx)

    const field = nodeOfField(node.fields[0], 'group')
    assert.deepEqual(field.link, ORG_LINK_NODE)
    assert.deepEqual(node.data, [
      {
        place: {
          value: { city: 'London', country: 'UK' },
          args: ['7'],
        },
      },
    ])
  })
})

test.group('Table | defect reporting', () => {
  test('report an absent field with row context', ({ assert }) => {
    const { defects, reporter } = captureDefects()

    table([{}])
      .setFields([fields.text('email')])
      .onDefect(reporter)
      [TO_NODE](ctx)

    assert.lengthOf(defects, 1)
    assert.deepInclude(defects[0]!, { index: 0, field: 'email', kind: 'text', value: undefined })
    assert.include(defects[0]!.reason, 'missing')
  })

  test('report a conversion failure with the raw value', ({ assert }) => {
    const { defects, reporter } = captureDefects()

    table([{ balance: 'oops' }])
      .setFields([fields.number('balance')])
      .onDefect(reporter)
      [TO_NODE](ctx)

    assert.lengthOf(defects, 1)
    assert.deepInclude(defects[0]!, { index: 0, field: 'balance', kind: 'number', value: 'oops' })
    assert.include(defects[0]!.reason, 'oops')
  })

  test('locate each defect by its row index', ({ assert }) => {
    const { defects, reporter } = captureDefects()

    table([{ n: 1 }, { n: 'bad' }, {}])
      .setFields([fields.number('n')])
      .onDefect(reporter)
      [TO_NODE](ctx)

    assert.deepEqual(
      defects.map((defect) => defect.index),
      [1, 2]
    )
  })

  test('warn to the console by default without throwing', ({ assert }) => {
    const builder = table([{ n: 'x' }]).setFields([fields.number('n')])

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
    expectTypeOf(table([]).setFields([])[TO_NODE](ctx)).toExtend<TableNode>()
  })

  test('accept a field reading a subset of the rows', () => {
    const price = fields
      .number('price', { displayVariant: { kind: 'currency' } })
      .configure((row: { currency: string }) => ({ displayVariant: { currency: row.currency } }))

    table([{ price: 1, currency: 'BRL', extra: true }]).setFields([price])
  })

  test('refuse a field configured for rows this table does not have', () => {
    const price = fields
      .number('price', { displayVariant: { kind: 'currency' } })
      .configure((row: { code: string }) => ({ displayVariant: { currency: row.code } }))

    // @ts-expect-error the field reads a record these rows cannot supply
    table([{ price: 1, currency: 'BRL' }]).setFields([price])
  })

  test('separate navigation attachments from standalone visit controls', () => {
    linkTo(
      () => ORG_DETAIL,
      ['7'],
      // @ts-expect-error A link attachment does not own control presentation.
      { text: 'View org' }
    )

    table([{ id: '7', name: 'Acme' }])
      .setFields([fields.text('name')])
      .setRowActions([
        // @ts-expect-error A row action must define a standalone control.
        linkTo(() => ORG_DETAIL, ['7']),
      ])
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
    const node = table([]).setFields(columns)[TO_NODE](ctx)

    assert.notProperty(node, 'footer')
  })

  test('emit each line with its values under the columns they belong to', ({ assert }) => {
    const node = table([])
      .setFields(columns)
      .withFooter([
        { label: 'Subtotal', values: { lineTotal: 896.97 } },
        { label: 'Total', values: { quantity: 6, lineTotal: 986.67 } },
      ])
      [TO_NODE](ctx)

    // The code sits on the field node, so the values stay plain numbers.
    assert.deepEqual(node.footer, [
      { label: 'Subtotal', values: { lineTotal: 896.97 } },
      { label: 'Total', values: { quantity: 6, lineTotal: 986.67 } },
    ])
  })

  test('convert a footer value against its own column', ({ assert }) => {
    const node = table([])
      .setFields(columns)
      .withFooter([{ label: 'Subtotal', values: { lineTotal: '896.97' } }])
      [TO_NODE](ctx)

    // The column is a number, so the string arrives as one — the same
    // conversion the rows above it get.
    assert.deepEqual(node.footer?.[0]!.values, { lineTotal: 896.97 })
  })

  test('take a value left undefined as nothing to show rather than a mistake', ({ assert }) => {
    const node = table([])
      .setFields(columns)
      .onDefect(() => {})
      .withFooter([{ label: 'Tax', values: { lineTotal: undefined } }])
      [TO_NODE](ctx)

    assert.deepEqual(node.footer?.[0]!.values, { lineTotal: null })
  })

  test('throw when a footer row names a field the table does not have', ({ assert }) => {
    assert.throws(
      () =>
        table([])
          .setFields(columns)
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
        table([])
          .setFields(columns)
          .withFooter([{ label: 'Total', values: { item: 'x' } }])
          [TO_NODE](ctx),
      E_FOOTER_LABEL_HAS_NO_ROOM,
      /first field/
    )
  })

  test('replace the footer rather than adding to it', ({ assert }) => {
    const node = table([])
      .setFields(columns)
      .withFooter([{ label: 'Subtotal', values: { lineTotal: 1 } }])
      .withFooter([{ label: 'Total', values: { lineTotal: 2 } }])
      [TO_NODE](ctx)

    assert.lengthOf(node.footer!, 1)
    assert.equal(node.footer![0]!.label, 'Total')
  })

  test('accept only the names this table has', ({ expectTypeOf }) => {
    expectTypeOf(table([]).setFields(columns).withFooter).toBeCallableWith([
      { label: 'Total', values: { lineTotal: 1 } },
    ])
  })
})

test.group('Table | state members', () => {
  test('emit pagination with the address, the identity and the total', ({ assert }) => {
    const paginator = definePaginator({ perPage: 50 })
    const owner = view('list', { paginator })

    const node = table([])
      .setFields([fields.number('id')])
      .setPaginator(owner.state.paginator, { total: 120 })
      [TO_NODE](ctx)

    assert.deepEqual(node.pagination, {
      resource: 'orders',
      view: 'list',
      keyword: 'p',
      definesResult: false,
      dependsOnResult: true,
      param: 'page',
      perPage: 50,
      total: 120,
    })
  })

  test('emit the zone scope and no total when neither was given', ({ assert }) => {
    const paginator = definePaginator({ perPage: 20, param: 'customers_page' })
    const owner = zone('activity', { paginator }, () => table([]).setFields([]))

    const node = table([])
      .setFields([fields.number('id')])
      .setPaginator(owner.state.paginator)
      [TO_NODE](ctx)

    assert.deepEqual(node.pagination, {
      resource: 'orders',
      view: 'list',
      zone: 'activity',
      keyword: 'p',
      definesResult: false,
      dependsOnResult: true,
      param: 'customers_page',
      perPage: 20,
    })
  })

  test('emit sorting with the declared columns and no applied state', ({ assert }) => {
    const sorter = defineSorter({ columns: [fields.date('created'), fields.text('title')] })
    const owner = view('list', { sorter })
    const searchCtx = new RequestContext({
      kind: 'view',
      resource: 'orders',
      name: 'list',
      // The applied sort is URL state the client reads itself; the member
      // carries none of it, whatever the request arrived with.
      search: { s: { by: '-created,title' } },
    })

    const node = table([])
      .setFields([fields.number('id')])
      .setSorter(owner.state.sorter)
      [TO_NODE](searchCtx)

    assert.deepEqual(node.sorting, {
      resource: 'orders',
      view: 'list',
      keyword: 's',
      definesResult: true,
      dependsOnResult: false,
      param: 'by',
      columns: ['created', 'title'],
    })
  })

  test('emit the args the view was addressed with, on both members', ({ assert }) => {
    const paginator = definePaginator({ perPage: 50 })
    const sorter = defineSorter({ columns: [fields.date('created')] })
    const owner = view('detail', { paginator, sorter })
    const searchCtx = new RequestContext({
      kind: 'view',
      resource: 'orders',
      name: 'detail',
      args: ['42'],
    })

    const node = table([])
      .setFields([fields.number('id')])
      .setPaginator(owner.state.paginator)
      .setSorter(owner.state.sorter)
      [TO_NODE](searchCtx)

    assert.deepEqual(node.pagination, {
      resource: 'orders',
      view: 'detail',
      args: ['42'],
      keyword: 'p',
      definesResult: false,
      dependsOnResult: true,
      param: 'page',
      perPage: 50,
    })
    assert.deepEqual(node.sorting, {
      resource: 'orders',
      view: 'detail',
      args: ['42'],
      keyword: 's',
      definesResult: true,
      dependsOnResult: false,
      param: 'by',
      columns: ['created'],
    })
  })

  test('leave both members off entirely when no binding was placed', ({ assert }) => {
    const node = table([])
      .setFields([fields.number('id')])
      [TO_NODE](ctx)

    assert.notProperty(node, 'pagination')
    assert.notProperty(node, 'sorting')
  })

  test('refuse a sorter and a paginator with different scopes', ({ assert }) => {
    const paginator = definePaginator({ perPage: 50 })
    const sorter = defineSorter({ columns: [fields.date('created')] })
    const owner = view('list', { paginator })
    const queue = zone('queue', { sorter }, () => table([]).setFields([]))

    assert.throws(
      () =>
        table([])
          .setFields([fields.number('id')])
          .setPaginator(owner.state.paginator)
          .setSorter(queue.state.sorter)
          [TO_NODE](ctx),
      'The table\'s sorter ("queue") and paginator ("the view") write to different scopes. Register both on one scope.'
    )
  })
})
