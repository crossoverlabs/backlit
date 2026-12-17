import type { Blocks, Slot as SlotNodes, ZoneNode } from '@usebacklit/protocol'

import { Slot, type BlockProps } from '../../src/main.ts'

/**
 * Register two custom blocks. A note shows a title. A row arranges the
 * nodes in its content slot horizontally.
 */
declare module '@usebacklit/protocol' {
  interface Blocks {
    note: { kind: 'note'; title: string }
    row: { kind: 'row'; slots: { content: SlotNodes } }
  }
}

/** A note block with the title `title`. */
export function noteBlock(title: string): Blocks['note'] {
  return { kind: 'note', title }
}

/** A row block that holds `content`. */
export function rowBlock(content: SlotNodes): Blocks['row'] {
  return { kind: 'row', slots: { content } }
}

/** The `totals` zone for invoice 42 with `content` in its slot. */
export function totalsZone(content: SlotNodes): ZoneNode {
  return {
    kind: 'zone',
    id: 'invoices.totals:42',
    address: { resource: 'invoices', zone: 'totals', args: ['42'] },
    slots: { content },
  }
}

/**
 * Simulate a server sending a chart before the client has registered it.
 */
export function chartBlock(): Blocks['note'] {
  return { kind: 'chart', title: 'Revenue' } as unknown as Blocks['note']
}

/**
 * Use the inherited name `constructor` to check that the registry ignores
 * prototype properties.
 */
export function constructorBlock(): Blocks['note'] {
  return { kind: 'constructor', title: 'Revenue' } as unknown as Blocks['note']
}

/** Shows the title of a note as a heading. */
export function NoteBlock({ node }: BlockProps<Blocks['note']>) {
  return <h2>{node.title}</h2>
}

/** Lays out the nodes of the content slot of a row in a flex row. */
export function RowBlock({ node }: BlockProps<Blocks['row']>) {
  return (
    <div role="group" aria-label="Row" className="flex">
      <Slot nodes={node.slots.content} />
    </div>
  )
}

/** Shows the kind of a block that no component renders. */
export function KindFallback({ node }: BlockProps) {
  return <p>Unknown block: {node.kind}</p>
}
