/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import { Input } from '@usebacklit/design-system'

import { FormControl } from '../form_control.tsx'

/** Edits a text value on one line. A value that is not a string shows as empty. */
export function TextLineInput({
  name,
  disabled,
}: {
  name: string
  disabled: boolean
}): React.ReactElement {
  return (
    <FormControl
      name={name}
      disabled={disabled}
      render={(state) => (
        <Input
          ref={state.ref}
          name={state.name}
          value={typeof state.value === 'string' ? state.value : ''}
          disabled={state.disabled}
          onBlur={state.onBlur}
          onChange={(event) => state.onChange(event.target.value)}
        />
      )}
    />
  )
}
