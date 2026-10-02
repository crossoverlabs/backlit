/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'
import type { RecordTimelineNode } from '@backlit/contract'

import { TO_NODE } from '../src/symbols.ts'
import { view } from '../src/builders/view.ts'
import { timeline } from '../src/builders/timeline.ts'
import { definePaginator } from '../src/paginator.ts'
import { fields } from '../src/builders/fields/main.ts'
import { visitTo } from '../src/builders/visit_target.ts'
import {
  E_TIMELINE_POSITION_OVERFULL,
  E_TIMELINE_WITHOUT_TIME,
  E_TIMELINE_WITHOUT_TITLE,
} from '../src/errors.ts'
import { captureDefects, ORG_DETAIL, ORG_LINK, ORG_LINK_NODE, viewContext } from './helpers.ts'

const ctx = viewContext({ resource: 'leads', name: 'detail', params: [] })

const kinds = [
  { value: 'call', label: 'Call' },
  { value: 'note', label: 'Note', tone: 'neutral' },
] as const

test.group('Record timeline | structure', () => {
  test('emit a record timeline node with its fields keyed by position', ({ assert }) => {
    const node = timeline([{ kind: 'call', at: 0, summary: 'Called Anita', note: 'No answer' }])
      .setFields({
        marker: fields.enum('kind', kinds),
        time: fields.date('at'),
        title: fields.text('summary'),
        body: fields.text('note'),
      })
      [TO_NODE](ctx)

    assert.deepEqual(node, {
      kind: 'record-timeline',
      fields: {
        marker: [
          {
            kind: 'enum',
            name: 'kind',
            label: '',
            options: [
              { value: 'call', label: 'Call' },
              { value: 'note', label: 'Note', tone: 'neutral' },
            ],
          },
        ],
        time: [{ kind: 'date', name: 'at', label: '' }],
        title: [{ kind: 'text', name: 'summary', label: '' }],
        body: [{ kind: 'text', name: 'note', label: '' }],
      },
      data: [
        { kind: 'call', at: new Date(0).toISOString(), summary: 'Called Anita', note: 'No answer' },
      ],
    })
  })

  test('leave an unfilled position off the node', ({ assert }) => {
    const node = timeline([])
      .setFields({ time: fields.date('at'), title: fields.text('summary') })
      [TO_NODE](ctx)

    assert.deepEqual(node.fields, {
      time: [{ kind: 'date', name: 'at', label: '' }],
      title: [{ kind: 'text', name: 'summary', label: '' }],
    })
    assert.notProperty(node, 'density')
    assert.notProperty(node, 'targets')
  })

  test('carry the density when one was chosen', ({ assert }) => {
    const node = timeline([])
      .setFields({ time: fields.date('at'), title: fields.text('summary') })
      .setDensity('compact')
      [TO_NODE](ctx)

    assert.equal(node.density, 'compact')
  })
})

test.group('Record timeline | limits', () => {
  test('refuse a timeline without a time', ({ assert }) => {
    assert.throws(
      () =>
        timeline([])
          .setFields({ title: fields.text('summary') } as never)
          [TO_NODE](ctx),
      new E_TIMELINE_WITHOUT_TIME().message
    )
  })

  test('refuse a timeline without a title', ({ assert }) => {
    assert.throws(
      () =>
        timeline([])
          .setFields({ time: fields.date('at') } as never)
          [TO_NODE](ctx),
      new E_TIMELINE_WITHOUT_TITLE().message
    )
  })

  test('refuse a meta position with more than four fields', ({ assert }) => {
    assert.throws(
      () =>
        timeline([])
          .setFields({
            time: fields.date('at'),
            title: fields.text('summary'),
            meta: [
              fields.text('a'),
              fields.text('b'),
              fields.text('c'),
              fields.text('d'),
              fields.text('e'),
            ],
          })
          [TO_NODE](ctx),
      new E_TIMELINE_POSITION_OVERFULL(['meta', 4]).message
    )
  })
})

test.group('Record timeline | targets', () => {
  test('hoist the row click and the row actions once and reference them from every row', ({
    assert,
  }) => {
    const node = timeline([{ id: '7', at: 0, summary: 'Called Acme' }])
      .setFields({ time: fields.date('at'), title: fields.text('summary') })
      .onRowClick(ORG_LINK)
      .setRowActions([
        visitTo(ORG_DETAIL, (row: { id: string }) => [row.id], { text: 'View org', icon: 'eye' }),
      ])
      [TO_NODE](ctx)

    assert.deepEqual(node.targets, [ORG_LINK_NODE, { ...ORG_LINK_NODE, kind: 'visit' }])
    assert.deepEqual(node.data, [
      {
        at: new Date(0).toISOString(),
        summary: 'Called Acme',
        $click: { target: 0, args: ['7'] },
        $actions: [{ target: 1, args: ['7'], text: 'View org', icon: 'eye' }],
      },
    ])
  })
})

test.group('Record timeline | defect reporting', () => {
  test('report an absent field with row context', ({ assert }) => {
    const { defects, reporter } = captureDefects()

    timeline([{ at: 0 }])
      .setFields({ time: fields.date('at'), title: fields.text('summary') })
      .onDefect(reporter)
      [TO_NODE](ctx)

    assert.lengthOf(defects, 1)
    assert.deepInclude(defects[0]!, { index: 0, field: 'summary', kind: 'text', value: undefined })
    assert.include(defects[0]!.reason, 'missing')
  })
})

test.group('Record timeline | state members', () => {
  test('emit pagination with the address, the identity and the total', ({ assert }) => {
    const paginator = definePaginator({ perPage: 25 })
    const owner = view('detail', { paginator })

    const node = timeline([])
      .setFields({ time: fields.date('at'), title: fields.text('summary') })
      .setPaginator(owner.state.paginator, { total: 120 })
      [TO_NODE](ctx)

    assert.deepEqual(node.pagination, {
      address: { kind: 'view', resource: 'leads', name: 'detail' },
      keyword: 'p',
      definesResult: false,
      dependsOnResult: true,
      param: 'page',
      perPage: 25,
      total: 120,
    })
  })
})

test.group('Record timeline | types', () => {
  test('emit a node assignable to the contract type', ({ expectTypeOf }) => {
    expectTypeOf(
      timeline([])
        .setFields({ time: fields.date('at'), title: fields.text('summary') })
        [TO_NODE](ctx)
    ).toExtend<RecordTimelineNode>()
  })
})
