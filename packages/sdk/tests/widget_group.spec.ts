/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'
import type { WidgetGroupNode } from '@backlit/contract'

import { section } from '../src/builders/section.ts'
import { RESOLVE, RESOLVE_FOR } from '../src/symbols.ts'
import { widgets } from '../src/builders/widgets/factory.ts'

test.group('Widget group', () => {
  test('emit a widget-group node carrying no chrome of its own', async ({ assert }) => {
    const node = await widgets.group([])[RESOLVE]({})

    assert.deepEqual(node, { kind: 'widget-group', slots: { content: [] } })
  })

  test('find nothing for a zone that is not below it', async ({ assert }) => {
    const found = await widgets.group([])[RESOLVE_FOR]({}, 'revenue')

    assert.isUndefined(found)
  })

  test('sit in a section, which is where a group is named', async ({ assert }) => {
    const node = await section('Revenue')
      .useContent([widgets.group([])])
      [RESOLVE]({})

    assert.equal(node.slots.content[0]!.kind, 'widget-group')
  })

  test('emit a node assignable to the contract type', async ({ expectTypeOf }) => {
    expectTypeOf(await widgets.group([])[RESOLVE]({})).toExtend<WidgetGroupNode>()
  })
})
