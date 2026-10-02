/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'
import type { ItemListNode } from '@backlit/contract'

import { TO_NODE } from '../src/symbols.ts'
import { list } from '../src/builders/list.ts'
import { view } from '../src/builders/view.ts'
import { defineResource } from '../src/resource.ts'
import { definePaginator } from '../src/paginator.ts'
import { fields } from '../src/builders/fields/main.ts'
import { visitTo } from '../src/builders/visit_target.ts'
import { submitTo } from '../src/builders/action_target.ts'
import type { ItemListBuilder } from '../src/builders/item_list.ts'
import type { RecordListBuilder } from '../src/builders/record_list.ts'
import { E_LIST_POSITION_OVERFULL, E_LIST_WITHOUT_TITLE } from '../src/errors.ts'
import { captureDefects, ORG_DETAIL, ORG_LINK, stubSchema, viewContext } from './helpers.ts'

const ctx = viewContext({ resource: 'feed', name: 'list', params: [] })

type Event =
  | { kind: 'ticket'; id: string; actor: string; opened: number }
  | { kind: 'pr'; id: string; bot: string; checks: 'green' | 'red' }

function makeOrders() {
  const orders = defineResource('orders', [
    fields.text('id'),
    fields.number('amount'),
    fields.text('reason'),
  ])
  const refund = orders
    .action('refund', ['id'], stubSchema<{ amount: number; reason: string }>())
    .use(() => {})

  return { orders, refund }
}

test.group('Item list | structure', () => {
  test('describe each row on its own, with the field beside its value', ({ assert }) => {
    const events: Event[] = [
      { kind: 'ticket', id: 't1', actor: 'Anita', opened: 0 },
      { kind: 'pr', id: 'p1', bot: 'coderabbit', checks: 'red' },
    ]

    const node = list(events, (item, row) => {
      if (row.kind === 'ticket') {
        item.setFields({
          title: fields.text('actor'),
          trailing: fields.date('opened'),
        })
        return
      }

      item.setFields({
        title: fields.text('bot'),
        meta: fields.enum('checks', [
          { value: 'green', label: 'Green' },
          { value: 'red', label: 'Red' },
        ]),
      })
    })[TO_NODE](ctx)

    assert.deepEqual(node, {
      kind: 'item-list',
      data: [
        {
          title: [{ field: { kind: 'text', name: 'actor', label: '' }, value: 'Anita' }],
          trailing: [
            {
              field: { kind: 'date', name: 'opened', label: '' },
              value: new Date(0).toISOString(),
            },
          ],
        },
        {
          title: [{ field: { kind: 'text', name: 'bot', label: '' }, value: 'coderabbit' }],
          meta: [
            {
              field: {
                kind: 'enum',
                name: 'checks',
                label: '',
                options: [
                  { value: 'green', label: 'Green' },
                  { value: 'red', label: 'Red' },
                ],
              },
              value: 'red',
            },
          ],
        },
      ],
    })
  })

  test('leave a position off the item when none of its fields has a value', ({ assert }) => {
    const node = list([{ title: 'Acme' }], (item) => {
      item.setFields({ title: fields.text('title'), description: fields.text('missing') })
    })
      .onDefect(() => {})
      [TO_NODE](ctx)

    assert.deepEqual(node.data, [
      { title: [{ field: { kind: 'text', name: 'title', label: '' }, value: 'Acme' }] },
    ])
  })

  test('carry the density when one was chosen', ({ assert }) => {
    const node = list([], () => {})
      .setDensity('compact')
      [TO_NODE](ctx)

    assert.deepEqual(node, { kind: 'item-list', density: 'compact', data: [] })
  })
})

test.group('Item list | targets', () => {
  test('carry the click as one complete link', ({ assert }) => {
    const node = list([{ id: '7', name: 'Acme' }], (item) => {
      item.setFields({ title: fields.text('name') }).onClick(ORG_LINK)
    })[TO_NODE](ctx)

    assert.deepEqual(node.data, [
      {
        title: [{ field: { kind: 'text', name: 'name', label: '' }, value: 'Acme' }],
        click: { kind: 'link', resource: 'orgs', view: 'detail', args: ['7'] },
      },
    ])
  })

  test('carry each action complete, with the row half folded in', ({ assert }) => {
    const { orders, refund } = makeOrders()
    const node = list([{ id: 42, amount: '12.50', reason: 'Damaged' }], (item) => {
      item.setFields({ title: fields.text('reason') }).setActions([
        visitTo(ORG_DETAIL, (row: { id: number }) => [row.id], { text: 'View', icon: 'eye' }),
        submitTo(refund, (row: { id: number }) => [row.id], { text: 'Refund' })
          .setDialog((row) => ({ title: `Refund order ${row.id}?`, submitLabel: 'Refund' }))
          .setFields(orders.pick('amount', 'reason')),
      ])
    })[TO_NODE](ctx)

    assert.deepEqual(node.data[0]!.actions, [
      { kind: 'visit', resource: 'orgs', view: 'detail', args: [42], text: 'View', icon: 'eye' },
      {
        kind: 'action',
        text: 'Refund',
        dialog: { title: 'Refund order 42?' },
        form: {
          kind: 'form',
          target: { resource: 'orders', action: 'refund', args: ['42'] },
          initial: { amount: 12.5, reason: 'Damaged' },
          submit: { label: 'Refund' },
          slots: {
            content: [
              {
                kind: 'form-fields',
                fields: [
                  { kind: 'number', name: 'amount', label: '' },
                  { kind: 'text', name: 'reason', label: '' },
                ],
              },
            ],
          },
        },
      },
    ])
  })

  test('carry a disabled action without a form', ({ assert }) => {
    const { refund } = makeOrders()
    const node = list([{ id: 42, reason: 'Damaged' }], (item) => {
      item
        .setFields({ title: fields.text('reason') })
        .setActions([
          submitTo(refund, (row: { id: number }) => [row.id], { text: 'Refund', disabled: true }),
        ])
    })[TO_NODE](ctx)

    assert.deepEqual(node.data[0]!.actions, [{ kind: 'action', text: 'Refund', disabled: true }])
  })

  test('leave a skipped action off the item', ({ assert }) => {
    const node = list([{ id: '7', name: 'Acme' }], (item) => {
      item
        .setFields({ title: fields.text('name') })
        .setActions([
          visitTo(ORG_DETAIL, (row: { id: string }) => [row.id], { text: 'View', skip: true }),
        ])
    })[TO_NODE](ctx)

    assert.notProperty(node.data[0]!, 'actions')
  })
})

test.group('Item list | limits', () => {
  test('refuse an item without a title', ({ assert }) => {
    assert.throws(
      () =>
        list([{ a: 'x' }], (item) => item.setFields({ meta: fields.text('a') } as never))[TO_NODE](
          ctx
        ),
      new E_LIST_WITHOUT_TITLE().message
    )
  })

  test('refuse a meta position with more than four fields', ({ assert }) => {
    assert.throws(
      () =>
        list([{ a: 'x' }], (item) =>
          item.setFields({
            title: fields.text('a'),
            meta: [
              fields.text('a'),
              fields.text('a'),
              fields.text('a'),
              fields.text('a'),
              fields.text('a'),
            ],
          })
        )[TO_NODE](ctx),
      new E_LIST_POSITION_OVERFULL(['meta', 4]).message
    )
  })
})

test.group('Item list | defect reporting', () => {
  test('report an absent field with the item index', ({ assert }) => {
    const { defects, reporter } = captureDefects()

    list([{ email: 'a@b.c' }, {}], (item) => item.setFields({ title: fields.text('email') }))
      .onDefect(reporter)
      [TO_NODE](ctx)

    assert.lengthOf(defects, 1)
    assert.deepInclude(defects[0]!, { index: 1, field: 'email', kind: 'text', value: undefined })
    assert.include(defects[0]!.reason, 'missing')
  })
})

test.group('Item list | state members', () => {
  test('emit pagination with the address, the identity and the total', ({ assert }) => {
    const paginator = definePaginator({ perPage: 25 })
    const owner = view('list', { paginator })

    const node = list([], () => {})
      .setPaginator(owner.state.paginator, { total: 120 })
      [TO_NODE](ctx)

    assert.deepEqual(node.pagination, {
      address: { kind: 'view', resource: 'feed', name: 'list' },
      keyword: 'p',
      definesResult: false,
      dependsOnResult: true,
      param: 'page',
      perPage: 25,
      total: 120,
    })
  })
})

test.group('Item list | types', () => {
  test('pick the builder from the callback', ({ expectTypeOf }) => {
    expectTypeOf(list([{ a: 'x' }])).toEqualTypeOf<RecordListBuilder<{ a: string }>>()
    expectTypeOf(list([{ a: 'x' }], () => {})).toEqualTypeOf<ItemListBuilder<{ a: string }>>()
  })

  test('hand the callback the row type', ({ expectTypeOf }) => {
    list([{ a: 'x' }], (item, row) => {
      expectTypeOf(row).toEqualTypeOf<{ a: string }>()
      item.setFields({ title: fields.text('a') })
    })
  })

  test('emit a node assignable to the contract type', ({ expectTypeOf }) => {
    expectTypeOf(list([], () => {})[TO_NODE](ctx)).toExtend<ItemListNode>()
  })
})
