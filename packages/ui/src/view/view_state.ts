/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { RequestState } from '@usebacklit/ui-core'
import { createContext, use } from 'react'

/** The request state of the nearest `BacklitView`. Defaults to `'ready'` outside a view. */
export const ViewStateContext = createContext<RequestState>('ready')

/**
 * The request state of the nearest `Zone`, or `null` outside any zone. It is
 * `'refreshing'` while the zone or any parent zone or view is refreshing.
 */
export const ZoneStateContext = createContext<RequestState | null>(null)

/**
 * Gives the request state of the view that the block is rendered in. Outside
 * a `BacklitView`, it gives `'ready'`.
 */
export function useViewState(): RequestState {
  return use(ViewStateContext)
}

/**
 * Gives the request state of the zone that the block is rendered in, or `null`
 * when the block is outside any zone. It gives `'refreshing'` while the zone
 * or any parent of it is refreshing.
 */
export function useZoneState(): RequestState | null {
  return use(ZoneStateContext)
}
