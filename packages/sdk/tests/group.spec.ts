/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'
import type { GroupNode } from '@backlit/contract'

import { table } from '../src/builders/table.ts'
import { group } from '../src/builders/group.ts'
import { section } from '../src/builders/section.ts'
import { embed } from '../src/builders/embed.ts'
import { defineResource } from '../src/resource.ts'
import { RESOLVE } from '../src/symbols.ts'
import { RequestContext } from '../src/request_context.ts'

/** The view these builders are resolved under. */
const request = { kind: 'view' as const, resource: 'orders', name: 'overview' }

test.group('Group', () => {
  test('emit a group node carrying no presentation properties', async ({ assert }) => {
    const node = await group([])[RESOLVE](new RequestContext(request))

    assert.deepEqual(node, { kind: 'group', slots: { content: [] } })
  })

  test('hold different block kinds in document order', async ({ assert }) => {
    const node = await group([table([]).setFields([]), section('Recent')])[RESOLVE](
      new RequestContext(request)
    )

    assert.deepEqual(
      node.slots.content.map((child) => child.kind),
      ['table', 'section']
    )
  })

  test('hold another group', async ({ assert }) => {
    const node = await group([group([section('Nested')])])[RESOLVE](new RequestContext(request))

    assert.equal(node.slots.content[0]?.kind, 'group')
  })

  test('hold an embedded zone', async ({ assert }) => {
    const recent = defineResource('orders', [])
      .zone('recent')
      .use(() => section('Recent'))
    const node = await group([embed(recent)])[RESOLVE](new RequestContext(request))

    assert.deepEqual(node, {
      kind: 'group',
      slots: {
        content: [
          {
            kind: 'zone',
            id: 'orders_recent',
            resource: 'orders',
            name: 'recent',
            slots: { content: [{ kind: 'section', title: 'Recent', slots: { content: [] } }] },
          },
        ],
      },
    })
  })

  test('emit a node assignable to the contract type', async ({ expectTypeOf }) => {
    expectTypeOf(await group([])[RESOLVE](new RequestContext(request))).toExtend<GroupNode>()
  })
})
