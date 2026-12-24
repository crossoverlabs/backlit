import { expectTypeOf, test } from 'vitest'
import type {
  ActionResponse,
  ActionSuccessResponse,
  Block,
  Blocks,
  BlockShape,
  CalloutBlock,
  EmbedNode,
  ErrorResponse,
  Link,
  LinkMode,
  Manifest,
  RawStateRecord,
  RawStateValue,
  RedirectResponse,
  RefreshResponse,
  Slot,
  SuccessResponse,
  Tone,
  ViewAddress,
  ViewResponse,
  ViewSuccessResponse,
  ZoneAddress,
  ZoneNode,
  ZoneResponse,
  ZoneSuccessResponse,
} from '@usebacklit/protocol'

import type { NoteBlock } from '../src/protocol.ts'

test('resolves Block to CalloutBlock | EmbedNode | NoteBlock when note is merged into Blocks', () => {
  expectTypeOf<Blocks['embed']>().toEqualTypeOf<EmbedNode>()
  expectTypeOf<Block>().toEqualTypeOf<CalloutBlock | EmbedNode | NoteBlock>()
  expectTypeOf<Block['kind']>().toEqualTypeOf<'callout' | 'embed' | 'note'>()
})

test('CalloutBlock requires kind and title and accepts optional description and merged tone', () => {
  expectTypeOf<CalloutBlock>().toEqualTypeOf<{
    kind: 'callout'
    title: string
    description?: string
    tone?: Tone
  }>()
  expectTypeOf<CalloutBlock>().toExtend<Block>()
  expectTypeOf<CalloutBlock>().toExtend<BlockShape>()

  const minimal: CalloutBlock = { kind: 'callout', title: 'Payment overdue' }
  const full: CalloutBlock = {
    kind: 'callout',
    title: 'Payment overdue',
    description: 'Send a reminder.',
    tone: 'brand',
  }
  // @ts-expect-error -- title is required on CalloutBlock
  const missingTitle: CalloutBlock = { kind: 'callout' }
  // @ts-expect-error -- unknown tone is rejected
  const badTone: CalloutBlock = { kind: 'callout', title: 'Overdue', tone: 'sky' }
  void minimal
  void full
  void missingTitle
  void badTone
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

test('a block slot accepts an embed node wrapping a zone node and refuses a bare zone node', () => {
  const note: NoteBlock = {
    kind: 'note',
    title: 'Totals',
    slots: {
      content: [
        {
          kind: 'embed',
          id: 'totals',
          zone: {
            kind: 'zone',
            address: { resource: 'invoices', zone: 'totals', args: ['42'] },
            slots: { content: [{ kind: 'note', title: 'Paid', slots: { content: [] } }] },
          },
        },
      ],
    },
  }

  const slotWithBareZone: Slot = [
    {
      // @ts-expect-error -- a slot accepts EmbedNode, not a bare ZoneNode
      kind: 'zone',
      address: { resource: 'invoices', zone: 'totals', args: ['42'] },
      slots: { content: [] },
    },
  ]

  expectTypeOf(note.slots.content).toEqualTypeOf<Slot>()
  expectTypeOf<Slot>().toEqualTypeOf<Block[]>()
  expectTypeOf<Slot>().toEqualTypeOf<(CalloutBlock | EmbedNode | NoteBlock)[]>()
  void slotWithBareZone
})

test('includes EmbedNode in Block while keeping ZoneNode apart from Block and EmbedNode', () => {
  expectTypeOf<EmbedNode>().toExtend<Block>()
  expectTypeOf<ZoneNode>().not.toExtend<Block>()
  expectTypeOf<EmbedNode>().not.toExtend<ZoneNode>()
  expectTypeOf<ZoneNode>().not.toExtend<EmbedNode>()
})

test('ZoneNode requires a zone kind, address and content slot', () => {
  expectTypeOf<ZoneNode>().toEqualTypeOf<{
    kind: 'zone'
    address: ZoneAddress
    slots: { content: Slot }
  }>()
})

test('EmbedNode requires an embed kind, id and wrapped ZoneNode', () => {
  expectTypeOf<EmbedNode>().toEqualTypeOf<{
    kind: 'embed'
    id: string
    zone: ZoneNode
  }>()

  // @ts-expect-error -- EmbedNode requires a wire id
  const missingId: EmbedNode = {
    kind: 'embed',
    zone: {
      kind: 'zone',
      address: { resource: 'invoices', zone: 'totals', args: ['42'] },
      slots: { content: [] },
    },
  }
  // @ts-expect-error -- EmbedNode requires a wrapped ZoneNode
  const missingZone: EmbedNode = {
    kind: 'embed',
    id: 'totals',
  }
  const wrongKind: EmbedNode = {
    // @ts-expect-error -- EmbedNode uses kind "embed"
    kind: 'zone',
    id: 'totals',
    zone: {
      kind: 'zone',
      address: { resource: 'invoices', zone: 'totals', args: ['42'] },
      slots: { content: [] },
    },
  }
  void missingId
  void missingZone
  void wrongKind
})

test('a zone address requires resource and zone names and accepts optional string arguments', () => {
  expectTypeOf<ZoneAddress>().toEqualTypeOf<{
    resource: string
    zone: string
    args?: string[]
  }>()
})

test('a zone address can omit args', () => {
  const zone: ZoneNode = {
    kind: 'zone',
    address: { resource: 'invoices', zone: 'summary' },
    slots: { content: [] },
  }
  const embed: EmbedNode = {
    kind: 'embed',
    id: 'summary',
    zone,
  }
  void embed
})

test('refuses zone args that are not strings', () => {
  // @ts-expect-error -- each arg is a string
  const address: ZoneAddress = { resource: 'invoices', zone: 'totals', args: [42] }
  void address
})

test('BlockShape accepts blocks, zones and embeds and requires only a kind', () => {
  expectTypeOf<NoteBlock>().toExtend<BlockShape>()
  expectTypeOf<ZoneNode>().toExtend<BlockShape>()
  expectTypeOf<EmbedNode>().toExtend<BlockShape>()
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
    home: ViewAddress
    navigation: { label: string; to: ViewAddress }[]
  }>()
})

test('ViewAddress requires resource and view names and accepts optional string arguments', () => {
  expectTypeOf<ViewAddress>().toEqualTypeOf<{
    resource: string
    view: string
    args?: string[]
  }>()

  const address: ViewAddress = { resource: 'invoices', view: 'show', args: ['42'] }
  void address
})

test('Link pairs a ViewAddress with an optional LinkMode', () => {
  expectTypeOf<LinkMode>().toEqualTypeOf<'page' | 'modal' | 'drawer'>()
  expectTypeOf<Link>().toEqualTypeOf<{
    to: ViewAddress
    mode?: LinkMode
  }>()
})

test('refuses args that are not strings', () => {
  // @ts-expect-error -- each arg is a string
  const address: ViewAddress = { resource: 'invoices', view: 'show', args: [42] }
  void address
})

test('SuccessResponse and per-kind response unions model view, zone and action contracts', () => {
  expectTypeOf<SuccessResponse>().toEqualTypeOf<
    ViewSuccessResponse | ZoneSuccessResponse | ActionSuccessResponse
  >()
  expectTypeOf<ViewSuccessResponse['content']>().toEqualTypeOf<Slot>()
  expectTypeOf<ZoneSuccessResponse['content']>().toEqualTypeOf<[ZoneNode]>()
  expectTypeOf<ActionSuccessResponse['content']>().toEqualTypeOf<undefined>()
  expectTypeOf<ViewResponse>().toEqualTypeOf<
    ViewSuccessResponse | RedirectResponse | ErrorResponse
  >()
  expectTypeOf<ZoneResponse>().toEqualTypeOf<ZoneSuccessResponse | ErrorResponse>()
  expectTypeOf<ActionResponse>().toEqualTypeOf<
    ActionSuccessResponse | RefreshResponse | RedirectResponse | ErrorResponse
  >()
})

test('RefreshResponse supports optional scope "zone" and ZoneAddress[] zones', () => {
  expectTypeOf<RefreshResponse['scope']>().toEqualTypeOf<'zone' | undefined>()
  expectTypeOf<RefreshResponse['zones']>().toEqualTypeOf<ZoneAddress[] | undefined>()

  const currentZone: RefreshResponse = {
    backlit: '0.4.0',
    type: 'refresh',
    status: 200,
    scope: 'zone',
  }
  const byAddresses: RefreshResponse = {
    backlit: '0.4.0',
    type: 'refresh',
    status: 200,
    zones: [{ resource: 'invoices', zone: 'totals', args: ['42'] }],
  }
  const invalidIds: RefreshResponse = {
    backlit: '0.4.0',
    type: 'refresh',
    status: 200,
    // @ts-expect-error -- RefreshResponse.zones carries ZoneAddress values, not string IDs
    zones: ['invoices.totals:42'],
  }
  const invalidScope: RefreshResponse = {
    backlit: '0.4.0',
    type: 'refresh',
    status: 200,
    // @ts-expect-error -- scope only accepts 'zone'
    scope: 'view',
  }
  void currentZone
  void byAddresses
  void invalidIds
  void invalidScope
})

test('ErrorResponse.fields maps field names to arrays of messages and is optional', () => {
  expectTypeOf<ErrorResponse['fields']>().toEqualTypeOf<Record<string, string[]> | undefined>()
})

test('RawStateValue and RawStateRecord represent recursive URL transport state values', () => {
  const page: RawStateValue = '2'
  const statuses: RawStateValue = ['paid', 'open']
  const filter: RawStateRecord = { currency: 'USD', tags: ['priority', 'vip'] }
  const state: RawStateRecord = { page, status: statuses, filter }

  expectTypeOf<RawStateValue>().toEqualTypeOf<string | string[] | RawStateRecord>()
  expectTypeOf<RawStateRecord>().toEqualTypeOf<{ [key: string]: RawStateValue }>()

  void (() => {
    // @ts-expect-error -- RawStateValue rejects numbers
    const numeric: RawStateValue = 2
    // @ts-expect-error -- RawStateValue rejects booleans
    const flag: RawStateValue = true
    // @ts-expect-error -- RawStateValue rejects null
    const empty: RawStateValue = null
    // @ts-expect-error -- RawStateValue rejects undefined
    const missing: RawStateValue = undefined
    // @ts-expect-error -- RawStateValue rejects mixed arrays
    const mixed: RawStateValue = ['paid', 2]
    // @ts-expect-error -- RawStateRecord values must be RawStateValue
    const badRecord: RawStateRecord = { page: 2 }
    void numeric
    void flag
    void empty
    void missing
    void mixed
    void badRecord
  })

  void state
})
