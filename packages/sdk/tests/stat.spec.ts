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
import type { StatWidget } from '@backlit/contract'

import { TO_NODE, RESOLVE } from '../src/symbols.ts'
import { widgets } from '../src/builders/widgets/factory.ts'

test.group('Stat widget', () => {
  test('emit a stat node with only its title and value', ({ assert }) => {
    const node = widgets.stat('Total revenue', '$48,120')[TO_NODE]()

    assert.deepEqual(node, { kind: 'stat', title: 'Total revenue', value: '$48,120' })
  })

  test('emit the value verbatim, formatting having happened in the producer', ({ assert }) => {
    const node = widgets.stat('Conversion', '3.2%')[TO_NODE]()

    assert.equal(node.value, '3.2%')
  })

  test('carry an icon name beside the title, and a tone', ({ assert }) => {
    const node = widgets
      .stat('Total revenue', '$48,120')
      .setIcon('revenue')
      .setTone('success')
      [TO_NODE]()

    assert.equal(node.titleIcon, 'revenue')
    assert.equal(node.tone, 'success')
  })

  test('carry the description flat, its icon only when one was named', ({ assert }) => {
    const bare = widgets.stat('Orders', '1,204').setDescription('12% up on last month')[TO_NODE]()
    const withIcon = widgets
      .stat('Orders', '1,204')
      .setDescription('12% up on last month', { icon: 'trending-up' })
      [TO_NODE]()

    assert.equal(bare.description, '12% up on last month')
    assert.notProperty(bare, 'descriptionIcon')
    assert.equal(withIcon.description, '12% up on last month')
    assert.equal(withIcon.descriptionIcon, 'trending-up')
  })

  test('carry data points as values rather than as a child node', ({ assert }) => {
    const node = widgets
      .stat('Total revenue', '$48,120')
      .setPoints([12, 18, 15, 22, 30], { label: 'Last 30 days' })
      [TO_NODE]()

    assert.deepEqual(node.points, { values: [12, 18, 15, 22, 30], label: 'Last 30 days' })
    assert.notProperty(node, 'slots')
  })

  test('sit in a widget group', async ({ assert }) => {
    const node = await widgets
      .group([widgets.stat('Orders', '1,204')])
      [RESOLVE](new RequestContext(request))

    assert.lengthOf(node.slots.content, 1)
    assert.equal(node.slots.content[0]!.kind, 'stat')
  })

  test('emit a node assignable to the contract type', ({ expectTypeOf }) => {
    expectTypeOf(widgets.stat('x', '1')[TO_NODE]()).toExtend<StatWidget>()
  })
})
