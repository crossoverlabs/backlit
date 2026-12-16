/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { useRefresh, useView, useViewAddress, useZoneProblems } from '@usebacklit/ui-core'
import type React from 'react'

import { ViewBody } from './view_body.tsx'
import { ViewStateContext, ZoneStateContext } from './view_state.ts'

export { useViewState, useZoneState } from './view_state.ts'

/**
 * Renders the Backlit view of the current router location on an app's
 * catch-all route.
 *
 * It writes its own request state as `data-state` and sets `aria-busy="true"`
 * while refreshing, provides view and zone state to blocks through
 * `useViewState` and `useZoneState`, renders full-area errors on a failed first
 * load, and shows one floating alert or slow status as a sibling of the server
 * content so blocks keep their DOM nodes, state, and focus.
 */
export function BacklitView(): React.ReactElement {
  const address = useViewAddress()
  const view = useView(address)
  const { failed: failedZones, slow: zoneSlow } = useZoneProblems(view.content)
  const refresh = useRefresh()

  const hasContent = view.content.length > 0
  const viewFailed = view.state === 'error' && view.error !== null
  const retryView = () => {
    void refresh(address ?? undefined)
  }
  const retryFailedZones = () => {
    void refresh({ zones: failedZones })
  }

  return (
    <ViewStateContext value={view.state}>
      <ZoneStateContext value={null}>
        <div
          data-slot="view"
          data-state={view.state}
          aria-busy={view.state === 'refreshing' || undefined}
          className="relative flex min-h-full flex-col"
        >
          <ViewBody
            firstLoadError={viewFailed && !hasContent ? view.error : null}
            firstLoadSlow={!hasContent && view.state === 'loading' && view.slow}
            content={view.content}
            viewFailed={viewFailed}
            failedZonesCount={failedZones.length}
            viewSlow={view.slow}
            zoneSlow={zoneSlow}
            onRetryView={retryView}
            onRetryZones={retryFailedZones}
          />
        </div>
      </ZoneStateContext>
    </ViewStateContext>
  )
}
