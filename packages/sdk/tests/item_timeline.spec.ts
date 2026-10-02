/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'
import type { ItemTimelineNode } from '@backlit/contract'

import { TO_NODE } from '../src/symbols.ts'
import { view } from '../src/builders/view.ts'
import { timeline } from '../src/builders/timeline.ts'
import { definePaginator } from '../src/paginator.ts'
import { fields } from '../src/builders/fields/main.ts'
import { visitTo } from '../src/builders/visit_target.ts'
import type { ItemTimelineBuilder } from '../src/builders/item_timeline.ts'
import type { RecordTimelineBuilder } from '../src/builders/record_timeline.ts'
import { E_TIMELINE_WITHOUT_TIME, E_TIMELINE_WITHOUT_TITLE } from '../src/errors.ts'
import { captureDefects, ORG_DETAIL, ORG_LINK, viewContext } from './helpers.ts'

const ctx = viewContext({ resource: 'incidents', name: 'detail', params: [] })

type Event =
  | { kind: 'triggered'; at: number; sentence: string; severity: 'high' | 'low' }
  | { kind: 'note'; at: number; sentence: string; note: string }

const severities = [
  { value: 'high', label: 'High', tone: 'danger' },
  { value: 'low', label: 'Low', tone: 'neutral' },
] as const

test.group('Item timeline | structure', () => {
  test('describe each row on its own, with the field beside its value', ({ assert }) => {
    const events: Event[] = [
      { kind: 'triggered', at: 0, sentence: 'Checkout latency high', severity: 'high' },
      { kind: 'note', at: 60_000, sentence: 'Anita added a note', note: 'Rolling back.' },
    ]

    const node = timeline(events, (item, row) => {
      if (row.kind === 'triggered') {
        item.setFields({
          marker: fields.enum('severity', severities),
          time: fields.date('at'),
          title: fields.text('sentence'),
        })
        return
      }

      item.setFields({
        time: fields.date('at'),
        title: fields.text('sentence'),
        body: fields.text('note'),
      })
    })[TO_NODE](ctx)

    assert.deepEqual(node, {
      kind: 'item-timeline',
      data: [
        {
          marker: [
            {
              field: {
                kind: 'enum',
                name: 'severity',
                label: '',
                options: [
                  { value: 'high', label: 'High', tone: 'danger' },
                  { value: 'low', label: 'Low', tone: 'neutral' },
                ],
              },
              value: 'high',
            },
          ],
          time: [
            { field: { kind: 'date', name: 'at', label: '' }, value: new Date(0).toISOString() },
          ],
          title: [
            {
              field: { kind: 'text', name: 'sentence', label: '' },
              value: 'Checkout latency high',
            },
          ],
        },
        {
          time: [
            {
              field: { kind: 'date', name: 'at', label: '' },
              value: new Date(60_000).toISOString(),
            },
          ],
          title: [
            { field: { kind: 'text', name: 'sentence', label: '' }, value: 'Anita added a note' },
          ],
          body: [{ field: { kind: 'text', name: 'note', label: '' }, value: 'Rolling back.' }],
        },
      ],
    })
  })

  test('carry the density when one was chosen', ({ assert }) => {
    const node = timeline([], () => {})
      .setDensity('compact')
      [TO_NODE](ctx)

    assert.deepEqual(node, { kind: 'item-timeline', density: 'compact', data: [] })
  })
})

test.group('Item timeline | targets', () => {
  test('carry the click and the actions complete on the item', ({ assert }) => {
    const node = timeline([{ id: '7', at: 0, sentence: 'Called Acme' }], (item) => {
      item
        .setFields({ time: fields.date('at'), title: fields.text('sentence') })
        .onClick(ORG_LINK)
        .setActions([visitTo(ORG_DETAIL, (row: { id: string }) => [row.id], { text: 'View org' })])
    })[TO_NODE](ctx)

    assert.deepEqual(node.data[0]!.click, {
      kind: 'link',
      resource: 'orgs',
      view: 'detail',
      args: ['7'],
    })
    assert.deepEqual(node.data[0]!.actions, [
      { kind: 'visit', resource: 'orgs', view: 'detail', args: ['7'], text: 'View org' },
    ])
  })
})

test.group('Item timeline | limits', () => {
  test('refuse an item without a time', ({ assert }) => {
    assert.throws(
      () =>
        timeline([{ a: 'x' }], (item) => item.setFields({ title: fields.text('a') } as never))[
          TO_NODE
        ](ctx),
      new E_TIMELINE_WITHOUT_TIME().message
    )
  })

  test('refuse an item without a title', ({ assert }) => {
    assert.throws(
      () =>
        timeline([{ at: 0 }], (item) => item.setFields({ time: fields.date('at') } as never))[
          TO_NODE
        ](ctx),
      new E_TIMELINE_WITHOUT_TITLE().message
    )
  })
})

test.group('Item timeline | defect reporting', () => {
  test('report an absent field with the item index', ({ assert }) => {
    const { defects, reporter } = captureDefects()

    timeline([{ at: 0, sentence: 'ok' }, { at: 0 }], (item) =>
      item.setFields({ time: fields.date('at'), title: fields.text('sentence') })
    )
      .onDefect(reporter)
      [TO_NODE](ctx)

    assert.lengthOf(defects, 1)
    assert.deepInclude(defects[0]!, { index: 1, field: 'sentence', kind: 'text' })
  })
})

test.group('Item timeline | state members', () => {
  test('emit pagination with the address, the identity and the total', ({ assert }) => {
    const paginator = definePaginator({ perPage: 25 })
    const owner = view('detail', { paginator })

    const node = timeline([], () => {})
      .setPaginator(owner.state.paginator, { total: 12 })
      [TO_NODE](ctx)

    assert.deepEqual(node.pagination, {
      address: { kind: 'view', resource: 'incidents', name: 'detail' },
      keyword: 'p',
      definesResult: false,
      dependsOnResult: true,
      param: 'page',
      perPage: 25,
      total: 12,
    })
  })
})

test.group('Item timeline | types', () => {
  test('pick the builder from the callback', ({ expectTypeOf }) => {
    expectTypeOf(timeline([{ a: 'x' }])).toEqualTypeOf<RecordTimelineBuilder<{ a: string }>>()
    expectTypeOf(timeline([{ a: 'x' }], () => {})).toEqualTypeOf<
      ItemTimelineBuilder<{ a: string }>
    >()
  })

  test('emit a node assignable to the contract type', ({ expectTypeOf }) => {
    expectTypeOf(timeline([], () => {})[TO_NODE](ctx)).toExtend<ItemTimelineNode>()
  })
})
