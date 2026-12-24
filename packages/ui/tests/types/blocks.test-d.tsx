import type React from 'react'
import { expectTypeOf, test } from 'vitest'
import type {
  BooleanField,
  Blocks,
  BlockShape,
  CalloutBlock,
  EmbedNode,
  Slot as SlotNodes,
} from '@usebacklit/protocol'

import {
  BacklitProvider,
  builtinBlocks,
  Slot,
  type BlockProps,
  type BlockRegistry,
  type FieldValueProps,
} from '../../src/main.ts'
import { createMemoryRouter } from '../../src/routers/memory_router.ts'
import type {} from '../helpers/blocks.ts'

const router = createMemoryRouter('/')

test('infers the node type from the registered block kind', () => {
  expectTypeOf<NonNullable<BlockRegistry['note']>>().toEqualTypeOf<
    React.ComponentType<BlockProps<Blocks['note']>>
  >()
  expectTypeOf<NonNullable<BlockRegistry['row']>>().toEqualTypeOf<
    React.ComponentType<BlockProps<Blocks['row']>>
  >()
})

test('passes a BlockShape to the fallback block', () => {
  expectTypeOf<NonNullable<BlockRegistry['fallback']>>().toEqualTypeOf<
    React.ComponentType<BlockProps>
  >()
})

test('passes the block node through the node prop', () => {
  expectTypeOf<BlockProps<Blocks['note']>>().toEqualTypeOf<{ node: Blocks['note'] }>()
  expectTypeOf<BlockProps>().toEqualTypeOf<{ node: BlockShape }>()
})

test('accepts a component that reads properties specific to its block kind', () => {
  const blocks = {
    note: ({ node }: BlockProps<Blocks['note']>) => node.title,
  } satisfies BlockRegistry

  const element = (
    <BacklitProvider router={router} endpoint="/backlit" blocks={blocks}>
      {null}
    </BacklitProvider>
  )
  expectTypeOf(element).toEqualTypeOf<React.JSX.Element>()
})

test('accepts block components and field components in separate registries', () => {
  function NoteBlock({ node }: BlockProps<Blocks['note']>) {
    return node.title
  }
  function PaidSummary(_props: FieldValueProps<Extract<BooleanField, { role: 'summary' }>>) {
    return null
  }

  const element = (
    <BacklitProvider
      router={router}
      endpoint="/backlit"
      blocks={{ note: NoteBlock }}
      fields={{ booleanSummary: PaidSummary }}
    >
      {null}
    </BacklitProvider>
  )
  expectTypeOf(element).toEqualTypeOf<React.JSX.Element>()
})

test('rejects a component for a different block kind', () => {
  function RowBlock(_props: BlockProps<Blocks['row']>) {
    return null
  }

  const element = (
    <BacklitProvider
      router={router}
      endpoint="/backlit"
      blocks={{
        // @ts-expect-error a row component cannot draw a note
        note: RowBlock,
      }}
    >
      {null}
    </BacklitProvider>
  )
  expectTypeOf(element).toEqualTypeOf<React.JSX.Element>()
})

test('rejects an undeclared block kind', () => {
  function ChartBlock(_props: BlockProps) {
    return null
  }

  const element = (
    <BacklitProvider
      router={router}
      endpoint="/backlit"
      blocks={{
        // @ts-expect-error 'chart' is not a key of `Blocks`
        chart: ChartBlock,
      }}
    >
      {null}
    </BacklitProvider>
  )
  expectTypeOf(element).toEqualTypeOf<React.JSX.Element>()
})

test('rejects a fallback block that requires properties specific to one kind', () => {
  function NoteFallback(_props: BlockProps<Blocks['note']>) {
    return null
  }

  const element = (
    <BacklitProvider
      router={router}
      endpoint="/backlit"
      blocks={{
        // @ts-expect-error the fallback block gets a block of any kind
        fallback: NoteFallback,
      }}
    >
      {null}
    </BacklitProvider>
  )
  expectTypeOf(element).toEqualTypeOf<React.JSX.Element>()
})

test('accepts slot nodes and returns an element', () => {
  expectTypeOf<React.ComponentProps<typeof Slot>>().toEqualTypeOf<{ nodes: SlotNodes }>()
  expectTypeOf(Slot).returns.toEqualTypeOf<React.ReactElement>()
})

test('accepts the slot of a block', () => {
  function RowBlock({ node }: BlockProps<Blocks['row']>) {
    return <Slot nodes={node.slots.content} />
  }
  expectTypeOf(RowBlock).returns.toEqualTypeOf<React.JSX.Element>()
})

test('accepts an EmbedNode in Slot', () => {
  const embed: EmbedNode = {
    kind: 'embed',
    id: 'totals',
    zone: {
      kind: 'zone',
      address: { resource: 'invoices', zone: 'totals', args: ['42'] },
      slots: { content: [{ kind: 'callout', title: 'Paid' }] },
    },
  }
  const element = <Slot nodes={[embed]} />
  expectTypeOf(element).toEqualTypeOf<React.JSX.Element>()
})

test('rejects an embed node without an id in Slot', () => {
  const slotMissingId = (
    <Slot
      nodes={[
        // @ts-expect-error an embed node requires an id
        {
          kind: 'embed',
          zone: {
            kind: 'zone',
            address: { resource: 'invoices', zone: 'totals', args: ['42'] },
            slots: { content: [] },
          },
        },
      ]}
    />
  )
  expectTypeOf(slotMissingId).toEqualTypeOf<React.JSX.Element>()
})

test('rejects an embed node without a zone in Slot', () => {
  const slotMissingZone = (
    <Slot
      nodes={[
        // @ts-expect-error an embed node requires a wrapped ZoneNode
        {
          kind: 'embed',
          id: 'totals',
        },
      ]}
    />
  )
  expectTypeOf(slotMissingZone).toEqualTypeOf<React.JSX.Element>()
})

test('rejects a bare ZoneNode in Slot', () => {
  const slotBareZone = (
    <Slot
      nodes={[
        {
          // @ts-expect-error a slot accepts EmbedNode, not a bare ZoneNode
          kind: 'zone',
          address: { resource: 'invoices', zone: 'totals', args: ['42'] },
          slots: { content: [] },
        },
      ]}
    />
  )
  expectTypeOf(slotBareZone).toEqualTypeOf<React.JSX.Element>()
})

test('rejects a slot containing anything other than blocks', () => {
  // @ts-expect-error a field is not a node of a slot
  const element = <Slot nodes={[{ kind: 'boolean', name: 'isPaid', label: 'Paid' }]} />
  expectTypeOf(element).toEqualTypeOf<React.JSX.Element>()
})

test('requires the nodes prop on Slot', () => {
  // @ts-expect-error a slot renders a list of nodes
  const element = <Slot />
  expectTypeOf(element).toEqualTypeOf<React.JSX.Element>()
})

test('types BlockRegistry["callout"] and builtinBlocks.callout for protocol CalloutBlock nodes', () => {
  expectTypeOf<NonNullable<BlockRegistry['callout']>>().toEqualTypeOf<
    React.ComponentType<BlockProps<CalloutBlock>>
  >()
  expectTypeOf<keyof typeof builtinBlocks>().toEqualTypeOf<'callout' | 'embed'>()
  expectTypeOf(builtinBlocks).toExtend<BlockRegistry>()
  expectTypeOf(builtinBlocks.callout).parameter(0).toEqualTypeOf<BlockProps<CalloutBlock>>()
  expectTypeOf(builtinBlocks.callout).returns.toEqualTypeOf<React.ReactElement>()
})

test('types BlockRegistry["embed"] and builtinBlocks.embed for protocol EmbedNode nodes', () => {
  expectTypeOf<NonNullable<BlockRegistry['embed']>>().toEqualTypeOf<
    React.ComponentType<BlockProps<EmbedNode>>
  >()
  expectTypeOf(builtinBlocks.embed).parameter(0).toEqualTypeOf<BlockProps<EmbedNode>>()
  expectTypeOf(builtinBlocks.embed).returns.toEqualTypeOf<React.ReactElement>()
})

test('accepts a custom embed override that delegates to builtinBlocks.embed', () => {
  function CustomEmbedBlock(props: BlockProps<EmbedNode>) {
    return (
      <section data-embed-id={props.node.id}>
        <builtinBlocks.embed {...props} />
      </section>
    )
  }

  const providerElement = (
    <BacklitProvider router={router} endpoint="/backlit" blocks={{ embed: CustomEmbedBlock }}>
      {null}
    </BacklitProvider>
  )
  expectTypeOf(providerElement).toEqualTypeOf<React.JSX.Element>()
})

test('rejects a component for a different block kind under the embed key', () => {
  function RowBlock(_props: BlockProps<Blocks['row']>) {
    return null
  }

  const providerElement = (
    <BacklitProvider
      router={router}
      endpoint="/backlit"
      blocks={{
        // @ts-expect-error a row component cannot draw an embed block
        embed: RowBlock,
      }}
    >
      {null}
    </BacklitProvider>
  )
  expectTypeOf(providerElement).toEqualTypeOf<React.JSX.Element>()
})

test('accepts a custom callout override that delegates to builtinBlocks.callout', () => {
  function CustomCalloutBlock(props: BlockProps<CalloutBlock>) {
    if (props.node.tone === 'danger') {
      return <aside role="alert">{props.node.title}</aside>
    }
    return <builtinBlocks.callout {...props} />
  }

  const providerElement = (
    <BacklitProvider router={router} endpoint="/backlit" blocks={{ callout: CustomCalloutBlock }}>
      {null}
    </BacklitProvider>
  )
  expectTypeOf(providerElement).toEqualTypeOf<React.JSX.Element>()
})

test('rejects a component for a different block kind under the callout key', () => {
  function RowBlock(_props: BlockProps<Blocks['row']>) {
    return null
  }

  const providerElement = (
    <BacklitProvider
      router={router}
      endpoint="/backlit"
      blocks={{
        // @ts-expect-error a row component cannot draw a callout block
        callout: RowBlock,
      }}
    >
      {null}
    </BacklitProvider>
  )
  expectTypeOf(providerElement).toEqualTypeOf<React.JSX.Element>()
})

test('accepts valid callout nodes in Slot and rejects invalid callout shapes', () => {
  const validSlotElement = (
    <Slot
      nodes={[
        { kind: 'callout', title: 'Scheduled maintenance' },
        {
          kind: 'callout',
          title: 'Payment overdue',
          description: 'Send a reminder.',
          tone: 'warning',
        },
      ]}
    />
  )
  expectTypeOf(validSlotElement).toEqualTypeOf<React.JSX.Element>()

  // @ts-expect-error a callout block requires a title
  const slotMissingTitle = <Slot nodes={[{ kind: 'callout' }]} />
  expectTypeOf(slotMissingTitle).toEqualTypeOf<React.JSX.Element>()

  // @ts-expect-error callout tone must be a declared Tone
  const slotInvalidTone = <Slot nodes={[{ kind: 'callout', title: 'Notice', tone: 'loud' }]} />
  expectTypeOf(slotInvalidTone).toEqualTypeOf<React.JSX.Element>()
})
