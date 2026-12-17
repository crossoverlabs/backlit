import type { Blocks, Slot as SlotNodes, ZoneNode } from '@usebacklit/protocol'
import type React from 'react'
import { useState } from 'react'

import {
  useRouter,
  useViewState,
  useZoneState,
  type BlockProps,
  type ComponentRegistry,
} from '../../src/main.ts'
import { NoteBlock, noteBlock, RowBlock } from './blocks.tsx'
import { createTestServer, success } from './backlit_server.tsx'

/**
 * Additional block kinds registered by `BacklitView` tests:
 * - `stateProbe`: renders the values returned by `useViewState()` and `useZoneState()`.
 * - `editor`: renders a labeled text input with local state so tests can verify
 *   DOM node identity, unsaved text, focus, and position across alerts and refreshes.
 * - `navLink`: renders a router `Link` to another view.
 */
declare module '@usebacklit/protocol' {
  interface Blocks {
    stateProbe: { kind: 'stateProbe'; label: string }
    editor: { kind: 'editor'; label: string; initialValue: string }
    navLink: { kind: 'navLink'; label: string; to: string }
  }
}

export function stateProbeBlock(label: string): Blocks['stateProbe'] {
  return { kind: 'stateProbe', label }
}

export function editorBlock(label: string, initialValue = ''): Blocks['editor'] {
  return { kind: 'editor', label, initialValue }
}

export function navLinkBlock(label: string, to: string): Blocks['navLink'] {
  return { kind: 'navLink', label, to }
}

/** Builds a zone node for resource `invoices` with the given `name`, `content`, and `args`. */
export function invoiceZone(name: string, content: SlotNodes, args: string[] = ['42']): ZoneNode {
  return {
    kind: 'zone',
    id: `invoices.${name}:${args.join(',')}`,
    address: { resource: 'invoices', zone: name, args },
    slots: { content },
  }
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

/** Block registry used by `BacklitView` tests. */
export const viewTestComponents: ComponentRegistry = {
  note: NoteBlock,
  row: RowBlock,
  stateProbe: StateProbeBlock,
  editor: EditorBlock,
  navLink: NavLinkBlock,
}

export const HOME_VIEW_URL = '/backlit/views/invoices/index'
export const INVOICE_VIEW_URL = '/backlit/views/invoices/show/42'
export const PAYMENTS_ZONE_URL = '/backlit/zones/invoices/payments/42'
export const ACTIVITY_ZONE_URL = '/backlit/zones/invoices/activity/42'
export const NOTES_ZONE_URL = '/backlit/zones/invoices/notes/42'

export const PAYMENTS_ZONE_ID = 'invoices.payments:42'
export const ACTIVITY_ZONE_ID = 'invoices.activity:42'
export const NOTES_ZONE_ID = 'invoices.notes:42'

/**
 * Fake server seeded with a home view (`invoices.index`) and an invoice detail
 * view (`invoices.show/42`) containing a top-level editor block, a `payments`
 * zone nesting an `activity` zone, and a sibling `notes` zone.
 */
export function createInvoiceViewTestServer() {
  return createTestServer({
    [HOME_VIEW_URL]: success([noteBlock('All invoices')]),
    [INVOICE_VIEW_URL]: success([
      noteBlock('Invoice 42'),
      stateProbeBlock('page'),
      editorBlock('Customer', 'Northwind'),
      invoiceZone('payments', [
        noteBlock('Paid $0'),
        stateProbeBlock('payments'),
        invoiceZone('activity', [noteBlock('Activity v1'), stateProbeBlock('activity')]),
      ]),
      invoiceZone('notes', [noteBlock('Notes v1'), stateProbeBlock('notes')]),
    ]),
    [PAYMENTS_ZONE_URL]: success([
      invoiceZone('payments', [
        noteBlock('Paid $100'),
        stateProbeBlock('payments'),
        invoiceZone('activity', [noteBlock('Activity from payments'), stateProbeBlock('activity')]),
      ]),
    ]),
    [ACTIVITY_ZONE_URL]: success([
      invoiceZone('activity', [noteBlock('Activity v2'), stateProbeBlock('activity')]),
    ]),
    [NOTES_ZONE_URL]: success([
      invoiceZone('notes', [noteBlock('Notes v2'), stateProbeBlock('notes')]),
    ]),
  })
}
