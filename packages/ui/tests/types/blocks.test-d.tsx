import type React from 'react'
import { expectTypeOf, test } from 'vitest'
import type { Blocks, BlockShape, Slot as SlotNodes } from '@usebacklit/protocol'

import { BacklitProvider, Slot, type BlockProps, type BlockRegistry } from '../../src/main.ts'
import type {} from '../helpers/blocks.tsx'

test('gives the component of a kind the node type of that kind', () => {
  expectTypeOf<NonNullable<BlockRegistry['note']>>().toEqualTypeOf<
    React.ComponentType<BlockProps<Blocks['note']>>
  >()
  expectTypeOf<NonNullable<BlockRegistry['row']>>().toEqualTypeOf<
    React.ComponentType<BlockProps<Blocks['row']>>
  >()
})

test('gives the fallback block the node as a BlockShape', () => {
  expectTypeOf<NonNullable<BlockRegistry['fallbackBlock']>>().toEqualTypeOf<
    React.ComponentType<BlockProps>
  >()
})

test('gives a block component its node in `node`', () => {
  expectTypeOf<BlockProps<Blocks['note']>>().toEqualTypeOf<{ node: Blocks['note'] }>()
  expectTypeOf<BlockProps>().toEqualTypeOf<{ node: BlockShape }>()
})

test('accepts a component that reads the fields of the node of its kind', () => {
  const blocks = {
    note: ({ node }: BlockProps<Blocks['note']>) => node.title,
  } satisfies BlockRegistry

  const element = <BacklitProvider blocks={blocks}>{null}</BacklitProvider>
  expectTypeOf(element).toEqualTypeOf<React.JSX.Element>()
})

test('accepts an empty registry', () => {
  const element = <BacklitProvider blocks={{}}>{null}</BacklitProvider>
  expectTypeOf(element).toEqualTypeOf<React.JSX.Element>()
})

test('refuses a component of another kind', () => {
  function RowBlock(_props: BlockProps<Blocks['row']>) {
    return null
  }

  const element = (
    <BacklitProvider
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

test('refuses a kind that no block declares', () => {
  function ChartBlock(_props: BlockProps) {
    return null
  }

  const element = (
    <BacklitProvider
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

test('refuses a fallback block that reads the fields of one kind', () => {
  function NoteFallback(_props: BlockProps<Blocks['note']>) {
    return null
  }

  const element = (
    <BacklitProvider
      blocks={{
        // @ts-expect-error the fallback block gets a block of any kind
        fallbackBlock: NoteFallback,
      }}
    >
      {null}
    </BacklitProvider>
  )
  expectTypeOf(element).toEqualTypeOf<React.JSX.Element>()
})

test('takes the nodes of a slot, and returns an element', () => {
  expectTypeOf<React.ComponentProps<typeof Slot>>().toEqualTypeOf<{ nodes: SlotNodes }>()
  expectTypeOf(Slot).returns.toEqualTypeOf<React.ReactElement>()
})

test('accepts the slot of a block', () => {
  function RowBlock({ node }: BlockProps<Blocks['row']>) {
    return <Slot nodes={node.slots.content} />
  }
  expectTypeOf(RowBlock).returns.toEqualTypeOf<React.JSX.Element>()
})

test('refuses a list with a node that is not a block or a zone', () => {
  // @ts-expect-error a field is not a node of a slot
  const element = <Slot nodes={[{ kind: 'boolean', name: 'isPaid', label: 'Paid' }]} />
  expectTypeOf(element).toEqualTypeOf<React.JSX.Element>()
})

test('refuses a slot with no nodes', () => {
  // @ts-expect-error a slot renders a list of nodes
  const element = <Slot />
  expectTypeOf(element).toEqualTypeOf<React.JSX.Element>()
})
