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

test('a block slot accepts a zone node', () => {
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

test('ZoneNode requires a zone kind, ID, address and content slot', () => {
  expectTypeOf<ZoneNode>().toEqualTypeOf<{
    kind: 'zone'
    id: string
    address: ZoneTargetAddress
    slots: { content: Slot }
  }>()
})

test('a zone address requires resource and zone names and accepts optional string arguments', () => {
  expectTypeOf<ZoneTargetAddress>().toEqualTypeOf<{
    resource: string
    zone: string
    args?: string[]
  }>()
})

test('a zone address can omit args', () => {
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

test('BlockShape accepts blocks and zones and requires only a kind', () => {
  expectTypeOf<NoteBlock>().toExtend<BlockShape>()
  expectTypeOf<ZoneNode>().toExtend<BlockShape>()
  expectTypeOf<{ kind: 'chart' }>().toExtend<BlockShape>()
  expectTypeOf<{ kind: 'card'; slots: { header?: Slot; body: Slot } }>().toExtend<BlockShape>()
  expectTypeOf<BlockShape>().toEqualTypeOf<{
    kind: string
    slots?: Partial<Record<string, Slot>>
  }>()
})

test('refuses a BlockShape with no kind', () => {
  // @ts-expect-error -- each block has a kind
  const shape: BlockShape = { slots: { content: [] } }
  void shape
})

test('Manifest requires backlit, title, home and navigation', () => {
  expectTypeOf<Manifest>().toEqualTypeOf<{
    backlit: string
    title: string
    home: ViewEntryAddress
    navigation: { label: string; to: ViewEntryAddress }[]
  }>()
})

test('ViewEntryAddress contains only the resource and view names', () => {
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

test('ViewTargetAddress.args is an optional array of strings', () => {
  expectTypeOf<ViewTargetAddress['args']>().toEqualTypeOf<string[] | undefined>()

  const address: ViewTargetAddress = { resource: 'invoices', view: 'show', args: ['42'] }
  void address
})

test('refuses args that are not strings', () => {
  // @ts-expect-error -- each arg is a string
  const address: ViewTargetAddress = { resource: 'invoices', view: 'show', args: [42] }
  void address
})

test('SuccessResponse.content is an optional Slot', () => {
  expectTypeOf<SuccessResponse['content']>().toEqualTypeOf<Slot | undefined>()
})

test('RefreshResponse.zones is an optional array of zone IDs', () => {
  expectTypeOf<RefreshResponse['zones']>().toEqualTypeOf<string[] | undefined>()
})

test('ErrorResponse.fields maps field names to arrays of messages and is optional', () => {
  expectTypeOf<ErrorResponse['fields']>().toEqualTypeOf<Record<string, string[]> | undefined>()
})
