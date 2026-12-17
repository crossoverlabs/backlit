/*
 * @usebacklit/ui-core
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type {
  ConditionOperand,
  ConditionPredicate,
  Manifest,
  Slot,
  ViewTargetAddress,
} from '@usebacklit/protocol'
import type React from 'react'

import type { DefectReporter } from './defects/defect_reporters.ts'

/** What `ConditionCheck.evaluate` needs from its caller. */
export type ConditionCheckOptions = {
  /** The form values. They can have any shape. */
  values: unknown
  /**
   * Read `path` from the form values. Inside `some` or `every`, `source` is
   * the current array item.
   */
  get: (source: unknown, path: string) => unknown
  /** Receives each defect. */
  onDefect: DefectReporter
}

/** A predicate that reads a right operand. */
export type BinaryPredicate = Extract<ConditionPredicate, { right: ConditionOperand }>

/** A predicate that reads only the state of its left path. */
export type ValueStatePredicate = Exclude<ConditionPredicate, BinaryPredicate>

/** Report why the current predicate could not compare its operands. */
export type ReportPredicateDefect = (detail: string) => void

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
 * When `blocked` is true, call `proceed` to resume navigation or `reset`
 * to cancel it and stay on the current page.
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
export interface RouterAdapterContract {
  /** Renders a link to a path of the app. */
  Link: React.ComponentType<LinkProps>
  /** Gives the current path and its query string. */
  useLocation(): { pathname: string; search: URLSearchParams }
  /** Gives a function that goes to a path. `replace` replaces the current entry of the history. */
  useNavigate(): (to: string, options?: { replace?: boolean }) => void
  /** True while the router loads the next page. */
  usePending(): boolean
  /**
   * While `when` is true, block links and programmatic navigation. Browser
   * adapters also request a warning before the user leaves the page.
   */
  useBlocker(when: boolean): Blocker
}

/**
 * The state of the request of the manifest, a view or a zone, ready to
 * render, such as in `data-state`.
 *
 * - `loading`: the first load, with no content.
 * - `refreshing`: a new request while the old content shows.
 * - `ready`: the content came.
 * - `error`: the request failed. The old content stays, with the error.
 */
export type RequestState = 'loading' | 'refreshing' | 'ready' | 'error'

/**
 * Why a request failed: the HTTP status of the call, and the `message` of
 * its `error` response. A response that is not a Backlit response has no
 * message. A request that gets no response, such as on a network failure,
 * has the status `0`, as a network error of the Fetch API has.
 */
export type RequestError = {
  status: number
  message?: string
}

/** What `useManifest` gives. */
export type ManifestResult = {
  /** The manifest, or `null` until it comes. */
  manifest: Manifest | null
  state: RequestState
  /** True once the request reaches the configured slow request threshold. */
  slow: boolean
  error: RequestError | null
}

/** What `useView` and `useZone` give. */
export type ContentResult = {
  /** The content of the view or the zone. It is empty until the first content comes. */
  content: Slot
  state: RequestState
  /** True once the request reaches the configured slow request threshold. */
  slow: boolean
  error: RequestError | null
}

/** The props of `DataProvider`. */
export type DataProviderProps = {
  /** The prefix of the routes of the Backlit server, such as `'/backlit'`. */
  endpoint: string
  /** Sends each request. It has the shape of `fetch`. */
  fetch: typeof globalThis.fetch
  /** After this many milliseconds, a request is slow. 3000 by default. */
  slowAfterMilliseconds?: number
  /** The path under which the app shows Backlit, such as `'/admin'`. `''` by default. */
  basePath?: string
  children: React.ReactNode
}

/**
 * What `useRefresh` reloads: a view by its address, or the zones with these
 * IDs.
 */
export type RefreshTarget = ViewTargetAddress | { zones: string[] }

/**
 * Request status for all zones in a slot, including nested zones.
 */
export type ZoneRequestStatus = {
  /** IDs of failed zones, excluding those currently retrying. */
  failedZoneIds: string[]
  /** True while at least one zone request has reached the slow request threshold. */
  hasSlowZone: boolean
}

/** One entry of the navigation, with its label and the path it links to. */
export type NavigationEntry = {
  label: string
  to: string
}

/** One entry of the navigation ready for the shell to render, with `active`. */
export type ShellNavigationEntry = {
  label: string
  to: string
  active: boolean
}
