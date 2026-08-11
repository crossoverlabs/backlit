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
import type { WidgetGroupNode } from '@backlit/contract'

import { section } from '../src/builders/section.ts'
import { RESOLVE, RESOLVE_FOR } from '../src/symbols.ts'
import { widgets } from '../src/builders/widgets/factory.ts'

test.group('Widget group', () => {
  test('emit a widget-group node carrying no chrome of its own', async ({ assert }) => {
    const node = await widgets.group([])[RESOLVE](new RequestContext(request))

    assert.deepEqual(node, { kind: 'widget-group', slots: { content: [] } })
  })

  test('find nothing for a zone that is not below it', async ({ assert }) => {
    const found = await widgets.group([])[RESOLVE_FOR](new RequestContext(request), 'revenue')

    assert.isUndefined(found)
  })

  test('sit in a section, which is where a group is named', async ({ assert }) => {
    const node = await section('Revenue')
      .useContent([widgets.group([])])
      [RESOLVE](new RequestContext(request))

    assert.equal(node.slots.content[0]!.kind, 'widget-group')
  })

  test('emit a node assignable to the contract type', async ({ expectTypeOf }) => {
    expectTypeOf(
      await widgets.group([])[RESOLVE](new RequestContext(request))
    ).toExtend<WidgetGroupNode>()
  })
})
