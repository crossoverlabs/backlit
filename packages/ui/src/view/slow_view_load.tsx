/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { FloatingStatus } from '@usebacklit/design-system'
import type React from 'react'

/** Centred slow-load indicator shown when the first load of a view is slow. */
export function SlowViewLoad(): React.ReactElement {
  return (
    <div data-slot="view-status" className="flex flex-1 items-center justify-center px-6 py-16">
      <FloatingStatus icon="spinner" title="This page is taking longer than usual" />
    </div>
  )
}
