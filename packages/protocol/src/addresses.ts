/*
 * @usebacklit/protocol
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

/**
 * How a link opens its view. Omitting `mode` replaces the current page. A
 * modal or drawer opens over the current view and has its own URL. Loading
 * that URL directly opens the view as a page.
 */
export type LinkMode = 'page' | 'modal' | 'drawer'

/**
 * Request this address to render a view. Omit `args` for a view without
 * parameters.
 *
 * ```json
 * { "resource": "invoices", "view": "show", "args": ["42"] }
 * ```
 */
export type ViewAddress = {
  resource: string
  view: string
  /** View arguments in parameter order. */
  args?: string[]
}

/** A link to a view, with an optional display mode. */
export type Link = {
  to: ViewAddress
  mode?: LinkMode
}

/**
 * Request this address to render a zone. Omit `args` for a zone without
 * parameters.
 *
 * ```json
 * { "resource": "invoices", "zone": "totals", "args": ["42"] }
 * ```
 */
export type ZoneAddress = {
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
export type ActionAddress = {
  resource: string
  action: string
  /** Action arguments in parameter order. */
  args?: string[]
}
