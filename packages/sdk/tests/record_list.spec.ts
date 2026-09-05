/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'
import type { RecordListNode } from '@backlit/contract'

import { TO_NODE } from '../src/symbols.ts'
import { list } from '../src/builders/list.ts'
import { zone } from '../src/builders/zone.ts'
import { view } from '../src/builders/view.ts'
import { defineSorter } from '../src/sorter.ts'
import { definePaginator } from '../src/paginator.ts'
import { fields } from '../src/builders/fields/main.ts'
import { visitTo } from '../src/builders/visit_target.ts'
import { captureDefects, ORG_DETAIL, ORG_LINK, ORG_LINK_NODE, viewContext } from './helpers.ts'
import { E_LIST_POSITION_OVERFULL, E_LIST_WITHOUT_TITLE } from '../src/errors.ts'

const ctx = viewContext({ resource: 'viewings', name: 'list', params: [] })

test.group('Record list | structure', () => {
  test('emit a record list node with its fields keyed by position', ({ assert }) => {
    const node = list([{ at: 0, title: 'Prestige Lakeside', who: 'Anita', status: 'ok' }])
      .setFields({
        leading: fields.date('at'),
        title: fields.text('title'),
        description: [fields.text('who')],
        trailing: fields.text('status'),
      })
      [TO_NODE](ctx)

    assert.deepEqual(node, {
      kind: 'record-list',
      fields: {
        leading: [{ kind: 'date', name: 'at', label: '' }],
        title: [{ kind: 'text', name: 'title', label: '' }],
        description: [{ kind: 'text', name: 'who', label: '' }],
        trailing: [{ kind: 'text', name: 'status', label: '' }],
      },
      data: [
        { at: new Date(0).toISOString(), title: 'Prestige Lakeside', who: 'Anita', status: 'ok' },
      ],
    })
  })

  test('leave an unfilled position off the node', ({ assert }) => {
    const node = list([])
      .setFields({ title: fields.text('title') })
      [TO_NODE](ctx)

    assert.deepEqual(node.fields, { title: [{ kind: 'text', name: 'title', label: '' }] })
    assert.notProperty(node, 'density')
    assert.notProperty(node, 'targets')
  })

  test('carry only the named field values, nothing undeclared', ({ assert }) => {
    const node = list([{ title: 'Acme', internal: 'secret' }])
      .setFields({ title: fields.text('title') })
      [TO_NODE](ctx)

    assert.deepEqual(node.data, [{ title: 'Acme' }])
  })

  test('build a value once when a field fills two positions', ({ assert }) => {
    const node = list([{ side: 'buyer' }])
      .setFields({
        leading: fields.text('side', { label: 'Side' }),
        title: fields.text('side', { label: 'From' }),
      })
      [TO_NODE](ctx)

    assert.deepEqual(node.fields, {
      leading: [{ kind: 'text', name: 'side', label: 'Side' }],
      title: [{ kind: 'text', name: 'side', label: 'From' }],
    })
    assert.deepEqual(node.data, [{ side: 'buyer' }])
  })

  test('replace every position when setFields is called again', ({ assert }) => {
    const node = list([{ a: 'x', b: 'y' }])
      .setFields({ title: fields.text('a'), description: fields.text('b') })
      .setFields({ title: fields.text('b') })
      [TO_NODE](ctx)

    assert.deepEqual(node.fields, { title: [{ kind: 'text', name: 'b', label: '' }] })
    assert.deepEqual(node.data, [{ b: 'y' }])
  })

  test('carry the density when one was chosen', ({ assert }) => {
    const node = list([])
      .setFields({ title: fields.text('title') })
      .setDensity('compact')
      [TO_NODE](ctx)

    assert.equal(node.density, 'compact')
  })
})

test.group('Record list | limits', () => {
  test('refuse a list without a title', ({ assert }) => {
    assert.throws(
      () => list([]).setFields({ title: [] })[TO_NODE](ctx),
      new E_LIST_WITHOUT_TITLE().message
    )
  })

  test('refuse more than a stacked pair at the leading position', ({ assert }) => {
    assert.throws(
      () =>
        list([])
          .setFields({
            leading: [fields.text('a'), fields.text('b'), fields.text('c')],
            title: fields.text('t'),
          })
          [TO_NODE](ctx),
      new E_LIST_POSITION_OVERFULL(['leading', 2]).message
    )
  })

  test('refuse more than a stacked pair at the trailing position', ({ assert }) => {
    assert.throws(
      () =>
        list([])
          .setFields({
            title: fields.text('t'),
            trailing: [fields.text('a'), fields.text('b'), fields.text('c')],
          })
          [TO_NODE](ctx),
      new E_LIST_POSITION_OVERFULL(['trailing', 2]).message
    )
  })

  test('refuse more than four meta fields', ({ assert }) => {
    assert.throws(
      () =>
        list([])
          .setFields({
            title: fields.text('t'),
            meta: [
              fields.text('a'),
              fields.text('b'),
              fields.text('c'),
              fields.text('d'),
              fields.text('e'),
            ],
          })
          [TO_NODE](ctx),
      new E_LIST_POSITION_OVERFULL(['meta', 4]).message
    )
  })

  test('accept any number of fields at the title and the description', ({ assert }) => {
    const node = list([])
      .setFields({
        title: [fields.text('a'), fields.text('b'), fields.text('c')],
        description: [fields.text('d'), fields.text('e'), fields.text('f')],
      })
      [TO_NODE](ctx)

    assert.lengthOf(node.fields.title, 3)
    assert.lengthOf(node.fields.description!, 3)
  })
})

test.group('Record list | targets', () => {
  test('hoist the row click once and reference it from every row', ({ assert }) => {
    const node = list([{ id: '7', name: 'Acme' }])
      .setFields({ title: fields.text('name') })
      .onRowClick(ORG_LINK)
      [TO_NODE](ctx)

    assert.deepEqual(node.targets, [ORG_LINK_NODE])
    assert.deepEqual(node.data, [{ name: 'Acme', $click: { target: 0, args: ['7'] } }])
  })

  test('emit the row actions in declared order with their per-record halves', ({ assert }) => {
    const node = list([{ id: '7', name: 'Acme' }])
      .setFields({ title: fields.text('name') })
      .onRowClick(ORG_LINK)
      .setRowActions([
        visitTo(ORG_DETAIL, (row: { id: string }) => [row.id], { text: 'View org', icon: 'eye' }),
      ])
      [TO_NODE](ctx)

    assert.deepEqual(node.targets, [ORG_LINK_NODE, { ...ORG_LINK_NODE, kind: 'visit' }])
    assert.deepEqual(node.data, [
      {
        name: 'Acme',
        $click: { target: 0, args: ['7'] },
        $actions: [{ target: 1, args: ['7'], text: 'View org', icon: 'eye' }],
      },
    ])
  })
})

test.group('Record list | defect reporting', () => {
  test('report an absent field with row context', ({ assert }) => {
    const { defects, reporter } = captureDefects()

    list([{}])
      .setFields({ title: fields.text('email') })
      .onDefect(reporter)
      [TO_NODE](ctx)

    assert.lengthOf(defects, 1)
    assert.deepInclude(defects[0]!, { index: 0, field: 'email', kind: 'text', value: undefined })
    assert.include(defects[0]!.reason, 'missing')
  })

  test('report a conversion failure once for a field at two positions', ({ assert }) => {
    const { defects, reporter } = captureDefects()

    list([{ balance: 'oops' }])
      .setFields({ title: fields.number('balance'), trailing: fields.number('balance') })
      .onDefect(reporter)
      [TO_NODE](ctx)

    assert.lengthOf(defects, 1)
    assert.deepInclude(defects[0]!, { index: 0, field: 'balance', kind: 'number', value: 'oops' })
  })
})

test.group('Record list | state members', () => {
  test('emit pagination with the address, the identity and the total', ({ assert }) => {
    const paginator = definePaginator({ perPage: 25 })
    const owner = view('list', { paginator })

    const node = list([])
      .setFields({ title: fields.text('title') })
      .setPaginator(owner.state.paginator, { total: 120 })
      [TO_NODE](ctx)

    assert.deepEqual(node.pagination, {
      resource: 'viewings',
      view: 'list',
      keyword: 'p',
      definesResult: false,
      dependsOnResult: true,
      param: 'page',
      perPage: 25,
      total: 120,
    })
  })

  test('emit sorting with the declared columns', ({ assert }) => {
    const sorter = defineSorter({ columns: [fields.date('scheduledAt'), fields.text('status')] })
    const owner = view('list', { sorter })

    const node = list([])
      .setFields({ title: fields.text('title') })
      .setSorter(owner.state.sorter)
      [TO_NODE](ctx)

    assert.deepEqual(node.sorting, {
      resource: 'viewings',
      view: 'list',
      keyword: 's',
      definesResult: true,
      dependsOnResult: false,
      param: 'by',
      columns: ['scheduledAt', 'status'],
    })
  })

  test('refuse a sorter and a paginator with different scopes', ({ assert }) => {
    const paginator = definePaginator({ perPage: 50 })
    const sorter = defineSorter({ columns: [fields.date('created')] })
    const owner = view('list', { paginator })
    const queue = zone('queue', { sorter }, () =>
      list([]).setFields({ title: fields.text('title') })
    )

    assert.throws(() =>
      list([])
        .setFields({ title: fields.text('title') })
        .setPaginator(owner.state.paginator)
        .setSorter(queue.state.sorter)
        [TO_NODE](ctx)
    )
  })
})

test.group('Record list | types', () => {
  test('emit a node assignable to the contract type', ({ expectTypeOf }) => {
    expectTypeOf(
      list([])
        .setFields({ title: fields.text('t') })
        [TO_NODE](ctx)
    ).toExtend<RecordListNode>()
  })

  test('require a title', () => {
    // @ts-expect-error title is the one position every list must fill
    list([]).setFields({ description: fields.text('d') })
  })
})
