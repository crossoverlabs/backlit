/*
 * @backlit/calendar
 *
 * (c) Backlit
 *
 * What the client half of the calendar exports: the extension an application
 * installs, and the block it registers. The node's shape, and the declaration
 * that adds it to the protocol, come from the shared types module — so importing
 * this half is enough to compile against the kind.
 */

import type { BacklitClientExtension } from '@backlit/ui/types'

import { CalendarBlock } from './calendar_block.tsx'

export * from '../types.ts'
export * from './month.ts'
export * from './calendar_block.tsx'

/**
 * Installs the calendar on the client.
 *
 * It registers one component, under the same kind the server emits. The name and
 * version have to match the server half's, since that pair is how the two sides
 * recognise each other at boot and how a missing half gets named.
 */
export default {
  name: 'calendar',
  version: '0.0.0',
  blocks: { calendar: CalendarBlock },
} satisfies BacklitClientExtension
