/*
 * @usebacklit/protocol
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { ViewEntryAddress } from './targets.ts'

/**
 * The startup data that the client gets one time, before its first render.
 * It tells the client how to build its shell. The server builds it with no
 * view.
 *
 * ```json
 * {
 *   "backlit": "0.3.0",
 *   "title": "Acme admin",
 *   "home": { "resource": "invoices", "view": "index" },
 *   "navigation": [{ "label": "Invoices", "to": { "resource": "invoices", "view": "index" } }]
 * }
 * ```
 */
export type Manifest = {
  /** The release version of the Backlit packages. */
  backlit: string
  /** The title of the app. */
  title: string
  /** The view that the client renders at its root. */
  home: ViewEntryAddress
  /** The entries of the navigation, in their order. Each entry points to a view. */
  navigation: { label: string; to: ViewEntryAddress }[]
}
