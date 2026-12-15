import type { Blocks, Slot as SlotNodes, ZoneNode } from '@usebacklit/protocol'

import { Slot, type BlockProps } from '../../src/main.ts'

/**
 * Two block kinds that the tests add, as a block from outside Backlit adds
 * its kind. A `note` shows a title. A `row` lays out the nodes of its
 * `content` slot in a flex row.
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

/** A zone of the `totals` zone of invoice 42, with the ID `invoices.totals:42`, that holds `content`. */
export function totalsZone(content: SlotNodes): ZoneNode {
  return {
    kind: 'zone',
    id: 'invoices.totals:42',
    address: { resource: 'invoices', zone: 'totals', args: ['42'] },
    slots: { content },
  }
}

/**
 * A block of the kind `chart`, which no test registers, as when a server on a
 * newer protocol sends it.
 */
export function chartBlock(): Blocks['note'] {
  return { kind: 'chart', title: 'Revenue' } as unknown as Blocks['note']
}

/**
 * A block of the kind `constructor`, a name that each object takes from its
 * prototype, so a lookup in the registry must not find a component for it.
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
