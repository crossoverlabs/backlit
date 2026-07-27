/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'

import { ResolveContext } from '../src/resolve_context.ts'

/** The view these builders are resolved under; no zone reads it here. */
const request = { resource: 'orders', view: 'list' }
import type { ViewNode } from '@backlit/contract'

import { RESOLVE } from '../src/symbols.ts'
import { view } from '../src/builders/view.ts'
import { table } from '../src/builders/table.ts'
import { section } from '../src/builders/section.ts'
import { fields } from '../src/builders/fields/main.ts'

test.group('View', () => {
  test('emit a view node with an id and a content slot', async ({ assert }) => {
    const node = await view('users.list').useContent([])[RESOLVE](new ResolveContext(request))

    assert.deepEqual(node, { kind: 'view', id: 'users.list', slots: { content: [] } })
  })

  test('convert each content node through its builder', async ({ assert }) => {
    const node = await view('users.list')
      .useContent([
        table()
          .setColumns([fields.number('id')])
          .withData([{ id: '7' }])
          .onDefect(() => {}),
      ])
      [RESOLVE](new ResolveContext(request))

    assert.lengthOf(node.slots.content, 1)
    assert.equal(node.slots.content[0]!.kind, 'table')
  })

  test('descend into a container and keep the authored order', async ({ assert }) => {
    const node = await view('dashboard')
      .useContent([
        section('Revenue').useContent([table().setColumns([]).withData([])]),
        table().setColumns([]).withData([]),
      ])
      [RESOLVE](new ResolveContext(request))

    assert.deepEqual(
      node.slots.content.map((block) => block.kind),
      ['section', 'table']
    )
  })

  test('emit a node assignable to the contract type', async ({ expectTypeOf }) => {
    expectTypeOf(
      await view('x').useContent([])[RESOLVE](new ResolveContext(request))
    ).toExtend<ViewNode>()
  })
})
