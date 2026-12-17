import type * as React from 'react'

import { CheckedMark } from './checked_mark.tsx'
import { UncheckedMark } from './unchecked_mark.tsx'

/**
 * A true or false value, read at a glance. True draws the check icon in the
 * text colour. False draws a muted dash, and not an empty space, because an
 * empty space reads as "no value", which is a different state.
 *
 * The labels name the value for a screen reader, and default to "Yes" and
 * "No". The caller passes translated labels.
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
