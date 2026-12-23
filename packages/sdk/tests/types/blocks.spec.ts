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
  type EmbedNode,
  type Tone,
  type ZoneEmbedBuilder,
  type ZoneNode,
} from '../../src/main.ts'
import type * as sdkTypes from '../../src/types/main.ts'
import * as symbols from '../../src/symbols.ts'
import { NoteBlockBuilder } from '../helpers/note_block_builder.ts'

test.group('Types | blocks', () => {
  test('export TO_NODE as a symbol from both the root and symbols subpaths', ({ expectTypeOf }) => {
    expectTypeOf(TO_NODE).toBeSymbol()
    expectTypeOf(symbols.TO_NODE).toEqualTypeOf<typeof TO_NODE>()
  })

  test('default BlockBuilderContract node type to Block | EmbedNode and require async TO_NODE', ({
    expectTypeOf,
  }) => {
    expectTypeOf<BlockBuilderContract>().toEqualTypeOf<{
      [TO_NODE](ctx: Context): Promise<Block | EmbedNode>
    }>()
    expectTypeOf<BlockBuilderContract<CalloutBlock>>().toEqualTypeOf<{
      [TO_NODE](ctx: Context): Promise<CalloutBlock>
    }>()
    expectTypeOf<BlockBuilderContract<EmbedNode>>().toEqualTypeOf<{
      [TO_NODE](ctx: Context): Promise<EmbedNode>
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

  test('reject ZoneNode as a BlockBuilderContract node', ({ expectTypeOf }) => {
    type RawZoneBuilder = { [TO_NODE](ctx: Context): Promise<ZoneNode> }

    expectTypeOf<RawZoneBuilder>().not.toExtend<BlockBuilderContract>()
    void (() => {
      /** @ts-expect-error -- ZoneNode is not assignable to Block | EmbedNode */
      const builder = {} as BlockBuilderContract<ZoneNode>
      void builder
    })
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

  test('accept custom BlockBuilderContract implementations in views and zones', () => {
    const invoices = defineResource('invoices')
    invoices.view('note').use(() => new NoteBlockBuilder('Paid'))
    invoices.zone('note').use(async () => [new NoteBlockBuilder('Paid'), blocks.callout('Due')])
  })
})

test.group('Types | blocks.embed', () => {
  test('return ZoneEmbedBuilder implementing BlockBuilderContract<EmbedNode>, key and clone', ({
    expectTypeOf,
  }) => {
    const invoices = defineResource('invoices')
    const totals = invoices.zone('totals').use(() => blocks.callout('Totals'))

    expectTypeOf(blocks.embed(totals)).toEqualTypeOf<ZoneEmbedBuilder>()
    expectTypeOf(blocks.embed(totals).key('left')).toEqualTypeOf<ZoneEmbedBuilder>()
    expectTypeOf<ZoneEmbedBuilder>().toExtend<BlockBuilderContract<EmbedNode>>()
    expectTypeOf<ZoneEmbedBuilder>().toExtend<BlockBuilderContract>()
    expectTypeOf<ZoneEmbedBuilder['key']>().toEqualTypeOf<(key: string) => ZoneEmbedBuilder>()
    expectTypeOf<ZoneEmbedBuilder['clone']>().toEqualTypeOf<() => ZoneEmbedBuilder>()
    expectTypeOf<ZoneEmbedBuilder[typeof TO_NODE]>().toEqualTypeOf<
      (ctx: Context) => Promise<EmbedNode>
    >()

    void (() => {
      /** @ts-expect-error -- key requires a string */
      blocks.embed(totals).key()
      /** @ts-expect-error -- key must be a string */
      blocks.embed(totals).key(42)
    })
  })

  test('refuse a third argument when the zone does not declare embedData', () => {
    const invoices = defineResource('invoices')
    const totals = invoices.zone('totals').use(() => blocks.callout('Totals'))
    const payments = invoices.zone('payments', ['id']).use(() => blocks.callout('Payments'))

    blocks.embed(totals)
    blocks.embed(totals, [])
    blocks.embed(payments, ['7'])

    void (() => {
      /** @ts-expect-error -- the parameterless zone takes no args */
      blocks.embed(totals, ['7'])
      /** @ts-expect-error -- the zone does not declare embedData */
      blocks.embed(totals, [], { total: 100 })
      /** @ts-expect-error -- the zone takes one arg */
      blocks.embed(payments)
      /** @ts-expect-error -- the zone takes one arg */
      blocks.embed(payments, [])
      /** @ts-expect-error -- the zone does not declare embedData */
      blocks.embed(payments, ['7'], { total: 100 })
    })
  })

  test('require embedData when undefined is not assignable to Data', () => {
    type Invoice = { total: number }
    const invoices = defineResource('invoices')
    const totals = invoices
      .zone('totals')
      .embedData<Invoice>()
      .use(() => blocks.callout('Totals'))
    const payments = invoices
      .zone('payments', ['id'])
      .embedData<Invoice>()
      .use(() => blocks.callout('Payments'))

    blocks.embed(totals, [], { total: 100 })
    blocks.embed(payments, ['7'], { total: 100 })

    void (() => {
      /** @ts-expect-error -- embedData is required */
      blocks.embed(totals)
      /** @ts-expect-error -- embedData is required */
      blocks.embed(totals, [])
      /** @ts-expect-error -- undefined is not assignable to Invoice */
      blocks.embed(totals, [], undefined)
      /** @ts-expect-error -- embedData is required */
      blocks.embed(payments, ['7'])
      /** @ts-expect-error -- undefined is not assignable to Invoice */
      blocks.embed(payments, ['7'], undefined)
      /** @ts-expect-error -- wrong embedData shape */
      blocks.embed(payments, ['7'], { wrong: true })
    })
  })

  test('make embedData optional when undefined is assignable to Data', () => {
    type Invoice = { total: number }
    const invoices = defineResource('invoices')
    const totals = invoices
      .zone('totals')
      .embedData<Invoice | undefined>()
      .use(() => blocks.callout('Totals'))
    const payments = invoices
      .zone('payments', ['id'])
      .embedData<Invoice | undefined>()
      .use(() => blocks.callout('Payments'))

    blocks.embed(totals)
    blocks.embed(totals, [])
    blocks.embed(totals, [], undefined)
    blocks.embed(totals, [], { total: 100 })
    blocks.embed(payments, ['7'])
    blocks.embed(payments, ['7'], undefined)
    blocks.embed(payments, ['7'], { total: 100 })

    void (() => {
      /** @ts-expect-error -- the parameterless zone takes no args */
      blocks.embed(totals, ['7'])
      /** @ts-expect-error -- wrong embedData shape */
      blocks.embed(totals, [], { wrong: true })
      /** @ts-expect-error -- the zone takes one arg */
      blocks.embed(payments)
      /** @ts-expect-error -- wrong embedData shape */
      blocks.embed(payments, ['7'], { wrong: true })
    })
  })

  test('compose ZoneEmbedBuilder alongside block builders in views and zones', () => {
    const invoices = defineResource('invoices')
    const totals = invoices.zone('totals').use(() => blocks.callout('Totals'))

    invoices.view('index').use(() => [blocks.callout('Header'), blocks.embed(totals)])
    invoices.zone('wrapper').use(() => blocks.embed(totals))
  })
})
