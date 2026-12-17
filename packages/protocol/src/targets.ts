/*
 * @usebacklit/protocol
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

/**
 * If you omit `mode`, the view replaces the current page. A modal or drawer
 * opens over the current view and has its own URL. Loading that URL directly
 * opens the view as a page.
 */
export type TargetMode = 'page' | 'modal' | 'drawer'

/** The address fields shared by links and standalone visit controls. */
export type ViewTargetAddress = {
  resource: string
  view: string
  /** View arguments in parameter order. */
  args?: string[]
  mode?: TargetMode
}

/** A navigation address attached to existing content. */
export type LinkTargetAddress = ViewTargetAddress & {
  kind: 'link'
}

/**
 * A view address without arguments, suitable for the manifest.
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
 * Request this address to render a zone. Omit `args` for a zone without
 * parameters.
 *
 * ```json
 * { "resource": "invoices", "zone": "totals", "args": ["42"] }
 * ```
 */
export type ZoneTargetAddress = {
  resource: string
  zone: string
  /** Zone arguments in parameter order. */
  args?: string[]
}

/**
 * Invoke an action at this address from a button or form. Omit `args` for an
 * action without parameters.
 *
 * ```json
 * { "resource": "invoices", "action": "approve", "args": ["42"] }
 * ```
 */
export type ActionTargetAddress = {
  resource: string
  action: string
  /** Action arguments in parameter order. */
  args?: string[]
}
