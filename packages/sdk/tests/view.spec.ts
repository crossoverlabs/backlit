/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'
import type { ViewNode } from '@backlit/contract'

import { TO_NODE } from '../src/symbols.ts'
import { view } from '../src/builders/view.ts'
import { table } from '../src/builders/table.ts'
import { fields } from '../src/builders/fields/main.ts'

test.group('View', () => {
  test('emit a view node with an id and a content slot', ({ assert }) => {
    const node = view('users.list').useContent([])[TO_NODE]()

    assert.deepEqual(node, { kind: 'view', id: 'users.list', slots: { content: [] } })
  })

  test('convert each content node through its builder', ({ assert }) => {
    const node = view('users.list')
      .useContent([
        table()
          .setColumns([fields.number('id')])
          .withData([{ id: '7' }])
          .onDefect(() => {}),
      ])
      [TO_NODE]()

    assert.lengthOf(node.slots.content, 1)
    assert.equal(node.slots.content[0]!.kind, 'table')
    assert.deepEqual(node.slots.content[0]!.data, [{ id: 7 }])
  })

  test('emit a node assignable to the contract type', ({ expectTypeOf }) => {
    expectTypeOf(view('x').useContent([])[TO_NODE]()).toExtend<ViewNode>()
  })
})
