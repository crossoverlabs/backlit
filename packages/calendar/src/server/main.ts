/*
 * @backlit/calendar
 *
 * (c) Backlit
 *
 * What the server half of the calendar exports: the extension an app installs,
 * and the builder that emits the node. The node's shape, and the declaration
 * that adds it to the protocol, come from the shared types module — so importing
 * this half is enough to compile against the kind.
 */

import type { ManifestExtension } from '@backlit/contract'

export * from '../types.ts'
export * from './calendar_builder.ts'

/**
 * Installs the calendar on the server.
 *
 * There is nothing to install. Every field a calendar uses is a kind Backlit
 * already ships, so no builder is added and no conversion is registered, and
 * what is left is the extension saying what it is.
 *
 * That is not an empty gesture. The name and version travel to the client in the
 * manifest, and the client compares them against what it has installed — which
 * is what turns "the calendar draws nothing and nobody knows why" into a message
 * naming the half that is missing.
 */
export default function calendarExtension(): ManifestExtension {
  return { name: 'calendar', version: '0.0.0' }
}
