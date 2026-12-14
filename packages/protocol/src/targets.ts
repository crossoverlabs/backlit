/*
 * @usebacklit/protocol
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

/**
 * The surface a target opens in. Absent reads as `page`: the view replaces
 * the current one. `modal` and `drawer` open the view over the current one,
 * with its own URL — a fresh load of that URL renders it as a page.
 */
export type TargetMode = 'page' | 'modal' | 'drawer'

/** The address fields shared by links and standalone visit controls. */
export type ViewTargetAddress = {
  resource: string
  view: string
  /** The values of the params of the view, in their order. */
  args?: string[]
  mode?: TargetMode
}

/** A navigation address attached to existing content. */
export type LinkTargetAddress = ViewTargetAddress & {
  kind: 'link'
}

/**
 * The address of a view with no args. The manifest points to a view with it.
 *
 * ```json
 * { "resource": "invoices", "view": "index" }
 * ```
 */
export type ViewEntryAddress = {
  resource: string
  view: string
}

/**
 * The address that the client calls to render a zone. A zone with no params
 * has no `args`.
 *
 * ```json
 * { "resource": "invoices", "zone": "totals", "args": ["42"] }
 * ```
 */
export type ZoneTargetAddress = {
  resource: string
  zone: string
  /** The values of the params of the zone, in their order. */
  args?: string[]
}

/**
 * The address that the client calls to invoke an action, such as from a
 * button or a form of a block. An action with no params has no `args`.
 *
 * ```json
 * { "resource": "invoices", "action": "approve", "args": ["42"] }
 * ```
 */
export type ActionTargetAddress = {
  resource: string
  action: string
  /** The values of the params of the action, in their order. */
  args?: string[]
}
