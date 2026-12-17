import type * as React from 'react'

import { CheckedMark } from './checked_mark.tsx'
import { UncheckedMark } from './unchecked_mark.tsx'

/**
 * Show a check for true and a muted dash for false. The dash distinguishes false
 * from a missing value. Screen reader labels default to "Yes" and "No". Pass
 * translated labels when needed.
 */
function CheckMark({
  checked,
  checkedLabel = 'Yes',
  uncheckedLabel = 'No',
  ...props
}: Omit<React.ComponentProps<'span'>, 'children'> & {
  checked: boolean
  checkedLabel?: string
  uncheckedLabel?: string
}) {
  if (checked) {
    return <CheckedMark data-slot="check-mark" label={checkedLabel} {...props} />
  }

  return <UncheckedMark data-slot="check-mark" label={uncheckedLabel} {...props} />
}

export { CheckMark }
