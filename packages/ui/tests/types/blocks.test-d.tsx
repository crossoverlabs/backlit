import type React from 'react'
import { expectTypeOf, test } from 'vitest'
import type { BooleanField, Blocks, BlockShape, Slot as SlotNodes } from '@usebacklit/protocol'

import {
  BacklitProvider,
  Slot,
  type BlockProps,
  type ComponentRegistry,
  type FieldValueProps,
} from '../../src/main.ts'
import { createMemoryRouter } from '../../src/routers/memory_router.ts'
import type {} from '../helpers/blocks.tsx'

const router = createMemoryRouter('/')

test('infers the node type from the registered block kind', () => {
  expectTypeOf<NonNullable<ComponentRegistry['note']>>().toEqualTypeOf<
    React.ComponentType<BlockProps<Blocks['note']>>
  >()
  expectTypeOf<NonNullable<ComponentRegistry['row']>>().toEqualTypeOf<
    React.ComponentType<BlockProps<Blocks['row']>>
  >()
})

test('passes a BlockShape to the fallback block', () => {
  expectTypeOf<NonNullable<ComponentRegistry['fallbackBlock']>>().toEqualTypeOf<
    React.ComponentType<BlockProps>
  >()
})

test('passes the block node through the node prop', () => {
  expectTypeOf<BlockProps<Blocks['note']>>().toEqualTypeOf<{ node: Blocks['note'] }>()
  expectTypeOf<BlockProps>().toEqualTypeOf<{ node: BlockShape }>()
})

test('accepts a component that reads properties specific to its block kind', () => {
  const components = {
    note: ({ node }: BlockProps<Blocks['note']>) => node.title,
  } satisfies ComponentRegistry

  const element = (
    <BacklitProvider router={router} endpoint="/backlit" components={components}>
      {null}
    </BacklitProvider>
  )
  expectTypeOf(element).toEqualTypeOf<React.JSX.Element>()
})

test('accepts a block component and a field component in one registry', () => {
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
      components={{ note: NoteBlock, booleanSummary: PaidSummary }}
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
      components={{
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
      components={{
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
      components={{
        // @ts-expect-error the fallback block gets a block of any kind
        fallbackBlock: NoteFallback,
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

test('rejects a slot containing anything other than blocks or zones', () => {
  // @ts-expect-error a field is not a node of a slot
  const element = <Slot nodes={[{ kind: 'boolean', name: 'isPaid', label: 'Paid' }]} />
  expectTypeOf(element).toEqualTypeOf<React.JSX.Element>()
})

test('requires the nodes prop on Slot', () => {
  // @ts-expect-error a slot renders a list of nodes
  const element = <Slot />
  expectTypeOf(element).toEqualTypeOf<React.JSX.Element>()
})
