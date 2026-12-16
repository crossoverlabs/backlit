/*
 * @usebacklit/ui-core
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'

/** The props of the `Link` of a router adapter. */
export type LinkProps = {
  /** The path to go to, such as `/invoices/42`. */
  'to': string
  'children': React.ReactNode
  'className'?: string
  'style'?: React.CSSProperties
  'aria-current'?: 'page'
}

/**
 * A navigation that waits while a blocker is on. `blocked` is true while a
 * navigation waits. `proceed` lets it go, and `reset` stays on the page.
 */
export type Blocker = {
  blocked: boolean
  proceed(): void
  reset(): void
}

/**
 * The only way Backlit learns the location and changes it. The app gives an
 * adapter for its router, and no part of Backlit reads `window`, `document`
 * or the address bar. Any router can implement it.
 */
export type RouterAdapter = {
  /** Renders a link to a path of the app. */
  Link: React.ComponentType<LinkProps>
  /** Gives the current path and its query string. */
  useLocation(): { pathname: string; search: URLSearchParams }
  /** Gives a function that goes to a path. `replace` replaces the current entry of the history. */
  useNavigate(): (to: string, options?: { replace?: boolean }) => void
  /** True while the router loads the next page. */
  usePending(): boolean
  /**
   * While `when` is true, holds each navigation of a link and of `navigate`,
   * and asks the browser to warn before a reload, a close, or a page outside
   * the app.
   */
  useBlocker(when: boolean): Blocker
}
