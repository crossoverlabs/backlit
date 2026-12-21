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
import { blocks, BlocksFactory, TO_NODE } from '../../src/main.ts'
import { NoteBlockBuilder } from '../helpers/note_block_builder.ts'

test.group('BlocksFactory | macros', () => {
  test('register a custom block kind with a factory macro', async ({ assert, cleanup }) => {
    BlocksFactory.macro('note', function (title) {
      return new NoteBlockBuilder(title)
    })
    cleanup(() => {
      Reflect.deleteProperty(BlocksFactory.prototype, 'note')
    })
    const ctx = new ContextFactory().merge({ kind: 'view' }).create()

    const note = blocks.note('Payment received')
    const node = await note[TO_NODE](ctx)

    assert.deepEqual(node, {
      kind: 'note',
      title: 'Payment received',
    })
  })
})
