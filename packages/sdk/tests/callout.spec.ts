/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'

import type { CalloutNode } from '@backlit/contract'

import { TO_NODE } from '../src/symbols.ts'
import { callout } from '../src/builders/callout.ts'

test.group('Callout', () => {
  test('emit a node with only what it says', ({ assert }) => {
    const node = callout('This order has already shipped.')[TO_NODE]()

    assert.deepEqual(node, { kind: 'callout', text: 'This order has already shipped.' })
  })

  test('emit a node with every option set', ({ assert }) => {
    const node = callout('This order has already shipped.')
      .setTitle('Shipped')
      .setTone('warning')
      .setIcon('truck')
      [TO_NODE]()

    assert.deepEqual(node, {
      kind: 'callout',
      text: 'This order has already shipped.',
      title: 'Shipped',
      tone: 'warning',
      icon: 'truck',
    })
  })

  test('omit optionals that were never set', ({ assert }) => {
    const node = callout('Heads up').setTone('info')[TO_NODE]()

    assert.notProperty(node, 'title')
    assert.notProperty(node, 'icon')
    assert.equal(node.tone, 'info')
  })

  test('emit a node assignable to the contract type', ({ expectTypeOf }) => {
    expectTypeOf(callout('Heads up')[TO_NODE]()).toExtend<CalloutNode>()
  })
})
