/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'

import {
  blocks,
  BlocksFactory,
  CalloutBuilder,
  defineResource,
  TO_NODE,
  type Block,
  type BlockBuilderContract,
  type CalloutBlock,
  type CalloutOptions,
  type Context,
  type Tone,
} from '../../src/main.ts'
import type * as sdkTypes from '../../src/types/main.ts'
import * as symbols from '../../src/symbols.ts'
import { NoteBlockBuilder } from '../helpers/note_block_builder.ts'

test.group('Types | blocks', () => {
  test('export TO_NODE as a symbol from both the root and symbols subpaths', ({ expectTypeOf }) => {
    expectTypeOf(TO_NODE).toBeSymbol()
    expectTypeOf(symbols.TO_NODE).toEqualTypeOf<typeof TO_NODE>()
  })

  test('default BlockBuilderContract node type to Block and require async TO_NODE', ({
    expectTypeOf,
  }) => {
    expectTypeOf<BlockBuilderContract>().toEqualTypeOf<{
      [TO_NODE](ctx: Context): Promise<Block>
    }>()
    expectTypeOf<BlockBuilderContract<CalloutBlock>>().toEqualTypeOf<{
      [TO_NODE](ctx: Context): Promise<CalloutBlock>
    }>()
    expectTypeOf<sdkTypes.BlockBuilderContract>().toEqualTypeOf<BlockBuilderContract>()
  })

  test('reject builders whose TO_NODE is synchronous or returns a non-Block', ({
    expectTypeOf,
  }) => {
    type SyncBuilder = { [TO_NODE](ctx: Context): CalloutBlock }
    type InvalidNodeBuilder = { [TO_NODE](ctx: Context): Promise<{ kind: 'unknown' }> }

    expectTypeOf<SyncBuilder>().not.toExtend<BlockBuilderContract>()
    expectTypeOf<InvalidNodeBuilder>().not.toExtend<BlockBuilderContract>()
  })

  test('type blocks as BlocksFactory and callout as returning CalloutBuilder', ({
    expectTypeOf,
  }) => {
    expectTypeOf(blocks).toEqualTypeOf<BlocksFactory>()
    expectTypeOf(blocks.callout).parameters.toEqualTypeOf<
      [title: string, options?: CalloutOptions | undefined]
    >()
    expectTypeOf(blocks.callout).returns.toEqualTypeOf<CalloutBuilder>()
    expectTypeOf(CalloutBuilder).constructorParameters.toEqualTypeOf<
      [title: string, options?: CalloutOptions | undefined]
    >()
    expectTypeOf<CalloutOptions>().toEqualTypeOf<{ description?: string; tone?: Tone }>()
    expectTypeOf<sdkTypes.CalloutOptions>().toEqualTypeOf<CalloutOptions>()
  })

  test('implement BlockBuilderContract<CalloutBlock> and clone on CalloutBuilder without configure or setters', ({
    expectTypeOf,
  }) => {
    expectTypeOf<CalloutBuilder>().toExtend<BlockBuilderContract<CalloutBlock>>()
    expectTypeOf<CalloutBuilder>().toExtend<BlockBuilderContract>()
    expectTypeOf<CalloutBuilder['clone']>().toEqualTypeOf<() => CalloutBuilder>()
    expectTypeOf<CalloutBuilder[typeof TO_NODE]>().toEqualTypeOf<
      (ctx: Context) => Promise<CalloutBlock>
    >()
    expectTypeOf<CalloutBuilder>().not.toHaveProperty('configure')
    expectTypeOf<CalloutBuilder>().not.toHaveProperty('description')
    expectTypeOf<CalloutBuilder>().not.toHaveProperty('tone')
  })

  test('reject invalid callout titles and options', () => {
    void (() => {
      /** @ts-expect-error -- title must be a string */
      blocks.callout(42)
      /** @ts-expect-error -- unknown tone */
      blocks.callout('Overdue', { tone: 'urgent' })
      /** @ts-expect-error -- unknown option */
      blocks.callout('Overdue', { icon: 'alert' })
    })
  })

  test('expose declared macros on BlocksFactory and reject undeclared macros', ({
    expectTypeOf,
  }) => {
    expectTypeOf(BlocksFactory.macro<typeof BlocksFactory, 'note'>)
      .parameter(1)
      .toEqualTypeOf<(title: string) => NoteBlockBuilder>()
    expectTypeOf<BlocksFactory['note']>().toEqualTypeOf<(title: string) => NoteBlockBuilder>()
    expectTypeOf<ReturnType<BlocksFactory['note']>>().toExtend<BlockBuilderContract>()

    void (() => {
      /** @ts-expect-error -- external blocks declare each macro on `interface BlocksFactory` */
      BlocksFactory.macro('banner', () => blocks.callout('Banner'))
    })
  })

  test('accept custom BlockBuilderContract implementations in views, zones and ctx.success', () => {
    const invoices = defineResource('invoices')
    invoices.view('note').use(() => new NoteBlockBuilder('Paid'))
    invoices.zone('note').use(async () => [new NoteBlockBuilder('Paid'), blocks.callout('Due')])

    const checkSuccess = (ctx: Context) => {
      void ctx.success(new NoteBlockBuilder('Paid'))
      void ctx.success([new NoteBlockBuilder('Paid'), blocks.callout('Due')])
    }
    void checkSuccess
  })
})
