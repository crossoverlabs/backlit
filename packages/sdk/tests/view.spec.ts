/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'

import { RequestContext } from '../src/request_context.ts'

/** The view these builders are resolved under; no zone reads it here. */
const request = { kind: 'view' as const, resource: 'orders', name: 'list' }
import type { ViewNode } from '@backlit/contract'

import { RESOLVE } from '../src/symbols.ts'
import { view } from '../src/builders/view.ts'
import { table } from '../src/builders/table.ts'
import { section } from '../src/builders/section.ts'
import { defineResource } from '../src/resource.ts'
import { visitTo } from '../src/builders/visit_target.ts'
import { fields } from '../src/builders/fields/main.ts'

const STATUSES = [
  { value: 'paid', label: 'Paid' },
  { value: 'due', label: 'Due' },
] as const

/** A param-less list view, the shape an ancestor crumb points at. */
const orders = defineResource('orders', [fields.text('id')])
const orderList = orders.view('list').use(() => [])

test.group('View', () => {
  test('emit a view node carrying its address and a content slot', async ({ assert }) => {
    const node = await view('users.list').setContent([])[RESOLVE](new RequestContext(request))

    assert.deepEqual(node, {
      kind: 'view',
      resource: 'orders',
      name: 'users.list',
      slots: { content: [] },
    })
  })

  test('convert each content node through its builder', async ({ assert }) => {
    const node = await view('users.list')
      .setContent([
        table([{ id: '7' }])
          .setFields([fields.number('id')])
          .onDefect(() => {}),
      ])
      [RESOLVE](new RequestContext(request))

    assert.lengthOf(node.slots.content, 1)
    assert.equal(node.slots.content[0]!.kind, 'table')
  })

  test('descend into a container and keep the authored order', async ({ assert }) => {
    const node = await view('dashboard')
      .setContent([
        section('Revenue').setContent([table([]).setFields([])]),
        table([]).setFields([]),
      ])
      [RESOLVE](new RequestContext(request))

    assert.deepEqual(
      node.slots.content.map((block) => block.kind),
      ['section', 'table']
    )
  })

  test('carry the ancestors and the record as the breadcrumb ([[0184]])', async ({ assert }) => {
    const node = await view('show')
      .setBreadcrumb(
        { number: 'INV-1042', status: 'paid' },
        {
          ancestors: [visitTo(orderList, [], { text: 'Orders', icon: 'receipt' })],
          fields: [
            fields.text('number'),
            fields.enum('status', STATUSES, { displayVariant: 'badge' }),
          ],
        }
      )
      .setContent([])
      [RESOLVE](new RequestContext(request))

    assert.deepEqual(node.breadcrumb, {
      ancestors: [
        { kind: 'visit', resource: 'orders', view: 'list', text: 'Orders', icon: 'receipt' },
      ],
      record: {
        fields: [
          { kind: 'text', name: 'number', label: '' },
          {
            kind: 'enum',
            name: 'status',
            label: '',
            options: [
              { value: 'paid', label: 'Paid' },
              { value: 'due', label: 'Due' },
            ],
            // The badge is the enum's own display variant, not a role.
            displayVariant: 'badge',
          },
        ],
        data: { number: 'INV-1042', status: 'paid' },
      },
    })
  })

  test('carry the ancestors alone when the page has no record', async ({ assert }) => {
    const node = await view('list')
      .setTitle('Members')
      .setBreadcrumb({}, { ancestors: [visitTo(orderList, [], { text: 'Settings' })] })
      .setContent([])
      [RESOLVE](new RequestContext(request))

    // The header names the page with the title when there is no record, so
    // nothing here has to repeat it.
    assert.deepEqual(node.breadcrumb, {
      ancestors: [{ kind: 'visit', resource: 'orders', view: 'list', text: 'Settings' }],
    })
    assert.equal(node.title, 'Members')
  })

  test('accept an empty ancestor list beside a record', async ({ assert }) => {
    const node = await view('show')
      .setBreadcrumb({ number: 'INV-1042' }, { ancestors: [], fields: [fields.text('number')] })
      .setContent([])
      [RESOLVE](new RequestContext(request))

    assert.deepEqual(node.breadcrumb?.ancestors, [])
    assert.deepEqual(node.breadcrumb?.record?.data, { number: 'INV-1042' })
  })

  test('leave the breadcrumb off a view that never set one', async ({ assert }) => {
    const node = await view('list').setContent([])[RESOLVE](new RequestContext(request))

    assert.isFalse('breadcrumb' in node)
  })

  test('emit a node assignable to the contract type', async ({ expectTypeOf }) => {
    expectTypeOf(
      await view('x').setContent([])[RESOLVE](new RequestContext(request))
    ).toExtend<ViewNode>()
  })
})
