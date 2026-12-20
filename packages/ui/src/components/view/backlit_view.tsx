/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { FloatingStatus } from '@usebacklit/design-system'
import { useRefresh, useView, useViewAddress, ViewScope } from '@usebacklit/ui-core'
import type React from 'react'

import { Slot } from './slot.tsx'
import { ViewError } from './view_error.tsx'

/** Floating alert shown over server content when a view refresh fails. */
function ViewRefreshAlert({ onRetry }: { onRetry: () => void }): React.ReactElement {
  return (
    <div
      data-slot="view-status"
      className="pointer-events-none sticky bottom-6 z-10 mt-auto flex justify-center px-4 pt-4"
    >
      <div className="pointer-events-auto">
        <FloatingStatus
          icon="warning"
          title="This page did not refresh."
          description="It shows the data from before."
          action={
            <button type="button" onClick={onRetry}>
              Try again
            </button>
          }
        />
      </div>
    </div>
  )
}

/**
 * Renders the Backlit view of the current router location on an app's
 * catch-all route.
 *
 * Writes its request state to `data-state` and sets `aria-busy="true"` while
 * refreshing, exposes the request state via `ViewScope` (`useRequestState`),
 * renders a full-area error on a failed first load, and shows a floating alert
 * as a sibling of the server content when a refresh fails so blocks keep their
 * DOM nodes, state, and focus.
 */
export function BacklitView(): React.ReactElement {
  const address = useViewAddress()
  const view = useView(address)
  const refresh = useRefresh()

  const hasContent = view.content.length > 0
  const hasViewFailed = view.state === 'error' && view.error !== null
  const firstLoadError = view.state === 'error' && !hasContent ? view.error : null
  const retryView = () => {
    void refresh(address ?? undefined)
  }

  return (
    <ViewScope state={view.state}>
      <div
        data-slot="view"
        data-state={view.state}
        aria-busy={view.state === 'refreshing' || undefined}
        className="relative flex min-h-full flex-col"
      >
        {firstLoadError !== null ? (
          <ViewError error={firstLoadError} onRetry={retryView} />
        ) : (
          <>
            <div data-slot="view-content" className="flex flex-1 flex-col">
              <Slot nodes={view.content} />
            </div>
            {hasViewFailed && <ViewRefreshAlert onRetry={retryView} />}
          </>
        )}
      </div>
    </ViewScope>
  )
}
