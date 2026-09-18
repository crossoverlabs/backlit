/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import { use, useEffect } from 'react'

import { PendingContext, PendingReportContext, usePending } from '../context.ts'

/**
 * One pending scope: a view page or a zone ([[0186]]). `pending` is true while
 * the scope shows its previous response and a new response is on its way.
 *
 * The scope provides the fact and nothing else. It applies no delay: how long
 * to wait before a person sees a change is a decision of the component that
 * shows the state, and each of them decides for itself. The value is also true
 * when the scope above is pending, so a zone below a pending page is pending.
 *
 * The scope reports to the `PendingBar` of the app while it is pending. It
 * draws nothing and adds no element, so the content of a zone stays a run of
 * siblings in the layout of its parent.
 */
export function PendingScope({
  pending,
  children,
}: {
  pending: boolean
  children: React.ReactNode
}): React.ReactElement {
  const inherited = usePending()
  const report = use(PendingReportContext)

  useEffect(() => {
    if (!report || !pending) {
      return
    }

    report(1)
    return () => report(-1)
  }, [report, pending])

  return <PendingContext value={inherited || pending}>{children}</PendingContext>
}
