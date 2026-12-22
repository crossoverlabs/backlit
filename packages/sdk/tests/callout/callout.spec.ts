/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'

import { ContextFactory } from '../../src/factories/main.ts'
import { blocks, CalloutBuilder, TO_NODE } from '../../src/main.ts'
import type { CalloutOptions } from '../../src/types/main.ts'

test.group('BlocksFactory | callout', () => {
  test('return a CalloutBuilder from blocks.callout', ({ assert }) => {
    const callout = blocks.callout('Payment overdue')

    assert.instanceOf(callout, CalloutBuilder)
  })
})

test.group('CalloutBuilder | TO_NODE', () => {
  test('build a callout node with only kind and title when options are omitted', async ({
    assert,
  }) => {
    const ctx = new ContextFactory().merge({ kind: 'view' }).create()

    const node = await blocks.callout('Payment overdue')[TO_NODE](ctx)

    assert.deepEqual(node, {
      kind: 'callout',
      title: 'Payment overdue',
    })
  })

  test('include description and omit tone when only description is provided', async ({
    assert,
  }) => {
    const ctx = new ContextFactory().merge({ kind: 'view' }).create()

    const node = await blocks
      .callout('Payment overdue', { description: 'Send a reminder.' })
      [TO_NODE](ctx)

    assert.deepEqual(node, {
      kind: 'callout',
      title: 'Payment overdue',
      description: 'Send a reminder.',
    })
    assert.notProperty(node, 'tone')
  })

  test('include tone and omit description when only tone is provided', async ({ assert }) => {
    const ctx = new ContextFactory().merge({ kind: 'view' }).create()

    const node = await blocks.callout('Payment overdue', { tone: 'warning' })[TO_NODE](ctx)

    assert.deepEqual(node, {
      kind: 'callout',
      title: 'Payment overdue',
      tone: 'warning',
    })
    assert.notProperty(node, 'description')
  })

  test('include description and tone when provided', async ({ assert }) => {
    const ctx = new ContextFactory().merge({ kind: 'view' }).create()

    const node = await blocks
      .callout('Payment overdue', {
        description: 'Send a reminder to the customer.',
        tone: 'warning',
      })
      [TO_NODE](ctx)

    assert.deepEqual(node, {
      kind: 'callout',
      title: 'Payment overdue',
      description: 'Send a reminder to the customer.',
      tone: 'warning',
    })
  })

  test('omit description and tone when set to undefined', async ({ assert }) => {
    const ctx = new ContextFactory().merge({ kind: 'view' }).create()
    const options = { description: undefined, tone: undefined } as unknown as CalloutOptions

    const node = await blocks.callout('Payment overdue', options)[TO_NODE](ctx)

    assert.deepEqual(node, {
      kind: 'callout',
      title: 'Payment overdue',
    })
    assert.notProperty(node, 'description')
    assert.notProperty(node, 'tone')
  })

  test('isolate the builder from later mutations to the options object', async ({ assert }) => {
    const ctx = new ContextFactory().merge({ kind: 'view' }).create()
    const options: CalloutOptions = { description: 'Original', tone: 'info' }
    const callout = blocks.callout('Payment overdue', options)
    options.description = 'Mutated'
    options.tone = 'danger'

    const node = await callout[TO_NODE](ctx)

    assert.deepEqual(node, {
      kind: 'callout',
      title: 'Payment overdue',
      description: 'Original',
      tone: 'info',
    })
  })
})

test.group('CalloutBuilder | clone', () => {
  test('return an independent copy with the same title and options', async ({ assert }) => {
    const ctx = new ContextFactory().merge({ kind: 'view' }).create()
    const original = blocks.callout('Payment overdue', {
      description: 'Send a reminder.',
      tone: 'warning',
    })

    const copy = original.clone()

    assert.instanceOf(copy, CalloutBuilder)
    assert.notStrictEqual(copy, original)
    assert.deepEqual(await copy[TO_NODE](ctx), {
      kind: 'callout',
      title: 'Payment overdue',
      description: 'Send a reminder.',
      tone: 'warning',
    })
  })
})
