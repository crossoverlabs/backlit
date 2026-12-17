import { expectTypeOf, test } from 'vitest'
import type {
  Block,
  BlockShape,
  ErrorResponse,
  Manifest,
  RefreshResponse,
  Slot,
  SuccessResponse,
  ViewEntryAddress,
  ViewTargetAddress,
  ZoneNode,
  ZoneTargetAddress,
} from '@usebacklit/protocol'

import type { NoteBlock } from '../src/protocol.ts'

test('resolves Block to NoteBlock when note is the only registered block kind', () => {
  expectTypeOf<Block>().toEqualTypeOf<NoteBlock>()
  expectTypeOf<Block['kind']>().toEqualTypeOf<'note'>()
})

test('refuses a node of a kind that no block declares', () => {
  // @ts-expect-error -- no block declares the kind `chart`
  const chart: Block = { kind: 'chart', title: 'Sales', slots: { content: [] } }
  void chart

  const slot: Slot = [
    // @ts-expect-error -- no block declares the kind `chart`
    { kind: 'chart', title: 'Sales', slots: { content: [] } },
  ]
  void slot
})

test('holds a zone node in the slot of a block', () => {
  const note: NoteBlock = {
    kind: 'note',
    title: 'Totals',
    slots: {
      content: [
        {
          kind: 'zone',
          id: 'invoices.totals:42',
          address: { resource: 'invoices', zone: 'totals', args: ['42'] },
          slots: { content: [{ kind: 'note', title: 'Paid', slots: { content: [] } }] },
        },
      ],
    },
  }

  expectTypeOf(note.slots.content).toEqualTypeOf<Slot>()
  expectTypeOf<Slot>().toEqualTypeOf<(NoteBlock | ZoneNode)[]>()
})

test('keeps a zone node apart from Block', () => {
  expectTypeOf<ZoneNode>().not.toExtend<Block>()
})

test('gives the type of ZoneNode', () => {
  expectTypeOf<ZoneNode>().toEqualTypeOf<{
    kind: 'zone'
    id: string
    address: ZoneTargetAddress
    slots: { content: Slot }
  }>()
})

test('gives the type of a zone address', () => {
  expectTypeOf<ZoneTargetAddress>().toEqualTypeOf<{
    resource: string
    zone: string
    args?: string[]
  }>()
})

test('takes a zone node with no args', () => {
  const zone: ZoneNode = {
    kind: 'zone',
    id: 'invoices.summary',
    address: { resource: 'invoices', zone: 'summary' },
    slots: { content: [] },
  }
  void zone
})

test('refuses zone args that are not strings', () => {
  // @ts-expect-error -- each arg is a string
  const address: ZoneTargetAddress = { resource: 'invoices', zone: 'totals', args: [42] }
  void address
})

test('takes any block and a zone node as a BlockShape', () => {
  expectTypeOf<NoteBlock>().toExtend<BlockShape>()
  expectTypeOf<ZoneNode>().toExtend<BlockShape>()
  expectTypeOf<{ kind: 'chart' }>().toExtend<BlockShape>()
  expectTypeOf<BlockShape>().toEqualTypeOf<{ kind: string; slots?: Record<string, Slot> }>()
})

test('refuses a BlockShape with no kind', () => {
  // @ts-expect-error -- each block has a kind
  const shape: BlockShape = { slots: { content: [] } }
  void shape
})

test('gives the type of Manifest', () => {
  expectTypeOf<Manifest>().toEqualTypeOf<{
    backlit: string
    title: string
    home: ViewEntryAddress
    navigation: { label: string; to: ViewEntryAddress }[]
  }>()
})

test('gives the type of a view entry address', () => {
  expectTypeOf<ViewEntryAddress>().toEqualTypeOf<{ resource: string; view: string }>()
})

test('refuses args in a view entry address', () => {
  const entry: ViewEntryAddress = {
    resource: 'invoices',
    view: 'index',
    // @ts-expect-error -- the manifest points to a view with no args
    args: ['42'],
  }
  void entry
})

test('gives the args of a view address', () => {
  expectTypeOf<ViewTargetAddress['args']>().toEqualTypeOf<string[] | undefined>()

  const address: ViewTargetAddress = { resource: 'invoices', view: 'show', args: ['42'] }
  void address
})

test('refuses args that are not strings', () => {
  // @ts-expect-error -- each arg is a string
  const address: ViewTargetAddress = { resource: 'invoices', view: 'show', args: [42] }
  void address
})

test('gives the content of a success response', () => {
  expectTypeOf<SuccessResponse['content']>().toEqualTypeOf<Slot | undefined>()
})

test('gives the zones of a refresh response', () => {
  expectTypeOf<RefreshResponse['zones']>().toEqualTypeOf<string[] | undefined>()
})

test('gives the fields of an error response', () => {
  expectTypeOf<ErrorResponse['fields']>().toEqualTypeOf<Record<string, string[]> | undefined>()
})
