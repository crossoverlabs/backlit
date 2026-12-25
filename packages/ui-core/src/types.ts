/*
 * @usebacklit/ui-core
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type {
  Manifest,
  RawStateRecord,
  RawStateValue,
  Slot,
  ViewAddress,
  ZoneAddress,
} from '@usebacklit/protocol'
import type React from 'react'

export type { RawStateRecord, RawStateValue }

/** A problem in the data or setup that the client can report without stopping. */
export type Defect = {
  /** What went wrong, written by the code that found it. */
  message: string
}

/** The app can log each defect, collect it or throw an error. */
export type DefectReporter = (defect: Defect) => void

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

/** The props of the `Link` of a router adapter. */
export type LinkProps = {
  /** The path to go to, such as `/invoices/42`. */
  'to': string
  'children': React.ReactNode
  'className'?: string
  'style'?: React.CSSProperties
  'aria-current'?: 'page' | undefined
}

/**
 * When `isBlocked` is true, call `proceed` to resume navigation or `cancel`
 * to discard it and stay on the current page.
 */
export type NavigationBlocker = {
  isBlocked: boolean
  proceed(): void
  cancel(): void
}

/**
 * The only way Backlit reads and changes the location. The app gives an
 * adapter for its router, and no part of Backlit reads `window`, `document`
 * or the address bar. Any router can implement it.
 */
export interface RouterAdapterContract {
  /** Renders a link to a path of the app. */
  Link: React.ComponentType<LinkProps>
  /** Gives the current path and its raw query string (such as `'?page=2'` or `''`). */
  useLocation(): { pathname: string; search: string }
  /**
   * Gives a function that goes to a path. `replace` replaces the current entry
   * of the history. `scroll` controls whether the router scrolls on navigation.
   */
  // beacon-allow ui/code-style: `replace` and `scroll` are established router navigation option names shared by Next.js, TanStack Router, and History API conventions rather than standalone boolean variables.
  useNavigate(): (to: string, options?: { replace?: boolean; scroll?: boolean }) => void
  /** True while the router loads the next page. */
  useIsNavigating(): boolean
  /**
   * While `shouldBlock` is true, intercept links and programmatic navigation.
   * Browser adapters also request a warning before the user leaves the page.
   */
  useNavigationBlocker(shouldBlock: boolean): NavigationBlocker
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
  error: RequestError | null
}

/** What `useView` gives. */
export type ContentResult = {
  /** The content of the view. It is empty until the first content comes. */
  content: Slot
  state: RequestState
  error: RequestError | null
  /** Embed states (`e[...]`) that were active when this view content was requested. */
  requestEmbedStates: Readonly<Record<string, RawStateRecord>> | null
}

/** What `useZone` gives. */
export type ZoneResult = {
  /** Stable embed ID for this mounted zone (`EmbedNode.id`). */
  id: string
  /** The content of the zone. */
  content: Slot
  state: RequestState
  error: RequestError | null
  /** Embed states (`e[...]`) that were active when this zone fetched its own content, or `null` when rendering parent content. */
  requestEmbedStates: Readonly<Record<string, RawStateRecord>> | null
}

/** The nearest enclosing mounted zone, exposed by `useCurrentZone()`. */
export type CurrentZone = {
  /** Stable embed ID for this mounted zone (`EmbedNode.id`). */
  id: string
  /** Wire address of this mounted zone. */
  address: ZoneAddress
}

/** The props of `DataProvider`. */
export type DataProviderProps = {
  /** The prefix of the routes of the Backlit server, such as `'/backlit'`. */
  endpoint: string
  /** Sends each request. It has the shape of `fetch`. */
  fetch: typeof globalThis.fetch
  children: React.ReactNode
}

/**
 * What `useRefresh` reloads: a view by its address, one mounted zone
 * by its embed ID, or every mounted zone matching any address.
 */
export type RefreshTarget = ViewAddress | { zoneId: string } | { zones: ZoneAddress[] }

/** Options passed to `useUrlState` to register result-dependency relationships in the active scope. */
// beacon-allow ui/code-style: `definesResult` and `dependsOnResult` are declarative option names on the public `useUrlState` options object, matching the settled client state API rather than standalone boolean variables.
export type UrlStateOptions = {
  /** When true, writing this key resets all `dependsOnResult` keys in the same scope. */
  definesResult?: boolean
  /** When true, this key is cleared whenever a `definesResult` key in the same scope writes. */
  dependsOnResult?: boolean
}

/** Write options for `set` and `clear` returned by `useUrlState`. */
export type UrlStateWriteOptions = {
  /** Replace the current history entry instead of pushing a new one (default `false`). */
  // beacon-allow ui/code-style: `replace` matches the established router navigation option name used by `RouterAdapterContract.useNavigate` and browser routers.
  replace?: boolean
}

/** What `useUrlState` gives for a key in the active view or embed scope. */
export type UrlStateResult = {
  /** Current raw value for this key in the active scope, or `undefined` when absent. */
  value: RawStateValue | undefined
  /** Write a new value for this key in the active scope. Empty values prune the key from the URL. */
  set: (next: RawStateValue | undefined, options?: UrlStateWriteOptions) => void
  /** Remove this key from the active scope in the URL. */
  clear: (options?: UrlStateWriteOptions) => void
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
