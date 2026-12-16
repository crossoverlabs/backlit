import type * as React from 'react'

import { SpinnerFloatingStatus } from './spinner_floating_status.tsx'
import { WarningFloatingStatus } from './warning_floating_status.tsx'

/**
 * A floating overlay surface that reports a slow load or a failed refresh over
 * existing content.
 *
 * - `icon="warning"` draws the warning icon and sets `role="alert"`.
 * - `icon="spinner"` draws a `Spinner` and sets `role="status"`.
 */
function FloatingStatus({
  icon,
  ...props
}: Omit<React.ComponentProps<'div'>, 'title' | 'children'> & {
  icon: 'spinner' | 'warning'
  title: React.ReactNode
  description?: React.ReactNode
  action?: React.ReactNode
}) {
  if (icon === 'warning') {
    return <WarningFloatingStatus data-slot="floating-status" {...props} />
  }

  return <SpinnerFloatingStatus data-slot="floating-status" {...props} />
}

export { FloatingStatus }
