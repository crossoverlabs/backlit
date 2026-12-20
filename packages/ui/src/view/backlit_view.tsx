/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { useRefresh, useView, useViewAddress } from '@usebacklit/ui-core'
import type React from 'react'

import { ViewBody } from './view_body.tsx'
import { ViewContent } from './view_content.tsx'
import { ViewRefreshAlert } from './view_refresh_alert.tsx'
import { ViewStateContext, ZoneStateContext } from './view_state.ts'

export { useViewState, useZoneState } from './view_state.ts'

/**
 * Renders the Backlit view of the current router location on an app's
 * catch-all route.
 *
 * It writes its own request state as `data-state` and sets `aria-busy="true"`
 * while refreshing, provides view and zone state to blocks through
 * `useViewState` and `useZoneState`, renders full-area errors on a failed first
 * load, and shows a floating alert as a sibling of the server content when a
 * refresh fails so blocks keep their DOM nodes, state, and focus.
 */
export function BacklitView(): React.ReactElement {
  const address = useViewAddress()
  const view = useView(address)
  const refresh = useRefresh()

  const hasContent = view.content.length > 0
  const hasViewFailed = view.state === 'error' && view.error !== null
  const retryView = () => {
    void refresh(address ?? undefined)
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
            firstLoadError={hasViewFailed && !hasContent ? view.error : null}
            onRetryView={retryView}
          >
            <ViewContent
              content={view.content}
              overlay={hasViewFailed ? <ViewRefreshAlert onRetry={retryView} /> : null}
            />
          </ViewBody>
        </div>
      </ZoneStateContext>
    </ViewStateContext>
  )
}
