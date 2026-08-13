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
import { fields } from '../src/builders/fields/main.ts'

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
        table()
          .setFields([fields.number('id')])
          .withData([{ id: '7' }])
          .onDefect(() => {}),
      ])
      [RESOLVE](new RequestContext(request))

    assert.lengthOf(node.slots.content, 1)
    assert.equal(node.slots.content[0]!.kind, 'table')
  })

  test('descend into a container and keep the authored order', async ({ assert }) => {
    const node = await view('dashboard')
      .setContent([
        section('Revenue').setContent([table().setFields([]).withData([])]),
        table().setFields([]).withData([]),
      ])
      [RESOLVE](new RequestContext(request))

    assert.deepEqual(
      node.slots.content.map((block) => block.kind),
      ['section', 'table']
    )
  })

  test('emit a node assignable to the contract type', async ({ expectTypeOf }) => {
    expectTypeOf(
      await view('x').setContent([])[RESOLVE](new RequestContext(request))
    ).toExtend<ViewNode>()
  })
})
