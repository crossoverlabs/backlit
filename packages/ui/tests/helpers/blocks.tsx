import type { Blocks, Slot as SlotNodes } from '@usebacklit/protocol'
import type React from 'react'
import { useState } from 'react'

import {
  Slot,
  useRouter,
  useViewState,
  useZoneState,
  type BlockProps,
  type ComponentRegistry,
} from '../../src/main.ts'

/**
 * Register custom test blocks:
 * - `note`: shows a title as a heading.
 * - `row`: arranges the nodes in its content slot horizontally.
 * - `stateProbe`: shows `useViewState()` and `useZoneState()`.
 * - `editor`: holds local text input state to test DOM preservation and focus.
 * - `navLink`: renders a link through the active router adapter.
 */
declare module '@usebacklit/protocol' {
  interface Blocks {
    note: { kind: 'note'; title: string }
    row: { kind: 'row'; slots: { content: SlotNodes } }
    stateProbe: { kind: 'stateProbe'; label: string }
    editor: { kind: 'editor'; label: string; initialValue: string }
    navLink: { kind: 'navLink'; label: string; to: string }
  }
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

/** Displays `useViewState()` and `useZoneState()` for the block's location in the tree. */
export function StateProbeBlock({ node }: BlockProps<Blocks['stateProbe']>): React.ReactElement {
  const viewState = useViewState()
  const zoneState = useZoneState()
  return (
    <div>
      <p>
        {node.label} view: {viewState}
      </p>
      <p>
        {node.label} zone: {zoneState === null ? 'none' : zoneState}
      </p>
    </div>
  )
}

/** Keeps local text input state so tests can prove a view does not remount or lose focus. */
export function EditorBlock({ node }: BlockProps<Blocks['editor']>): React.ReactElement {
  const [value, setValue] = useState(node.initialValue)
  return (
    <label>
      {node.label}
      <input
        type="text"
        value={value}
        onChange={(event) => {
          setValue(event.target.value)
        }}
      />
    </label>
  )
}

/** Renders a link through the active router adapter. */
export function NavLinkBlock({ node }: BlockProps<Blocks['navLink']>): React.ReactElement {
  const { Link } = useRouter()
  return <Link to={node.to}>{node.label}</Link>
}

/** Block registry used by view tests. */
export const viewTestComponents: ComponentRegistry = {
  note: NoteBlock,
  row: RowBlock,
  stateProbe: StateProbeBlock,
  editor: EditorBlock,
  navLink: NavLinkBlock,
}
