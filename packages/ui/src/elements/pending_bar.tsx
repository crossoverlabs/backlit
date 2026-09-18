/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import { useCallback, useEffect, useState } from 'react'

import { Progress, ProgressIndicator, ProgressTrack } from '@backlit/shadcn-design-system'
import { PendingReportContext } from '../context.ts'

/**
 * How long the app is pending before the bar shows. A response that arrives
 * before the delay ends shows no bar and makes no announcement.
 */
const PENDING_BAR_DELAY_MS = 200

/**
 * A flag that becomes true only after it stayed true for the delay. It becomes
 * false at once.
 */
function useDelayedFlag(flag: boolean, delay: number): boolean {
  const [elapsed, setElapsed] = useState(false)

  useEffect(() => {
    if (!flag) {
      return
    }

    const timer = setTimeout(() => setElapsed(true), delay)
    return () => {
      clearTimeout(timer)
      setElapsed(false)
    }
  }, [flag, delay])

  return flag && elapsed
}

/**
 * The one progress bar of the app ([[0186]]). It is fixed to the top edge of
 * the window, above the shell and above each dialog. A page and a zone have no
 * visible boundary, so a bar at the edge of one of them has no clear place.
 * One fixed place is where a person learns to look.
 *
 * Each pending scope below reports to it, and the bar shows while one or more
 * scopes are pending. `BacklitProvider` mounts it, so each host gets it with no
 * code, and a view in a dialog reports to the same bar.
 *
 * The bar decides its own wait. The scopes report the fact at once, and the
 * bar shows it after the delay, so a fast response changes nothing.
 *
 * The bar is decoration. The live region has the message. The region is on the
 * page before its text changes, because a region that enters the page together
 * with its text is not announced by all screen readers.
 */
export function PendingBar({ children }: { children: React.ReactNode }): React.ReactElement {
  const [pendingScopes, setPendingScopes] = useState(0)
  const report = useCallback((change: 1 | -1) => {
    setPendingScopes((count) => count + change)
  }, [])
  const busy = useDelayedFlag(pendingScopes > 0, PENDING_BAR_DELAY_MS)

  // The content comes first, so the first element of the app stays the
  // element of the host. The bar is fixed, so its place in the tree does not
  // change where it shows.
  return (
    <PendingReportContext value={report}>
      {children}
      {busy ? (
        <Progress
          aria-hidden="true"
          className="pointer-events-none fixed inset-x-0 top-0 z-100"
          data-slot="pending-bar"
          value={null}
        >
          <ProgressTrack className="h-0.5 rounded-none bg-transparent">
            <ProgressIndicator />
          </ProgressTrack>
        </Progress>
      ) : null}
      {/* A polite live region and not `role="status"`: the banner of the shell
          is the status region of the page ([[0108]]). */}
      <span aria-live="polite" className="sr-only" data-slot="pending-announcer">
        {busy ? 'Loading' : ''}
      </span>
    </PendingReportContext>
  )
}
